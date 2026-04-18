/** Parse JSON API bodies; prefers `{ error: string }` from Next routes. */
export async function readApiError(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { error?: unknown };
    if (typeof body.error === "string" && body.error.trim()) {
      return body.error.trim();
    }
  } catch {
    /* ignore */
  }
  return res.statusText || "Request failed";
}
