import { isOwnFile } from "./site";

/** Turns admin form data into database values. Only fields that were sent are returned. */

type Value = string | number | null;

const TEXT = [
  "name", "model", "description", "motor_spec", "phase", "capacity", "weight",
  "dimensions", "chamber_size", "jali_size", "hopper_capacity",
] as const;
const NUMBER = ["motor_hp", "capacity_numeric", "price", "gst_rate"] as const;
const FLAG = ["in_stock", "is_featured", "is_active"] as const;
const LIST = ["business_types", "features"] as const;

const SPEC_LABELS: Record<string, string> = {
  model: "Model",
  motor_spec: "Motor",
  phase: "Electricity",
  capacity: "Production Capacity",
  weight: "Machine Weight",
  dimensions: "Dimensions",
  chamber_size: "Chamber Size",
  jali_size: "Jali Size",
  hopper_capacity: "Hopper Capacity",
};

export class InputError extends Error {}

export function parseProductInput(body: Record<string, unknown>): Record<string, Value> {
  const out: Record<string, Value> = {};
  for (const k of TEXT) {
    if (body[k] === undefined) continue;
    const v = body[k] === null ? "" : String(body[k]).trim();
    if (!v && (k === "name" || k === "model")) throw new InputError(`Product ${k} is required.`);
    out[k] = v || null;
  }
  for (const k of NUMBER) {
    if (body[k] === undefined) continue;
    if (body[k] === null || body[k] === "") {
      out[k] = null;
      continue;
    }
    const n = Number(body[k]);
    if (!Number.isFinite(n) || n < 0 || (k === "gst_rate" && n > 100)) {
      throw new InputError(`${k.replace(/_/g, " ")} must be a valid number.`);
    }
    out[k] = n;
  }
  for (const k of FLAG) {
    if (body[k] !== undefined) out[k] = Number(body[k]) ? 1 : 0;
  }
  for (const k of LIST) {
    if (Array.isArray(body[k])) {
      out[k] = JSON.stringify((body[k] as unknown[]).map((x) => String(x).trim()).filter(Boolean));
    }
  }
  if (body.category_id !== undefined) {
    const id = Number(body.category_id);
    if (!Number.isInteger(id) || id <= 0) throw new InputError("Choose a category.");
    out.category_id = id;
  }
  return out;
}

/** Keeps the public specification table in step with the fields that changed. */
export function syncSpecs(
  current: Record<string, string>,
  changed: Record<string, Value>
): Record<string, string> {
  const specs = { ...current };
  for (const [field, label] of Object.entries(SPEC_LABELS)) {
    if (!(field in changed)) continue;
    if (changed[field] === null) delete specs[label];
    else specs[label] = String(changed[field]);
  }
  return specs;
}

export function parseImages(value: unknown): Array<{ url: string; is_360: number }> | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.map((img) => {
    const url = String((img as { url?: unknown })?.url ?? "");
    if (!isOwnFile(url)) throw new InputError("One of the images is not valid.");
    return { url, is_360: (img as { is_360?: boolean }).is_360 ? 1 : 0 };
  });
}

export function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
