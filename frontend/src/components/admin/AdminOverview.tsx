import React, { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Wheat,
  IndianRupee,
  Users,
  MessageSquare,
  Scale,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { CARD, CROP_CATEGORIES, StatCard, formatDateTime, formatINR } from "./shared";

const STATUS_COLORS: Record<string, string> = {
  active: "#1E5E3A",
  in_negotiation: "#D97706",
  sold: "#71717A",
};

export const AdminOverview: React.FC = () => {
  const { listings, platformUsers, mandiRates, adminActivity } = useAuth();

  const stats = useMemo(() => {
    const totalValue = listings.reduce((s, l) => s + l.expectedTotalAmount, 0);
    const soldValue = listings
      .filter((l) => l.status === "sold")
      .reduce((s, l) => s + l.expectedTotalAmount, 0);
    const tonnes = listings.reduce((s, l) => s + l.totalTonnes, 0);
    const requests = listings.reduce((s, l) => s + l.buyerRequestsCount, 0);
    const farmers = platformUsers.filter((u) => u.role === "farmer").length;
    const buyers = platformUsers.filter((u) => u.role === "buyer").length;
    const needsAttention =
      platformUsers.filter((u) => !u.verified || u.status === "suspended").length;
    return { totalValue, soldValue, tonnes, requests, farmers, buyers, needsAttention };
  }, [listings, platformUsers]);

  const byCategory = useMemo(
    () =>
      CROP_CATEGORIES.map((cat) => ({
        category: cat.charAt(0).toUpperCase() + cat.slice(1),
        tonnes:
          Math.round(
            listings.filter((l) => l.category === cat).reduce((s, l) => s + l.totalTonnes, 0) * 10
          ) / 10,
      })).filter((d) => d.tonnes > 0),
    [listings]
  );

  const byStatus = useMemo(
    () =>
      (["active", "in_negotiation", "sold"] as const)
        .map((status) => ({
          status,
          name: status.replace("_", " "),
          value: listings.filter((l) => l.status === status).length,
        }))
        .filter((d) => d.value > 0),
    [listings]
  );

  const movers = useMemo(
    () =>
      [...mandiRates]
        .sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent))
        .slice(0, 5),
    [mandiRates]
  );

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <StatCard
          label="Total Listings"
          value={listings.length}
          hint={`${listings.filter((l) => l.status === "active").length} active`}
          icon={<Wheat className="w-4 h-4 text-amber-600" />}
        />
        <StatCard
          label="Listed Value"
          value={formatINR(stats.totalValue)}
          hint={`${formatINR(stats.soldValue)} sold`}
          icon={<IndianRupee className="w-4 h-4 text-emerald-600" />}
        />
        <StatCard
          label="Volume Listed"
          value={`${stats.tonnes.toFixed(1)} t`}
          hint={`${stats.requests} buyer requests`}
          icon={<Scale className="w-4 h-4 text-sky-600" />}
        />
        <StatCard
          label="Platform Users"
          value={platformUsers.length}
          hint={`${stats.farmers} farmers · ${stats.buyers} buyers`}
          icon={<Users className="w-4 h-4 text-violet-600" />}
        />
      </div>

      {stats.needsAttention > 0 && (
        <div className="flex items-center gap-2 p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-amber-800 dark:text-amber-300 text-xs font-semibold">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          {stats.needsAttention} user account{stats.needsAttention > 1 ? "s" : ""} unverified or
          suspended — review them in the Users tab.
        </div>
      )}

      <div className="grid lg:grid-cols-5 gap-4">
        <div className={`${CARD} p-5 lg:col-span-3`}>
          <h3 className="text-sm font-black text-zinc-900 dark:text-zinc-50 mb-4">
            Volume listed by category (tonnes)
          </h3>
          {byCategory.length === 0 ? (
            <p className="text-xs text-zinc-500 py-16 text-center">No listings yet.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byCategory} margin={{ left: -16, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#a1a1aa33" />
                  <XAxis dataKey="category" tick={{ fontSize: 11 }} stroke="#a1a1aa" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#a1a1aa" />
                  <Tooltip
                    cursor={{ fill: "#1E5E3A11" }}
                    contentStyle={{ borderRadius: 12, fontSize: 12 }}
                  />
                  <Bar dataKey="tonnes" fill="#1E5E3A" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className={`${CARD} p-5 lg:col-span-2`}>
          <h3 className="text-sm font-black text-zinc-900 dark:text-zinc-50 mb-4">
            Listings by status
          </h3>
          {byStatus.length === 0 ? (
            <p className="text-xs text-zinc-500 py-16 text-center">No listings yet.</p>
          ) : (
            <>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={byStatus}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={2}
                    >
                      {byStatus.map((d) => (
                        <Cell key={d.status} fill={STATUS_COLORS[d.status]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap justify-center gap-3 mt-2">
                {byStatus.map((d) => (
                  <div key={d.status} className="flex items-center gap-1.5 text-xs font-semibold capitalize text-zinc-600 dark:text-zinc-300">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: STATUS_COLORS[d.status] }} />
                    {d.name} ({d.value})
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className={`${CARD} p-5`}>
          <h3 className="text-sm font-black text-zinc-900 dark:text-zinc-50 mb-3">
            Biggest mandi price movers
          </h3>
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {movers.map((r) => (
              <li key={r.id} className="flex items-center justify-between py-2.5 text-xs">
                <div>
                  <p className="font-bold text-zinc-800 dark:text-zinc-100">{r.commodity}</p>
                  <p className="text-zinc-500">{r.marketName}, {r.state}</p>
                </div>
                <div className="text-right">
                  <p className="font-black text-zinc-900 dark:text-zinc-50">{formatINR(r.todayPrice)}</p>
                  <p
                    className={`font-bold flex items-center justify-end gap-0.5 ${
                      r.trend === "up" ? "text-emerald-600" : r.trend === "down" ? "text-red-600" : "text-zinc-500"
                    }`}
                  >
                    {r.trend === "up" && <TrendingUp className="w-3 h-3" />}
                    {r.trend === "down" && <TrendingDown className="w-3 h-3" />}
                    {r.changePercent > 0 ? "+" : ""}
                    {r.changePercent}%
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className={`${CARD} p-5`}>
          <h3 className="text-sm font-black text-zinc-900 dark:text-zinc-50 mb-3 flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-zinc-400" /> Recent admin activity
          </h3>
          {adminActivity.length === 0 ? (
            <p className="text-xs text-zinc-500 py-8 text-center">No admin actions yet.</p>
          ) : (
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {adminActivity.slice(0, 6).map((a) => (
                <li key={a.id} className="py-2.5 text-xs flex items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-zinc-800 dark:text-zinc-100">{a.action}</p>
                    <p className="text-zinc-500">{a.detail}</p>
                  </div>
                  <span className="text-zinc-400 whitespace-nowrap">{formatDateTime(a.at)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
