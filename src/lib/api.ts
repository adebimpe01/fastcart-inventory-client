const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

const NO_RETRY = ["/auth/login", "/auth/register", "/auth/refresh", "/auth/verify-email"];

async function raw(path: string, opts: RequestInit) {
  return fetch(BASE + path, {
    ...opts,
    credentials: "include", // send the httpOnly auth cookies
    headers: { "Content-Type": "application/json", ...(opts.headers ?? {}) },
  });
}

export async function api<T = any>(path: string, opts: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await raw(path, opts);
  } catch {
    throw new ApiError("Can't reach the server. Make sure it is running, then try again.", 0);
  }
  // Access token lasts 15 min: try a silent refresh once, then retry.
  if (res.status === 401 && !NO_RETRY.includes(path)) {
    const r = await raw("/auth/refresh", { method: "POST" }).catch(() => null);
    if (r?.ok) res = await raw(path, opts);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    let msg = typeof data?.error === "string" ? data.error : "";
    if (res.status >= 500) msg = "The server hit an error. Check the server terminal for the details.";
    else if (!msg && res.status === 404) msg = "The server doesn't have this feature yet. Check that its route is registered in app.ts, then restart the server.";
    else if (!msg) msg = "Something went wrong. Please try again.";
    throw new ApiError(msg, res.status);
  }
  return data as T;
}
