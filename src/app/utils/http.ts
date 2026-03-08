export async function parseJsonResponse<T>(response: Response): Promise<(T & { error?: string }) | { error?: string }> {
  const raw = await response.text();
  if (!raw) {
    return {};
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    return { error: `Invalid server response (HTTP ${response.status}).` };
  }
}
