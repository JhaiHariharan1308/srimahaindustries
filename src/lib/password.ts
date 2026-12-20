import crypto from "node:crypto";

export const hashPassword = (password: string, salt = crypto.randomBytes(16).toString("hex")) =>
  `${salt}:${crypto.pbkdf2Sync(password, salt, 100000, 64, "sha512").toString("hex")}`;

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, original] = storedHash.split(":");
  if (!salt || !original) return false;
  const derived = crypto.pbkdf2Sync(password, salt, 100000, 64, "sha512");
  const expected = Buffer.from(original, "hex");
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

/** Readable one-time password for staff to pass on, without letters that look alike. */
export function temporaryPassword(): string {
  const letters = "abcdefghjkmnpqrstuvwxyz23456789";
  return Array.from({ length: 12 }, () => letters[crypto.randomInt(letters.length)]).join("");
}
