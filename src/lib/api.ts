import { NextResponse } from "next/server";
import { getAdminSession } from "./auth";
import { InputError } from "./product-input";
import { EnquiryError } from "./queries";

export function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

/** Runs a route handler and turns thrown errors into JSON responses. */
export async function handle(label: string, message: string, fn: () => Promise<Response>) {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof InputError || err instanceof EnquiryError) return fail(err.message, 400);
    if (err instanceof SyntaxError) return fail("The request could not be read.", 400);
    console.error(`${label} error:`, err);
    return fail(message, 500);
  }
}

/** Same as handle, but only for a signed-in admin. */
export function adminOnly(label: string, message: string, fn: () => Promise<Response>) {
  return handle(label, message, async () =>
    (await getAdminSession()) ? fn() : fail("Please sign in again.", 401)
  );
}
