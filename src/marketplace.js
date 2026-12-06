/**
 * Shared marketplace data for the farmer, buyer and admin sites.
 * Everything is stored in PostgreSQL so all three sites see the same listings,
 * offers, users, mandi rates and admin activity.
 *
 * Each record is kept as a JSON document (the same shape the frontend uses),
 * so the API stays simple and the frontend types don't change.
 */
import { requireDb } from "./db.js";

export const MARKETPLACE_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS mp_listings (
  id   TEXT PRIMARY KEY,
  seq  BIGSERIAL,
  doc  JSONB NOT NULL
);
CREATE TABLE IF NOT EXISTS mp_mandi_rates (
  id   TEXT PRIMARY KEY,
  seq  BIGSERIAL,
  doc  JSONB NOT NULL
);
CREATE TABLE IF NOT EXISTS mp_users (
  id   TEXT PRIMARY KEY,
  seq  BIGSERIAL,
  doc  JSONB NOT NULL
);
CREATE TABLE IF NOT EXISTS mp_offers (
  id   TEXT PRIMARY KEY,
  seq  BIGSERIAL,
  doc  JSONB NOT NULL
);
CREATE TABLE IF NOT EXISTS mp_activity (
  id     BIGSERIAL PRIMARY KEY,
  action TEXT NOT NULL,
  detail TEXT NOT NULL,
  at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
`;

const COLLECTIONS = {
  listings: { table: "mp_listings", newestFirst: true },
  mandiRates: { table: "mp_mandi_rates" },
  users: { table: "mp_users" },
  offers: { table: "mp_offers", newestFirst: true },
};

const pool = () => requireDb();

async function list(name) {
  const c = COLLECTIONS[name];
  const order = c.newestFirst ? "DESC" : "ASC";
  const { rows } = await pool().query(`SELECT doc FROM ${c.table} ORDER BY seq ${order}`);
  return rows.map((r) => r.doc);
}

async function count(name) {
  const { rows } = await pool().query(`SELECT count(*)::int AS n FROM ${COLLECTIONS[name].table}`);
  return rows[0].n;
}

async function insert(name, doc) {
  await pool().query(`INSERT INTO ${COLLECTIONS[name].table} (id, doc) VALUES ($1, $2)`, [doc.id, doc]);
  return doc;
}

async function patch(name, id, partial) {
  const t = COLLECTIONS[name].table;
  const { rows } = await pool().query(
    `UPDATE ${t} SET doc = doc || $2::jsonb WHERE id = $1 RETURNING doc`,
    [id, JSON.stringify(partial)]
  );
  return rows[0]?.doc ?? null;
}

async function replace(name, id, doc) {
  const t = COLLECTIONS[name].table;
  const { rows } = await pool().query(`UPDATE ${t} SET doc = $2 WHERE id = $1 RETURNING doc`, [id, doc]);
  return rows[0]?.doc ?? null;
}

async function remove(name, id) {
  const { rowCount } = await pool().query(`DELETE FROM ${COLLECTIONS[name].table} WHERE id = $1`, [id]);
  return rowCount > 0;
}

export async function logActivity(action, detail) {
  try {
    await pool().query(`INSERT INTO mp_activity (action, detail) VALUES ($1, $2)`, [action, detail]);
  } catch (err) {
    console.error("[activity] could not save:", err.message);
  }
}

/** Mounts all marketplace routes onto the Express app. */
export function mountMarketplace(app, { requireAdmin, requireUser, requireRole, asyncRoute }) {
  // ---- listings (farmers create, everyone reads, admin/farmer edit) ----
  app.get("/api/listings", asyncRoute(async (_req, res) => res.json({ listings: await list("listings") })));

  app.post("/api/listings", requireRole("farmer"), asyncRoute(async (req, res) => {
    const b = { ...(req.body ?? {}) };
    // who the farmer is comes from their signed-in account, never from the request body
    delete b.farmerUid;
    if (!b.cropName || !(b.totalQuantityKg > 0) || !(b.expectedPricePerQuintal > 0)) {
      return res.status(400).json({ error: "cropName, totalQuantityKg and expectedPricePerQuintal are required." });
    }
    const doc = {
      ...b,
      farmerUid: req.account.uid,
      farmerName: req.account.name || b.farmerName || "Farmer",
      farmerPhone: req.account.phone || b.farmerPhone || "",
      farmerDistrict: b.farmerDistrict || req.account.location || "",
      id: `list-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
      buyerRequestsCount: 0,
      status: "active",
    };
    await insert("listings", doc);
    await logActivity("Listing created", `${doc.cropName} by ${doc.farmerName ?? "farmer"}`);
    res.status(201).json({ listing: doc });
  }));

  app.patch("/api/listings/:id", ownerOrAdmin(requireAdmin, requireUser), asyncRoute(async (req, res) => {
    const changes = { ...(req.body ?? {}) };
    for (const k of ["farmerUid", "farmerName", "farmerPhone", "id"]) delete changes[k];
    const updated = await patch("listings", req.params.id, changes);
    if (!updated) return res.status(404).json({ error: "Listing not found." });
    res.json({ listing: updated });
  }));

  app.delete("/api/listings/:id", ownerOrAdmin(requireAdmin, requireUser), asyncRoute(async (req, res) => {
    const doc = (await list("listings")).find((l) => l.id === req.params.id);
    if (!(await remove("listings", req.params.id))) return res.status(404).json({ error: "Listing not found." });
    await logActivity("Listing removed", `${doc?.cropName ?? req.params.id}`);
    res.json({ ok: true });
  }));

  // ---- buyer offers ----
  // Offers hold the buyer's contact details, so each person only sees their own:
  // a buyer sees the offers they sent, a farmer sees offers on their listings, the admin sees all.
  app.get("/api/offers", (req, res, next) => {
    if (req.headers["x-admin-pin"]) {
      return requireAdmin(req, res, () => asyncRoute(async (_q, r) => r.json({ offers: await list("offers") }))(req, res, next));
    }
    if (!String(req.headers.authorization ?? "").startsWith("Bearer ")) return res.json({ offers: [] });
    const mine = asyncRoute(async (q, r) => {
      const { rows } = await pool().query(
        `SELECT o.doc FROM mp_offers o
           LEFT JOIN mp_listings l ON l.id = o.doc->>'listingId'
          WHERE o.doc->>'buyerUid' = $1 OR l.doc->>'farmerUid' = $1
          ORDER BY o.seq DESC`,
        [q.account.uid]
      );
      r.json({ offers: rows.map((row) => row.doc) });
    });
    return requireUser(req, res, () => mine(req, res, next));
  });

  app.post("/api/offers", requireRole("buyer"), asyncRoute(async (req, res) => {
    const b = { ...(req.body ?? {}) };
    const tonnes = Number(b.tonnes);
    const pricePerQuintal = Number(b.pricePerQuintal);
    if (!b.listingId || !(tonnes > 0) || !(pricePerQuintal > 0)) {
      return res.status(400).json({ error: "listingId, tonnes and pricePerQuintal are required." });
    }
    const { rows } = await pool().query("SELECT doc FROM mp_listings WHERE id = $1", [String(b.listingId)]);
    const listing = rows[0]?.doc;
    if (!listing) return res.status(404).json({ error: "This harvest is no longer listed." });
    if (listing.status === "sold") return res.status(409).json({ error: "This harvest is already sold." });
    const doc = {
      listingId: listing.id,
      cropName: listing.cropName,
      farmerName: listing.farmerName,
      tonnes,
      pricePerQuintal,
      buyerUid: req.account.uid,
      buyerEmail: req.account.email,
      buyerName: req.account.name || req.account.email,
      buyerPhone: req.account.phone || "",
      id: `offer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sentAt: new Date().toISOString(),
      status: "awaiting_farmer",
    };
    await insert("offers", doc);
    // add one to the listing's buyer-request count
    await pool()
      .query(
        `UPDATE mp_listings
            SET doc = jsonb_set(doc, '{buyerRequestsCount}', to_jsonb(COALESCE((doc->>'buyerRequestsCount')::int, 0) + 1))
          WHERE id = $1`,
        [listing.id]
      )
      .catch(() => null);
    await logActivity("Offer sent", `${tonnes} t at ₹${pricePerQuintal}/qtl on ${listing.cropName ?? listing.id}`);
    res.status(201).json({ offer: doc });
  }));

  // The farmer who owns the listing accepts or rejects a buyer's offer (once).
  app.post("/api/offers/:id/decision", requireRole("farmer"), asyncRoute(async (req, res) => {
    const decision = req.body?.decision;
    if (decision !== "accepted" && decision !== "rejected") {
      return res.status(400).json({ error: "decision must be accepted or rejected." });
    }
    const { rows } = await pool().query(
      `SELECT o.doc AS offer, l.doc AS listing FROM mp_offers o
         LEFT JOIN mp_listings l ON l.id = o.doc->>'listingId'
        WHERE o.id = $1`,
      [req.params.id]
    );
    const row = rows[0];
    if (!row) return res.status(404).json({ error: "Offer not found." });
    if (!row.listing || row.listing.farmerUid !== req.account.uid) {
      return res.status(403).json({ error: "You can only answer offers on your own listings." });
    }
    if (row.offer.status !== "awaiting_farmer") {
      return res.status(409).json({ error: "You have already answered this offer." });
    }
    const updated = await patch("offers", req.params.id, { status: decision, decidedAt: new Date().toISOString() });
    if (decision === "accepted" && row.listing.status === "active") {
      await patch("listings", row.listing.id, { status: "in_negotiation" });
    }
    await logActivity(
      decision === "accepted" ? "Offer accepted" : "Offer rejected",
      `${row.offer.cropName ?? ""} · ₹${row.offer.pricePerQuintal}/qtl from ${row.offer.buyerName ?? "buyer"}`
    );
    res.json({ offer: updated });
  }));

  // ---- mandi rates (admin only to change) ----
  app.get("/api/mandi-rates", asyncRoute(async (_req, res) => res.json({ rates: await list("mandiRates") })));
  app.post("/api/mandi-rates", requireAdmin, asyncRoute(async (req, res) => {
    const doc = { ...(req.body ?? {}), id: `mandi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` };
    await insert("mandiRates", doc);
    res.status(201).json({ rate: doc });
  }));
  app.patch("/api/mandi-rates/:id", requireAdmin, asyncRoute(async (req, res) => {
    const updated = await patch("mandiRates", req.params.id, req.body ?? {});
    if (!updated) return res.status(404).json({ error: "Rate not found." });
    res.json({ rate: updated });
  }));
  app.delete("/api/mandi-rates/:id", requireAdmin, asyncRoute(async (req, res) => {
    if (!(await remove("mandiRates", req.params.id))) return res.status(404).json({ error: "Rate not found." });
    res.json({ ok: true });
  }));

  // ---- platform users (admin only) ----
  app.get("/api/users", requireAdmin, asyncRoute(async (_req, res) => res.json({ users: await list("users") })));
  app.patch("/api/users/:id", requireAdmin, asyncRoute(async (req, res) => {
    const updated = await patch("users", req.params.id, req.body ?? {});
    if (!updated) return res.status(404).json({ error: "User not found." });
    res.json({ user: updated });
  }));
  app.delete("/api/users/:id", requireAdmin, asyncRoute(async (req, res) => {
    if (!(await remove("users", req.params.id))) return res.status(404).json({ error: "User not found." });
    res.json({ ok: true });
  }));

  // ---- admin activity log ----
  app.get("/api/activity", requireAdmin, asyncRoute(async (_req, res) => {
    const { rows } = await pool().query(`SELECT id, action, detail, at FROM mp_activity ORDER BY id DESC LIMIT 200`);
    res.json({ activity: rows.map((r) => ({ id: String(r.id), action: r.action, detail: r.detail, at: r.at })) });
  }));
  app.post("/api/activity", requireAdmin, asyncRoute(async (req, res) => {
    await logActivity(String(req.body?.action ?? "Admin action").slice(0, 120), String(req.body?.detail ?? "").slice(0, 500));
    res.status(201).json({ ok: true });
  }));

  // ---- first-run seed: any site sends its sample data, but only into EMPTY tables ----
  app.post("/api/seed", asyncRoute(async (req, res) => {
    const { listings = [], mandiRates = [], users = [] } = req.body ?? {};
    const seeded = {};
    for (const [name, items] of [["listings", listings], ["mandiRates", mandiRates], ["users", users]]) {
      if ((await count(name)) === 0 && Array.isArray(items)) {
        for (const doc of items) await insert(name, doc);
        seeded[name] = items.length;
      }
    }
    res.json({ seeded });
  }));

  // ---- admin "reset demo data": clears shared tables and loads the sample data again ----
  app.post("/api/reset", requireAdmin, asyncRoute(async (req, res) => {
    const { listings = [], mandiRates = [], users = [] } = req.body ?? {};
    const db = requireDb();
    await db.query("TRUNCATE mp_listings, mp_mandi_rates, mp_users, mp_offers");
    for (const doc of listings) await insert("listings", doc);
    for (const doc of mandiRates) await insert("mandiRates", doc);
    for (const doc of users) await insert("users", doc);
    await logActivity("Demo data reset", "Listings, mandi rates and users restored to defaults");
    res.json({ ok: true });
  }));

  // ---- counts used by the sites to know whether to seed ----
  app.get("/api/data-status", asyncRoute(async (_req, res) => {
    res.json({ listings: await count("listings"), mandiRates: await count("mandiRates"), users: await count("users") });
  }));
}

/**
 * Listing edits/deletes: the admin PIN, or the signed-in farmer who created the listing.
 * Ownership is the Google account id stored on the listing (farmerUid), checked on the server.
 */
function ownerOrAdmin(requireAdmin, requireUser) {
  return (req, res, next) => {
    if (req.headers["x-admin-pin"]) return requireAdmin(req, res, next);
    return requireUser(req, res, async () => {
      try {
        const { rows } = await requireDb().query("SELECT doc FROM mp_listings WHERE id = $1", [req.params.id]);
        if (!rows[0]) return res.status(404).json({ error: "Listing not found." });
        if (!rows[0].doc.farmerUid || rows[0].doc.farmerUid !== req.account.uid) {
          return res.status(403).json({ error: "You can only change your own listings." });
        }
        next();
      } catch (err) {
        next(err);
      }
    });
  };
}
