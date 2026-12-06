/**
 * Real sign-in for HarvestBridge: "Continue with Google" via Firebase Authentication.
 *
 * 1. The website signs the person in with Google (Firebase) and sends us Google's signed ID token.
 * 2. We verify that token with Google's public keys (firebase-admin) — a fake or edited token fails.
 * 3. We keep the account in PostgreSQL and hand back our own random session key.
 * 4. Every protected request sends "Authorization: Bearer <session key>" and we look the person up.
 *
 * Only the public Firebase project ID is needed (FIREBASE_PROJECT_ID) — no secret key file.
 */
import crypto from "node:crypto";
import { initializeApp, getApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { requireDb, dbStatus } from "./db.js";

export const AUTH_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS accounts (
  uid         TEXT PRIMARY KEY,
  email       TEXT,
  name        TEXT,
  photo_url   TEXT,
  phone       TEXT,
  role        TEXT CHECK (role IN ('farmer', 'buyer')),
  location    TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_login  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sessions (
  token       TEXT PRIMARY KEY,
  uid         TEXT NOT NULL REFERENCES accounts(uid) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at  TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_uid_idx ON sessions (uid);
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS provider TEXT;
ALTER TABLE accounts ADD COLUMN IF NOT EXISTS details JSONB NOT NULL DEFAULT '{}'::jsonb;
`;

const SESSION_DAYS = 30;

export function firebaseConfigured() {
  return Boolean(process.env.FIREBASE_PROJECT_ID?.trim());
}

function firebaseAuth() {
  if (!firebaseConfigured()) {
    const err = new Error("Google sign-in is not set up yet (FIREBASE_PROJECT_ID missing in backend/.env).");
    err.status = 503;
    throw err;
  }
  if (!getApps().length) initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID.trim() });
  return getAuth();
}

const publicAccount = (row) =>
  row && {
    uid: row.uid,
    email: row.email,
    name: row.name,
    photoUrl: row.photo_url,
    phone: row.phone,
    role: row.role,
    location: row.location,
    provider: row.provider,
    details: row.details ?? {},
    createdAt: row.created_at,
  };

/** Optional profile extras (farm / business). Only these keys are kept, all as short text. */
const DETAIL_TEXT = {
  farmName: 80,
  village: 120,
  state: 40,
  soilType: 80,
  irrigationSource: 80,
  companyName: 100,
  gstin: 20,
  mandiLicenseNumber: 40,
};
function cleanDetails(input) {
  if (!input || typeof input !== "object") return {};
  const out = {};
  for (const [key, max] of Object.entries(DETAIL_TEXT)) {
    if (typeof input[key] === "string") out[key] = input[key].trim().slice(0, max);
  }
  if (input.landSizeAcres !== undefined) {
    const n = Number(input.landSizeAcres);
    out.landSizeAcres = Number.isFinite(n) && n >= 0 && n <= 100000 ? Math.round(n * 100) / 100 : 0;
  }
  if (Array.isArray(input.primaryCrops)) {
    out.primaryCrops = input.primaryCrops
      .filter((c) => typeof c === "string" && c.trim())
      .slice(0, 12)
      .map((c) => c.trim().slice(0, 40));
  }
  return out;
}

/** Admin site's user list (mp_users) mirrors real accounts so the admin can verify/suspend them. */
async function mirrorToAdminUsers(acc) {
  if (!acc.role) return;
  const doc = {
    id: acc.uid,
    name: acc.name || acc.email,
    email: acc.email || "",
    phone: acc.phone || "",
    role: acc.role,
    location: acc.location || "",
    status: "active",
    verified: true, // Google verified the email address
    joinedAt: new Date().toISOString().slice(0, 10),
  };
  await requireDb().query(
    `INSERT INTO mp_users (id, doc) VALUES ($1, $2)
     ON CONFLICT (id) DO UPDATE SET doc = mp_users.doc || jsonb_build_object('name', $3::text, 'phone', $4::text, 'role', $5::text, 'location', $6::text)`,
    [acc.uid, doc, doc.name, doc.phone, doc.role, doc.location]
  );
}

async function adminStatus(uid) {
  const { rows } = await requireDb().query("SELECT doc->>'status' AS status FROM mp_users WHERE id = $1", [uid]);
  return rows[0]?.status ?? "active";
}

/** "+919999900001" -> "+91 9999900001" (same format the profile form saves) */
function formatPhone(e164) {
  if (!e164) return null;
  const m = /^\+91(\d{10})$/.exec(e164);
  return m ? `+91 ${m[1]}` : e164;
}

const PROVIDERS = { google: "google.com", phone: "phone" };

/** Exchange a Firebase ID token (Google or phone OTP) for our own session. */
export async function signInWithFirebase(idToken, method = "google") {
  if (typeof idToken !== "string" || !idToken) {
    const err = new Error("Missing Google sign-in token.");
    err.status = 400;
    throw err;
  }
  let decoded;
  try {
    decoded = await firebaseAuth().verifyIdToken(idToken);
  } catch (e) {
    if (e.status) throw e;
    const err = new Error("Google sign-in could not be verified. Please try again.");
    err.status = 401;
    throw err;
  }
  const expected = PROVIDERS[method];
  if (!expected || decoded.firebase?.sign_in_provider !== expected) {
    const err = new Error(method === "phone" ? "Please sign in with your phone number." : "Please sign in with Google.");
    err.status = 401;
    throw err;
  }
  if (method === "phone" && !decoded.phone_number) {
    const err = new Error("Phone number could not be verified.");
    err.status = 401;
    throw err;
  }
  const db = requireDb();
  const { rows } = await db.query(
    `INSERT INTO accounts (uid, email, name, photo_url, phone, provider) VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (uid) DO UPDATE SET email = COALESCE(EXCLUDED.email, accounts.email),
       photo_url = COALESCE(EXCLUDED.photo_url, accounts.photo_url),
       phone = CASE WHEN EXCLUDED.provider = 'phone' THEN EXCLUDED.phone ELSE accounts.phone END,
       provider = EXCLUDED.provider, last_login = now()
     RETURNING *`,
    [
      decoded.uid,
      decoded.email ?? null,
      decoded.name ?? null,
      decoded.picture ?? null,
      method === "phone" ? formatPhone(decoded.phone_number) : null,
      method,
    ]
  );
  const account = rows[0];
  if ((await adminStatus(account.uid)) === "suspended") {
    const err = new Error("This account is suspended. Please contact HarvestBridge support.");
    err.status = 403;
    throw err;
  }
  const token = crypto.randomBytes(32).toString("hex");
  await db.query(
    `INSERT INTO sessions (token, uid, expires_at) VALUES ($1, $2, now() + interval '${SESSION_DAYS} days')`,
    [token, account.uid]
  );
  return { token, account: publicAccount(account) };
}

/** Finish the account the first time: farmer or buyer, name, phone, location. */
export async function completeProfile(uid, { role, name, phone, location, details }) {
  const db = requireDb();
  const current = (await db.query("SELECT * FROM accounts WHERE uid = $1", [uid])).rows[0];
  if (!current) {
    const err = new Error("Account not found.");
    err.status = 404;
    throw err;
  }
  // role is chosen once; changing it later is an admin decision
  const newRole = current.role ?? (role === "farmer" || role === "buyer" ? role : null);
  if (!newRole) {
    const err = new Error("Choose farmer or buyer.");
    err.status = 400;
    throw err;
  }
  const clean = (v, max) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
  // a phone number verified by OTP can't be swapped for another one here
  if (current.provider === "phone") phone = null;
  const { rows } = await db.query(
    `UPDATE accounts SET role = $2, name = COALESCE($3, name), phone = COALESCE($4, phone), location = COALESCE($5, location),
       details = details || $6::jsonb
     WHERE uid = $1 RETURNING *`,
    [uid, newRole, clean(name, 80), clean(phone, 20), clean(location, 120), JSON.stringify(cleanDetails(details))]
  );
  await mirrorToAdminUsers(rows[0]).catch((e) => console.warn("[auth] admin mirror failed:", e.message));
  return publicAccount(rows[0]);
}

export async function signOut(token) {
  await requireDb().query("DELETE FROM sessions WHERE token = $1", [token]);
}

/** Express middleware: requires a valid session; sets req.account. */
export async function requireUser(req, res, next) {
  try {
    const header = String(req.headers.authorization ?? "");
    const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
    if (!token) return res.status(401).json({ error: "Please sign in." });
    if (dbStatus().state !== "connected") return res.status(503).json({ error: "The database is not connected." });
    const { rows } = await requireDb().query(
      `SELECT a.* FROM sessions s JOIN accounts a ON a.uid = s.uid WHERE s.token = $1 AND s.expires_at > now()`,
      [token]
    );
    if (!rows[0]) return res.status(401).json({ error: "Your sign-in has expired. Please sign in again." });
    if ((await adminStatus(rows[0].uid)) === "suspended") {
      return res.status(403).json({ error: "This account is suspended." });
    }
    req.account = publicAccount(rows[0]);
    req.sessionToken = token;
    next();
  } catch (err) {
    next(err);
  }
}

/** Like requireUser, but also checks the role (farmer or buyer). */
export const requireRole = (role) => (req, res, next) =>
  requireUser(req, res, () => {
    if (req.account.role !== role) return res.status(403).json({ error: `Only ${role}s can do this.` });
    next();
  });
