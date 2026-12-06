import React, { useState } from "react";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Search,
  Filter,
  RefreshCw,
  MapPin,
  Calendar,
  Sparkles,
  ArrowUpRight,
} from "lucide-react";
import { MandiPriceRate, CropCategory } from "@/types/dashboard";
import { useAuth } from "@/context/AuthContext";
import { SpeakerButton } from "./SpeakerButton";
import { LiveMandiPrices } from "./LiveMandiPrices";

export const PriceRateBoard: React.FC = () => {
  const { mandiRates, language } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState<CropCategory | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  // Rates load from the server after the page opens, so track the chosen one by id.
  const [calculatorId, setCalculatorId] = useState<string | null>(null);
  const calculatorCommodity: MandiPriceRate | undefined =
    mandiRates.find((r) => r.id === calculatorId) ?? mandiRates[0];
  const setCalculatorCommodity = (rate: MandiPriceRate) => setCalculatorId(rate.id);
  const [calcQuantityQuintals, setCalcQuantityQuintals] = useState<number>(50);

  const speechLang = (() => {
    switch (language) {
      case "hi": return "hi-IN";
      case "te": return "te-IN";
      case "pa": return "pa-IN";
      case "mr": return "mr-IN";
      case "gu": return "gu-IN";
      case "ta": return "ta-IN";
      case "kn": return "kn-IN";
      case "ml": return "ml-IN";
      case "bn": return "bn-IN";
      case "or": return "or-IN";
      default: return "en-IN";
    }
  })();

  const filteredRates = mandiRates.filter((rate) => {
    const matchesCategory =
      selectedCategory === "all" || rate.category === selectedCategory;
    const matchesSearch =
      rate.commodity.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rate.marketName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      rate.variety.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const estimatedValue = Math.round(
    calcQuantityQuintals * (calculatorCommodity?.todayPrice ?? 0)
  );

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-3xl p-5 sm:p-7 shadow-sm space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">📊</span>
            <h3 className="text-xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight">
              Mandi Price Rates
            </h3>
            <SpeakerButton
              text="Mandi price rates for rice, wheat, fruits, seafood and vegetables."
              lang={speechLang}
              size="sm"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-zinc-500">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            Live Updates Active
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          {(
            [
              { id: "all", label: "All Items" },
              { id: "rice", label: "🌾 Rice" },
              { id: "wheat", label: "🌾 Wheat" },
              { id: "fruits", label: "🥭 Fruits" },
              { id: "seafood", label: "🦐 Seafood" },
              { id: "vegetables", label: "🍅 Vegetables" },
              { id: "pulses", label: "🌱 Pulses" },
            ] as const
          ).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id as any)}
              className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all ${
                selectedCategory === cat.id
                  ? "bg-[#1E5E3A] text-white shadow-xs"
                  : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search crop or mandi..."
            className="w-full h-9 pl-8 pr-3 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#1E5E3A]"
          />
        </div>
      </div>

      {/* Rates Table / Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {filteredRates.map((rate) => {
          const isUp = rate.trend === "up";
          const isDown = rate.trend === "down";

          return (
            <div
              key={rate.id}
              onClick={() => setCalculatorCommodity(rate)}
              className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/40 hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-white dark:hover:bg-zinc-800 transition-all cursor-pointer space-y-3 group"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-50 group-hover:text-[#1E5E3A] dark:group-hover:text-emerald-400 transition-colors">
                    {rate.commodity}
                  </h4>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {rate.variety}
                  </p>
                </div>

                <div
                  className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-black ${
                    isUp
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                      : isDown
                      ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
                      : "bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-300"
                  }`}
                >
                  {isUp && <TrendingUp className="w-3 h-3 stroke-[2.5]" />}
                  {isDown && <TrendingDown className="w-3 h-3 stroke-[2.5]" />}
                  {!isUp && !isDown && <Minus className="w-3 h-3" />}
                  <span>
                    {rate.changePercent > 0 ? `+${rate.changePercent}%` : `${rate.changePercent}%`}
                  </span>
                </div>
              </div>

              {/* Price Details */}
              <div className="flex items-baseline justify-between pt-1">
                <div>
                  <span className="text-2xl font-black text-zinc-900 dark:text-zinc-50">
                    ₹{rate.todayPrice.toLocaleString("en-IN")}
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400 ml-1">
                    / Quintal
                  </span>
                </div>
                <div className="text-right text-[11px] text-zinc-400">
                  Prev: ₹{rate.yesterdayPrice}
                </div>
              </div>

              {/* Min - Max Range */}
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] text-zinc-400">
                  <span>Min: ₹{rate.minPrice}</span>
                  <span>Max: ₹{rate.maxPrice}</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-zinc-200 dark:bg-zinc-700 overflow-hidden">
                  <div
                    className="h-full bg-emerald-600 rounded-full"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(
                          15,
                          ((rate.todayPrice - rate.minPrice) /
                            (rate.maxPrice - rate.minPrice || 1)) *
                            100
                        )
                      )}%`,
                    }}
                  />
                </div>
              </div>

              {/* Location & Time Footer */}
              <div className="pt-2 border-t border-zinc-200/70 dark:border-zinc-800 flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
                <span className="flex items-center gap-1 font-medium">
                  <MapPin className="w-3 h-3 text-[#1E5E3A]" />
                  {rate.marketName}, {rate.state}
                </span>
                <span>{rate.updatedTime}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Crop Revenue Calculator Card */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 dark:from-emerald-950/40 dark:via-zinc-900 dark:to-emerald-950/40 border border-emerald-200/90 dark:border-emerald-800/80 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <h4 className="text-sm font-extrabold text-emerald-950 dark:text-emerald-100">
              Quick Mandi Value Calculator (फसल मूल्य कैलकुलेटर)
            </h4>
          </div>
          <p className="text-xs text-emerald-800/80 dark:text-emerald-300">
            Selected: <span className="font-bold">{calculatorCommodity?.commodity ?? "—"}</span> at{" "}
            <span className="font-bold">₹{calculatorCommodity?.todayPrice ?? 0}/Quintal</span> ({calculatorCommodity?.marketName ?? "—"})
          </p>
        </div>

        <div className="grid grid-cols-1 sm:flex sm:items-center gap-2.5 sm:gap-3">
          <div className="flex items-center gap-1.5 bg-white dark:bg-zinc-800 px-3 h-11 rounded-xl border border-emerald-200 dark:border-zinc-700">
            <span className="text-xs font-bold text-zinc-500">Harvest:</span>
            <input
              type="number"
              min={1}
              value={calcQuantityQuintals}
              onChange={(e) => setCalcQuantityQuintals(Math.max(1, parseInt(e.target.value) || 0))}
              className="flex-1 sm:flex-none w-16 min-w-0 text-center text-base font-black bg-transparent text-zinc-900 dark:text-zinc-50 focus:outline-none"
            />
            <span className="text-xs font-bold text-zinc-500">Quintals</span>
          </div>

          <div className="bg-[#1E5E3A] text-white px-4 py-2 rounded-xl text-left sm:text-right">
            <div className="text-[10px] text-emerald-200 font-semibold uppercase tracking-wider">
              Estimated Value
            </div>
            <div className="text-lg font-black leading-tight">
              ₹ {estimatedValue.toLocaleString("en-IN")}
            </div>
          </div>
        </div>
      </div>
      <LiveMandiPrices />
    </div>
  );
};
