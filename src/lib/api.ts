const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

const NO_RETRY = ["/auth/login", "/auth/register", "/auth/refresh", "/auth/verify-email"];
const STORE_KEY = "fc_store_id";

export function getActiveStoreId(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(STORE_KEY) ?? "";
}

export function setActiveStoreId(storeId: string) {
  if (typeof window === "undefined") return;
  if (storeId) localStorage.setItem(STORE_KEY, storeId);
  else localStorage.removeItem(STORE_KEY);
}

async function raw(path: string, opts: RequestInit) {
  const storeId = getActiveStoreId();
  return fetch(BASE + path, {
    ...opts,
    credentials: "include", // send the httpOnly auth cookies
    headers: {
      "Content-Type": "application/json",
      ...(storeId ? { "x-store-id": storeId } : {}),
      ...(opts.headers ?? {}),
    },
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
    if (res.status >= 500) msg = "Something went wrong on our end. Please try again in a moment.";
    else if (!msg && res.status === 404) msg = "We couldn't find that resource. Please refresh or try again later.";
    else if (!msg) msg = "Something went wrong. Please try again.";
    throw new ApiError(msg, res.status);
  }
  return data as T;
}
