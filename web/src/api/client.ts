/** An error from the API, in the one shape the server uses for all of them. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    /** Field path ("address.zip") to message, when the server rejected specific fields. */
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

/** Calls the API and returns the parsed body, or throws an ApiError. */
export async function api<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method: options.method ?? "GET",
      headers: options.body === undefined ? undefined : { "Content-Type": "application/json" },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(0, "network", "Can't reach the server. Check your connection and try again.");
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const error = payload?.error;
    throw new ApiError(response.status, error?.code ?? "unknown", error?.message ?? "Something went wrong", error?.fields);
  }
  return payload as T;
}
