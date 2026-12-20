/** Accepts Indian mobiles (with optional 0 / +91) and other international numbers. */
export function isValidPhone(value: string): boolean {
  if (!/^[+\d][\d\s()-]*$/.test(value.trim())) return false;
  const digits = value.replace(/\D/g, "");
  if (digits.length === 10) return /^[6-9]/.test(digits);
  if (digits.length === 11 && digits.startsWith("0")) return /^[6-9]/.test(digits.slice(1));
  return value.trim().startsWith("+")
    ? digits.length >= 10 && digits.length <= 15
    : digits.length === 12 && /^91[6-9]/.test(digits);
}

export const PHONE_ERROR = "Enter a valid mobile number, for example 98765 43210.";
export const MAX_QUANTITY = 999;
export const MIN_PASSWORD = { admin: 10, customer: 8 } as const;
