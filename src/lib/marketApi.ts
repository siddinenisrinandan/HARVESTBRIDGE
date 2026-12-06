/**
 * Client for the shared marketplace API (backend/src/marketplace.js).
 * Listings, offers, mandi rates, users and admin activity live in PostgreSQL,
 * so the farmer, buyer and admin sites all see the same data.
 */
import { AGENT_API_URL } from "./agentApi";

export const ADMIN_PIN_KEY = "harvestbridge_admin_pin";
export const SESSION_KEY = "harvestbridge_session";

/** Our own session key, issued by the backend after Google sign-in. */
export const getSession = (): string | null => {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
};
export const setSession = (token: string | null) => {
  try {
    if (token) localStorage.setItem(SESSION_KEY, token);
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
};

export interface Account {
  uid: string;
  email: string | null;
  name: string | null;
  photoUrl: string | null;
  phone: string | null;
  role: "farmer" | "buyer" | null;
  location: string | null;
  provider?: "google" | "phone" | null;
  details?: AccountDetails;
  createdAt?: string;
}

/** Optional farm / business details the person fills in on their profile page. */
export interface AccountDetails {
  farmName?: string;
  village?: string;
  state?: string;
  landSizeAcres?: number;
  soilType?: string;
  irrigationSource?: string;
  primaryCrops?: string[];
  companyName?: string;
  gstin?: string;
  mandiLicenseNumber?: string;
}

export interface ProfileUpdate {
  role?: "farmer" | "buyer";
  name?: string;
  phone?: string;
  location?: string;
  details?: AccountDetails;
}

export interface SessionIdentity {
  farmerName?: string;
}

const adminPin = (): string | null => {
  try {
    return sessionStorage.getItem(ADMIN_PIN_KEY);
  } catch {
    return null;
  }
};

export const setAdminPin = (pin: string | null) => {
  try {
    if (pin) sessionStorage.setItem(ADMIN_PIN_KEY, pin);
    else sessionStorage.removeItem(ADMIN_PIN_KEY);
  } catch {
    // ignore
  }
};

/** Headers that prove who is asking: the admin PIN, and/or the farmer's name for their own listings. */
export const authHeaders = (who?: SessionIdentity): Record<string, string> => {
  const h: Record<string, string> = {};
  const pin = adminPin();
  if (pin) h["x-admin-pin"] = pin;
  const session = getSession();
  if (session) h["Authorization"] = `Bearer ${session}`;
  return h;
};

async function request<T>(method: string, path: string, body?: unknown, who?: SessionIdentity): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${AGENT_API_URL}${path}`, {
      method,
      headers: { "Content-Type": "application/json", ...authHeaders(who) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("Can't reach the HarvestBridge server. Is the backend running?");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || `Server error ${res.status}`);
  return data as T;
}

export const authApi = {
  google: (idToken: string) => request<{ token: string; account: Account }>("POST", "/api/auth/google", { idToken }),
  phone: (idToken: string) => request<{ token: string; account: Account }>("POST", "/api/auth/phone", { idToken }),
  me: () => request<{ account: Account }>("GET", "/api/auth/me"),
  profile: (p: ProfileUpdate) =>
    request<{ account: Account }>("POST", "/api/auth/profile", p),
  logout: () => request<{ ok: true }>("POST", "/api/auth/logout"),
};

export const marketApi = {
  dataStatus: () => request<{ listings: number; mandiRates: number; users: number }>("GET", "/api/data-status"),
  seed: (payload: unknown) => request<{ seeded: Record<string, number> }>("POST", "/api/seed", payload),
  reset: (payload: unknown) => request<{ ok: true }>("POST", "/api/reset", payload),

  listings: () => request<{ listings: unknown[] }>("GET", "/api/listings"),
  createListing: (doc: unknown, who?: SessionIdentity) => request<{ listing: unknown }>("POST", "/api/listings", doc, who),
  patchListing: (id: string, patch: unknown, who?: SessionIdentity) =>
    request<{ listing: unknown }>("PATCH", `/api/listings/${encodeURIComponent(id)}`, patch, who),
  deleteListing: (id: string, who?: SessionIdentity) =>
    request<{ ok: true }>("DELETE", `/api/listings/${encodeURIComponent(id)}`, undefined, who),

  offers: () => request<{ offers: unknown[] }>("GET", "/api/offers"),
  createOffer: (doc: unknown) => request<{ offer: unknown }>("POST", "/api/offers", doc),
  decideOffer: (id: string, decision: "accepted" | "rejected") =>
    request<{ offer: unknown }>("POST", `/api/offers/${encodeURIComponent(id)}/decision`, { decision }),

  mandiRates: () => request<{ rates: unknown[] }>("GET", "/api/mandi-rates"),
  createRate: (doc: unknown) => request<{ rate: unknown }>("POST", "/api/mandi-rates", doc),
  patchRate: (id: string, patch: unknown) => request<{ rate: unknown }>("PATCH", `/api/mandi-rates/${encodeURIComponent(id)}`, patch),
  deleteRate: (id: string) => request<{ ok: true }>("DELETE", `/api/mandi-rates/${encodeURIComponent(id)}`),

  users: () => request<{ users: unknown[] }>("GET", "/api/users"),
  patchUser: (id: string, patch: unknown) => request<{ user: unknown }>("PATCH", `/api/users/${encodeURIComponent(id)}`, patch),
  deleteUser: (id: string) => request<{ ok: true }>("DELETE", `/api/users/${encodeURIComponent(id)}`),

  activity: () => request<{ activity: { id: string; action: string; detail: string; at: string }[] }>("GET", "/api/activity"),
};
