import React, { useEffect, useMemo, useState } from "react";
import { Search, RefreshCw, AlertTriangle, Store } from "lucide-react";
import { AGENT_API_URL } from "@/lib/agentApi";

interface MandiRow {
  id: string;
  commodity: string;
  variety: string;
  grade: string;
  market: string;
  district: string;
  state: string;
  arrivalDate: string;
  modalPrice: number;
  minPrice: number;
  maxPrice: number;
}

interface MandiResponse {
  state: string;
  fetchedAt: string;
  newestArrivalDate: string | null;
  oldestArrivalDate: string | null;
  count: number;
  unit: string;
  rows: MandiRow[];
  stale?: boolean;
}

const STATES = ["Karnataka", "Maharashtra", "Madhya Pradesh", "Punjab", "Uttar Pradesh"];
const SHOW_LIMIT = 60;
const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

const daysSince = (isoDate: string | null) => {
  if (!isoDate) return null;
  const d = new Date(isoDate + "T00:00:00");
  return Math.floor((Date.now() - d.getTime()) / 86_400_000);
};

export const LiveMandiPrices: React.FC = () => {
  const [state, setState] = useState("Karnataka");
  const [data, setData] = useState<MandiResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const load = async (s: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${AGENT_API_URL}/api/mandi/prices?state=${encodeURIComponent(s)}`);
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || `Server error ${res.status}`);
      setData(json as MandiResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load live prices.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(state);
  }, [state]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = data?.rows ?? [];
    const filtered = q
      ? list.filter(
          (r) =>
            r.commodity.toLowerCase().includes(q) ||
            r.variety.toLowerCase().includes(q) ||
            r.market.toLowerCase().includes(q) ||
            r.district.toLowerCase().includes(q)
        )
      : list;
    return filtered;
  }, [data, query]);

  const age = daysSince(data?.newestArrivalDate ?? null);
  const isOld = age !== null && age > 3;

  return (
    <section className="space-y-4 pt-2 border-t border-zinc-100 dark:border-zinc-800">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h4 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50">
            Live mandi prices
          </h4>
          <p className="text-xs text-zinc-500">₹ per quintal</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={state}
            onChange={(e) => setState(e.target.value)}
            className="h-9 px-3 text-xs font-bold rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800"
            aria-label="Choose state"
          >
            {STATES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => load(state)}
            disabled={loading}
            className="h-9 w-9 flex items-center justify-center rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 disabled:opacity-50"
            aria-label="Refresh prices"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {data && (
        <div
          className={`flex items-start gap-2 p-3 rounded-2xl text-xs ${
            isOld
              ? "bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-amber-900 dark:text-amber-200"
              : "bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 text-emerald-900 dark:text-emerald-200"
          }`}
        >
          {isOld && <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />}
          <span>
            Prices arrived at mandis from <strong>{data.oldestArrivalDate}</strong> to{" "}
            <strong>{data.newestArrivalDate}</strong>
            {age !== null && ` (${age} day${age === 1 ? "" : "s"} ago)`}.
            {isOld && " These may not be today's prices — check your local mandi before selling."}
            {data.stale && " Showing the last saved prices because the service is slow right now."}
          </span>
        </div>
      )}

      {error && (
        <p className="text-xs font-semibold text-red-600">
          {error} {data ? "" : "Make sure the backend is running."}
        </p>
      )}

      {data && (
        <>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search crop, market or district…"
              className="w-full h-10 pl-9 pr-3 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800"
            />
          </div>

          {/* Phones: price first, no sideways scrolling */}
          <ul className="md:hidden divide-y divide-zinc-100 dark:divide-zinc-800 rounded-2xl border border-zinc-200 dark:border-zinc-800">
            {rows.length === 0 && <li className="px-3 py-6 text-center text-sm text-zinc-500">No prices match your search.</li>}
            {rows.slice(0, SHOW_LIMIT).map((r) => (
              <li key={r.id} className="flex items-start justify-between gap-3 px-3 py-3">
                <div className="min-w-0">
                  <p className="font-bold text-sm text-zinc-900 dark:text-zinc-100 truncate">{r.commodity}</p>
                  <p className="text-xs text-zinc-500 truncate">
                    {r.market}
                    {r.district ? `, ${r.district}` : ""}
                  </p>
                  <p className="text-[11px] text-zinc-400">
                    {inr(r.minPrice)} – {inr(r.maxPrice)} · {r.arrivalDate}
                  </p>
                </div>
                <p className="shrink-0 text-base font-black text-[#1E5E3A] dark:text-emerald-400">{inr(r.modalPrice)}</p>
              </li>
            ))}
          </ul>

          <div className="hidden md:block overflow-x-auto rounded-2xl border border-zinc-200 dark:border-zinc-800">
            <table className="w-full text-xs">
              <thead className="bg-zinc-50 dark:bg-zinc-800/60 text-zinc-500">
                <tr>
                  <th className="text-left font-bold px-3 py-2">Crop</th>
                  <th className="text-left font-bold px-3 py-2">Market</th>
                  <th className="text-right font-bold px-3 py-2">Min – Max</th>
                  <th className="text-right font-bold px-3 py-2">Modal</th>
                  <th className="text-right font-bold px-3 py-2">Arrival</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {rows.slice(0, SHOW_LIMIT).map((r) => (
                  <tr key={r.id}>
                    <td className="px-3 py-2">
                      <p className="font-bold text-zinc-900 dark:text-zinc-100">{r.commodity}</p>
                      {r.variety && <p className="text-[11px] text-zinc-500">{r.variety}</p>}
                    </td>
                    <td className="px-3 py-2">
                      <p className="flex items-center gap-1 text-zinc-700 dark:text-zinc-300">
                        <Store className="w-3 h-3 text-zinc-400" />
                        {r.market}
                      </p>
                      <p className="text-[11px] text-zinc-500">{r.district}</p>
                    </td>
                    <td className="px-3 py-2 text-right whitespace-nowrap text-zinc-600 dark:text-zinc-400">
                      {inr(r.minPrice)} – {inr(r.maxPrice)}
                    </td>
                    <td className="px-3 py-2 text-right font-black text-[#1E5E3A] dark:text-emerald-400 whitespace-nowrap">
                      {inr(r.modalPrice)}
                    </td>
                    <td className="px-3 py-2 text-right whitespace-nowrap text-zinc-500">{r.arrivalDate}</td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-3 py-6 text-center text-zinc-500">
                      No prices match your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-zinc-500">
            Showing {Math.min(rows.length, SHOW_LIMIT)} of {rows.length} prices
            {rows.length > SHOW_LIMIT && " — use search to narrow down"}. Source: Mandi Price API.
          </p>
        </>
      )}
    </section>
  );
};
