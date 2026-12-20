import { DatabaseSync } from "node:sqlite";
import os from "node:os";
import path from "node:path";
import fs from "node:fs";
import { CATALOGUE_ONLY } from "./site";

/** Holds the database, uploads and session secret. Point DATA_DIR at a permanent disk when hosting. */
export const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : CATALOGUE_ONLY
    ? path.join(os.tmpdir(), `srimaha-${process.pid}`)
    : path.join(process.cwd(), "data");
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const DB_PATH = path.join(DATA_DIR, "srimaha.db");

declare global {
  var __srimahaDbV2: DatabaseSync | undefined;
}

function getConnection(): DatabaseSync {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec("PRAGMA journal_mode = WAL;");
  // Copy changes into srimaha.db often, so a backup of that file is never far behind.
  db.exec("PRAGMA wal_autocheckpoint = 50;");
  db.exec("PRAGMA foreign_keys = ON;");
  initSchema(db);
  migrate(db);
  db.exec("PRAGMA wal_checkpoint(PASSIVE);");
  return db;
}

function initSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT,
      image_url TEXT,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      model TEXT NOT NULL,
      description TEXT,
      motor_spec TEXT,
      motor_hp REAL,
      phase TEXT DEFAULT 'Single Phase',
      capacity TEXT,
      capacity_numeric REAL,
      weight TEXT,
      dimensions TEXT,
      chamber_size TEXT,
      jali_size TEXT,
      hopper_capacity TEXT,
      price REAL,
      gst_rate REAL DEFAULT 18,
      gst_included INTEGER DEFAULT 0,
      in_stock INTEGER DEFAULT 1,
      is_featured INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      popularity INTEGER DEFAULT 0,
      business_types TEXT DEFAULT '[]',
      features TEXT DEFAULT '[]',
      specs_json TEXT DEFAULT '{}',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS product_images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      image_url TEXT NOT NULL,
      alt_text TEXT,
      is_primary INTEGER DEFAULT 0,
      is_360 INTEGER DEFAULT 0,
      sort_order INTEGER DEFAULT 0,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS product_videos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER,
      category_slug TEXT,
      title TEXT NOT NULL,
      video_type TEXT NOT NULL,
      video_url TEXT NOT NULL,
      thumbnail_url TEXT,
      description TEXT,
      duration TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      mobile TEXT NOT NULL,
      whatsapp TEXT,
      business_name TEXT,
      city TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS enquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      enquiry_code TEXT NOT NULL UNIQUE,
      customer_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'New',
      notes TEXT,
      subtotal REAL,
      gst_total REAL,
      admin_notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS enquiry_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      enquiry_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      model TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      unit_price REAL,
      gst_rate REAL,
      FOREIGN KEY (enquiry_id) REFERENCES enquiries(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS wishlist (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      product_id INTEGER NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(session_id, product_id),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS product_views (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      viewed_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );
  `);
}

/** Runs fn inside a transaction; everything is undone if it throws. */
export function transaction<T>(db: DatabaseSync, fn: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

function migrate(db: DatabaseSync): void {
  transaction(db, () => {
    const version = Number(db.prepare("PRAGMA user_version").get()?.user_version ?? 0);
    if (version < 1) {
      db.exec(`
        ALTER TABLE product_videos ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1;

        -- These entries were titled as machine demonstrations but only played the logo
        -- animation. They are kept, hidden, until a real video is attached.
        UPDATE product_videos SET is_active = 0
          WHERE video_url = '/brand/Maha_Industries_Logo_Animation_9x16.mp4'
            AND title NOT LIKE '%Official Brand Introduction%';
        UPDATE product_videos
          SET description = 'Official brand introduction of Sri Maha Industries, Paramathi Velur, Namakkal.',
              duration = '0:09'
          WHERE title LIKE '%Official Brand Introduction%';

        CREATE INDEX IF NOT EXISTS idx_images_product ON product_images(product_id);
        CREATE INDEX IF NOT EXISTS idx_views_product ON product_views(product_id);
        CREATE INDEX IF NOT EXISTS idx_items_enquiry ON enquiry_items(enquiry_id);
        CREATE INDEX IF NOT EXISTS idx_items_product ON enquiry_items(product_id);
        PRAGMA user_version = 1;
      `);
    }
  });
}

export function getDb(): DatabaseSync {
  if (!globalThis.__srimahaDbV2) {
    globalThis.__srimahaDbV2 = getConnection();
  }
  return globalThis.__srimahaDbV2;
}
