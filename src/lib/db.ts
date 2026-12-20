import { DatabaseSync } from "node:sqlite";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { hashPassword } from "./password";
import { BASE_SCHEMA, MIGRATIONS } from "./schema";
import { seedCatalogue } from "./seed";
import { CATALOGUE_ONLY } from "./site";

/** Holds the database, uploads and session secret. Point DATA_DIR at a permanent disk when hosting. */
export const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : CATALOGUE_ONLY
    ? path.join(os.tmpdir(), `srimaha-${process.pid}`)
    : path.join(process.cwd(), "data");
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const DB_PATH = path.join(DATA_DIR, "srimaha.db");
const SETUP_PASSWORD_FILE = path.join(DATA_DIR, "setup-password");

/** An online Turso database, for hosting such as Vercel that has no permanent disk. */
export const ONLINE_DB_URL = process.env.DATA_DIR ? "" : process.env.TURSO_DATABASE_URL || "";

type Value = string | number | null;
export type Row = Record<string, unknown>;

export interface Statement {
  get(...params: Value[]): Row | undefined;
  all(...params: Value[]): Row[];
  run(...params: Value[]): { changes: number | bigint; lastInsertRowid: number | bigint };
}

/** The part of node:sqlite this website uses; the online database offers the same. */
export interface Db {
  prepare(sql: string): Statement;
  exec(sql: string): void;
}

declare global {
  var __srimahaDbV3: Db | undefined;
}

/** Runs fn inside a transaction; everything is undone if it throws. */
export function transaction<T>(db: Db, fn: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (err) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // The connection may already have dropped the transaction; the first error matters.
    }
    throw err;
  }
}

// ---------- Database file on this computer or server ----------

function openFile(): Db {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH) as unknown as Db;
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec("PRAGMA journal_mode = WAL;");
  // Copy changes into srimaha.db often, so a backup of that file is never far behind.
  db.exec("PRAGMA wal_autocheckpoint = 50;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(BASE_SCHEMA);
  transaction(db, () => {
    const version = Number(db.prepare("PRAGMA user_version").get()?.user_version ?? 0);
    if (version < MIGRATIONS.length) {
      for (const sql of MIGRATIONS.slice(version)) db.exec(sql);
      db.exec(`PRAGMA user_version = ${MIGRATIONS.length};`);
    }
    if (!db.prepare("SELECT 1 FROM categories LIMIT 1").get()) {
      seedCatalogue(db);
      createFirstAdmin(db);
    }
  });
  db.exec("PRAGMA wal_checkpoint(PASSIVE);");
  return db;
}

// ---------- Online database ----------

const quote = (v: unknown) =>
  v === null || v === undefined
    ? "NULL"
    : typeof v === "number" || typeof v === "bigint"
      ? String(v)
      : `'${String(v).replace(/'/g, "''")}'`;

/** Builds the starting database in memory and returns it as one script, safe to run twice. */
function startingScript(): string {
  const memory = new DatabaseSync(":memory:") as unknown as Db;
  memory.exec(BASE_SCHEMA);
  for (const sql of MIGRATIONS) memory.exec(sql);
  seedCatalogue(memory);

  const objects = memory
    .prepare(
      `SELECT type, name, sql FROM sqlite_master
       WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY type = 'index', rowid`
    )
    .all() as { type: string; name: string; sql: string }[];
  const create = objects.map((o) =>
    o.sql.replace(/^CREATE (TABLE|INDEX) (?:IF NOT EXISTS )?/i, "CREATE $1 IF NOT EXISTS ")
  );
  const insert = objects
    .filter((o) => o.type === "table")
    .flatMap((o) =>
      memory
        .prepare(`SELECT * FROM ${o.name}`)
        .all()
        .map(
          (r) =>
            `INSERT OR IGNORE INTO ${o.name} (${Object.keys(r).join(", ")}) VALUES (${Object.values(r).map(quote).join(", ")})`
        )
    );
  return [
    "BEGIN IMMEDIATE",
    ...create,
    ...insert,
    `INSERT OR REPLACE INTO app_meta (key, value) VALUES ('schema', '${MIGRATIONS.length}')`,
    "COMMIT",
  ].join(";\n");
}

/**
 * Turso names a column after an SQL keyword in capitals ("KEY" for key) and adds timing details to
 * single rows. This gives back the same row the database file would.
 */
function plainRow(row: Row): Row {
  const plain: Row = {};
  for (const [name, value] of Object.entries(row)) {
    if (name === "_metadata") continue;
    plain[name === name.toUpperCase() ? name.toLowerCase() : name] = value;
  }
  return plain;
}

