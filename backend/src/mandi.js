/**
 * Live Indian mandi (APMC) prices from the free public Mandi Price API.
 * https://mandi-api.onrender.com  — prices are ₹ per quintal.
 *
 * The API's newest data can be weeks old, so every response carries the
 * arrival dates so the app can show them honestly.
 */
const BASE = (process.env.MANDI_API_URL || "https://mandi-api.onrender.com").replace(/\/$/, "");
const CACHE_MS = 30 * 60 * 1000;
const cache = new Map(); // state -> { at, payload }

export async function getMandiPrices(state) {
  const key = state.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.payload;

  const url = `${BASE}/v1/prices?state=${encodeURIComponent(state)}`;
  let res;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  } catch {
    // serve the last good answer, even if old, rather than failing
    if (hit) return { ...hit.payload, stale: true };
    const err = new Error("The mandi price service is not reachable right now. Try again in a minute.");
    err.status = 503;
    throw err;
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) {
    const err = new Error(json?.error?.message || `Mandi price service returned ${res.status}`);
    err.status = res.status >= 500 ? 503 : 502;
    throw err;
  }

  const rows = (json.data ?? []).map((r) => ({
    id: String(r.id),
    commodity: r.commodity,
    variety: r.variety || "",
    grade: r.grade || "",
    market: r.market,
    district: r.district,
    state: r.state,
    arrivalDate: r.arrival_date,
    modalPrice: Number(r.modal_price),
    minPrice: Number(r.min_price),
    maxPrice: Number(r.max_price),
  }));
  const dates = rows.map((r) => r.arrivalDate).filter(Boolean).sort();
  const payload = {
    state: json.meta?.state ?? state,
    fetchedAt: new Date().toISOString(),
    newestArrivalDate: dates.at(-1) ?? null,
    oldestArrivalDate: dates[0] ?? null,
    count: rows.length,
    unit: "₹ per quintal",
    rows,
  };
  cache.set(key, { at: Date.now(), payload });
  return payload;
}

const LIVE_STATES = ["Karnataka", "Maharashtra", "Madhya Pradesh", "Punjab", "Uttar Pradesh"];

/**
 * Compact, newest-first lines of live prices for the agent's prompt.
 * Each line: commodity (variety) @ market, district, state: ₹modal/quintal, arrived DATE
 */
export async function liveMandiLines(perStateLimit = 150) {
  const lines = [];
  for (const state of LIVE_STATES) {
    try {
      const { rows } = await getMandiPrices(state);
      const sorted = [...rows].sort((a, b) => String(b.arrivalDate).localeCompare(String(a.arrivalDate)));
      for (const r of sorted.slice(0, perStateLimit)) {
        const variety = r.variety && r.variety !== r.commodity ? ` (${r.variety})` : "";
        lines.push(`- ${r.commodity}${variety} @ ${r.market}, ${r.district}, ${state}: ₹${Math.round(r.modalPrice)}/qtl, arrived ${r.arrivalDate}`);
      }
    } catch {
      // one state being down should not stop the others
    }
  }
  return lines;
}
