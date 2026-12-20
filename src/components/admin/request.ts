/** Calls an admin API and throws an Error with a readable message when it fails. */
export async function request<T = unknown>(url: string, method = "GET", body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      ...(body instanceof FormData
        ? { body }
        : body !== undefined && {
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          }),
    });
  } catch {
    throw new Error("No connection. Check your internet and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return data as T;
}

export async function upload(file: File): Promise<{ url: string; video: boolean }> {
  const form = new FormData();
  form.append("file", file);
  return request("/api/admin/upload", "POST", form);
}

export const messageOf = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong.");