function openOnline(url: string): Db {
  type Connection = Db & { inTransaction: boolean };
  const connect = () => {
    // Loaded only when used: it is a native module that other hosting does not need.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Database = require("libsql") as new (u: string, o: object) => Connection;
    return new Database(url, { authToken: process.env.TURSO_AUTH_TOKEN || "" });
  };
  let connection = connect();
  let inTransaction = false;

  /** The server closes idle connections, so the first use after a pause may need a new one. */
  const attempt = <T>(fn: (c: Connection) => T): T => {
    try {
      return fn(connection);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (inTransaction || !/stream|baton|connection (closed|reset)/i.test(message)) throw err;
      connection = connect();
      return fn(connection);
    }
  };

  const db: Db = {
    exec(sql) {
      attempt((c) => c.exec(sql));
      if (/^\s*BEGIN[^;]*;?\s*$/i.test(sql)) inTransaction = true;
      if (/^\s*(COMMIT|ROLLBACK);?\s*$/i.test(sql)) inTransaction = false;
    },
    prepare: (sql) => ({
      get: (...p) => {
        const row = attempt((c) => c.prepare(sql).get(...p));
        return row && plainRow(row);
      },
      all: (...p) => attempt((c) => c.prepare(sql).all(...p)).map(plainRow),
      run: (...p) => attempt((c) => c.prepare(sql).run(...p)),
    }),
  };

  const ready = db
    .prepare("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = 'app_meta'")
    .get();
  const version = ready
    ? Number(db.prepare("SELECT value FROM app_meta WHERE key = 'schema'").get()?.value ?? 0)
    : 0;
  if (!version) {
    db.exec(startingScript());
  } else if (version < MIGRATIONS.length) {
    transaction(db, () => {
      for (const sql of MIGRATIONS.slice(version)) db.exec(sql);
      db.prepare("UPDATE app_meta SET value = ? WHERE key = 'schema'").run(String(MIGRATIONS.length));
    });
  }
  return db;
}

/** The open database, created and filled with the catalogue on first use. */
export function getDb(): Db {
  return (globalThis.__srimahaDbV3 ??= ONLINE_DB_URL ? openOnline(ONLINE_DB_URL) : openFile());
}

// ---------- First admin and session secret ----------

/** The first admin's password, which must be changed at first sign-in. Null when none was recorded. */
export function readSetupPassword(): string | null {
  if (process.env.ADMIN_SETUP_PASSWORD) return process.env.ADMIN_SETUP_PASSWORD;
  if (ONLINE_DB_URL) return null;
  try {
    return fs.readFileSync(SETUP_PASSWORD_FILE, "utf8").trim() || null;
  } catch {
    return null;
  }
}

/**
 * Adds the admin account when there is none. On a disk a missing setup password is made up and
 * kept in the data folder. Online there is nowhere to show it, so ADMIN_SETUP_PASSWORD is needed.
 */
export function createFirstAdmin(db: Db): boolean {
  if (db.prepare("SELECT 1 FROM admin_users LIMIT 1").get()) return true;
  let password = readSetupPassword();
  if (!password) {
    if (ONLINE_DB_URL) return false;
    password = crypto.randomBytes(12).toString("base64url");
    fs.writeFileSync(SETUP_PASSWORD_FILE, password, { mode: 0o600 });
  }
  db.prepare(
    "INSERT OR IGNORE INTO admin_users (username, password_hash, full_name, role) VALUES (?, ?, ?, ?)"
  ).run("admin", hashPassword(password), "Sri Maha Admin", "admin");
  return true;
}

let sessionSecret: string | undefined;

/** From ADMIN_SESSION_SECRET, or a random secret made once and kept beside the data. */
export function getSessionSecret(): string {
  if (sessionSecret) return sessionSecret;
  const fromEnv = process.env.ADMIN_SESSION_SECRET;
  if (fromEnv && fromEnv.length >= 32) return (sessionSecret = fromEnv);

  const fresh = crypto.randomBytes(48).toString("base64url");
  if (ONLINE_DB_URL) {
    const db = getDb();
    db.prepare("INSERT OR IGNORE INTO app_meta (key, value) VALUES ('session_secret', ?)").run(fresh);
    return (sessionSecret = String(
      db.prepare("SELECT value FROM app_meta WHERE key = 'session_secret'").get()?.value
    ));
  }
  const file = path.join(DATA_DIR, "session-secret");
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(file, fresh, { flag: "wx", mode: 0o600 });
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "EEXIST") throw err;
  }
  return (sessionSecret = fs.readFileSync(file, "utf8").trim());
}
