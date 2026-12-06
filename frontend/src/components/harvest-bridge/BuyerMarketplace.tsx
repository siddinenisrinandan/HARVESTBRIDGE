import React, { useMemo, useState } from "react";
import { Search, MapPin, PackageOpen, Send, CheckCircle2, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { CropCategory, GoodsListing } from "@/types/dashboard";
import { PriceRateBoard } from "./PriceRateBoard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const CATEGORIES: { id: CropCategory | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "rice", label: "🌾 Rice" },
  { id: "wheat", label: "🌾 Wheat" },
  { id: "fruits", label: "🥭 Fruits" },
  { id: "vegetables", label: "🍅 Vegetables" },
  { id: "pulses", label: "🌱 Pulses" },
  { id: "spices", label: "🌶️ Spices" },
  { id: "cereals", label: "🌽 Cereals & Millets" },
  { id: "seafood", label: "🦐 Seafood" },
];

type SortKey = "newest" | "price_low" | "price_high" | "quantity";

const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export const BuyerMarketplace: React.FC = () => {
  const { listings, platformUsers, offers: allOffers, sendOffer, dataStatus, currentUser } = useAuth();
  // only this buyer's own offers
  const offers = useMemo(
    () => allOffers.filter((o) => !!currentUser?.uid && o.buyerUid === currentUser.uid),
    [allOffers, currentUser?.uid]
  );
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<CropCategory | "all">("all");
  const [sort, setSort] = useState<SortKey>("newest");

  const [offerFor, setOfferFor] = useState<GoodsListing | null>(null);
  const [tonnes, setTonnes] = useState(1);
  const [price, setPrice] = useState(0);

  // Buyers only see lots that are still for sale, from farmers who are not suspended.
  const available = useMemo(() => {
    const suspended = new Set(
      platformUsers.filter((u) => u.status === "suspended").map((u) => u.name)
    );
    return listings.filter((l) => l.status !== "sold" && !suspended.has(l.farmerName));
  }, [listings, platformUsers]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: available.length };
    available.forEach((l) => (c[l.category] = (c[l.category] ?? 0) + 1));
    return c;
  }, [available]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = available.filter(
      (l) =>
        (category === "all" || l.category === category) &&
        (!q ||
          l.cropName.toLowerCase().includes(q) ||
          l.variety.toLowerCase().includes(q) ||
          l.farmerDistrict.toLowerCase().includes(q))
    );
    switch (sort) {
      case "price_low":
        return [...list].sort((a, b) => a.expectedPricePerQuintal - b.expectedPricePerQuintal);
      case "price_high":
        return [...list].sort((a, b) => b.expectedPricePerQuintal - a.expectedPricePerQuintal);
      case "quantity":
        return [...list].sort((a, b) => b.totalTonnes - a.totalTonnes);
      default:
        return list; // listings are stored newest first
    }
  }, [available, category, search, sort]);

  const openOffer = (l: GoodsListing) => {
    setOfferFor(l);
    setTonnes(l.totalTonnes);
    setPrice(l.expectedPricePerQuintal);
  };

  const offeredIds = new Set(offers.map((o) => o.listingId));
  const offerTotal = tonnes * 10 * price; // 1 tonne = 10 quintals
  const priceDiff = offerFor
    ? ((price - offerFor.expectedPricePerQuintal) / offerFor.expectedPricePerQuintal) * 100
    : 0;

  const submitOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerFor) return;
    if (tonnes <= 0 || tonnes > offerFor.totalTonnes) {
      toast.error(`Enter a quantity between 0.1 and ${offerFor.totalTonnes} tonnes.`);
      return;
    }
    if (price <= 0) {
      toast.error("Enter a price greater than zero.");
      return;
    }
    try {
      await sendOffer({
        listingId: offerFor.id,
        cropName: offerFor.cropName,
        farmerName: offerFor.farmerName,
        tonnes,
        pricePerQuintal: price,
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send the offer.");
      return;
    }
    toast.success("Offer sent", {
      description: `${offerFor.farmerName} will see your offer on their dashboard. You'll see here when they accept.`,
    });
    setOfferFor(null);
  };

  return (
    <div id="buyer-catalog" className="space-y-6">
      {/* Header + search */}
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-zinc-900 dark:text-zinc-50">
            Buy direct from farmers
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            {dataStatus === "loading" ? "Loading…" : `${available.length} lots available`}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search crop, variety or district"
              className="h-12 pl-10 pr-10 rounded-2xl text-sm bg-white dark:bg-zinc-900"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full text-zinc-400 hover:text-zinc-700"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
            <SelectTrigger className="h-12 sm:w-48 rounded-2xl bg-white dark:bg-zinc-900">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest first</SelectItem>
              <SelectItem value="price_low">Price: low to high</SelectItem>
              <SelectItem value="price_high">Price: high to low</SelectItem>
              <SelectItem value="quantity">Largest quantity</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {CATEGORIES.filter((c) => c.id === "all" || counts[c.id]).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                category === c.id
                  ? "bg-[#1E5E3A] text-white"
                  : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300"
              }`}
            >
              {c.label} <span className="opacity-60">{counts[c.id] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Listings */}
      {dataStatus === "loading" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" aria-busy="true" aria-label="Loading harvest lots">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-3xl border border-zinc-200 dark:border-zinc-800 overflow-hidden animate-pulse">
              <div className="h-40 bg-zinc-200 dark:bg-zinc-800" />
              <div className="p-4 space-y-2">
                <div className="h-4 w-2/3 rounded bg-zinc-200 dark:bg-zinc-800" />
                <div className="h-6 w-1/2 rounded bg-zinc-200 dark:bg-zinc-800" />
                <div className="h-11 rounded-2xl bg-zinc-200 dark:bg-zinc-800" />
              </div>
            </div>
          ))}
        </div>
      ) : dataStatus === "error" ? (
        <div className="rounded-3xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 py-10 px-4 text-center space-y-2">
          <p className="font-bold text-red-800 dark:text-red-200">Can't reach the HarvestBridge server</p>
          <p className="text-sm text-red-700/80 dark:text-red-300/80">Check your internet connection. The page retries automatically.</p>
        </div>
      ) : shown.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-zinc-300 dark:border-zinc-700 py-16 text-center space-y-2">
          <PackageOpen className="w-10 h-10 mx-auto text-zinc-300" />
          <p className="font-bold text-zinc-700 dark:text-zinc-200">No harvest matches your search</p>
          <Button
            variant="link"
            className="text-[#1E5E3A] dark:text-emerald-400"
            onClick={() => {
              setSearch("");
              setCategory("all");
            }}
          >
            Show all lots
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {shown.map((l) => (
            <article
              key={l.id}
              className="group rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 overflow-hidden flex flex-col hover:shadow-md transition-shadow"
            >
              <div className="relative h-40 bg-zinc-100 dark:bg-zinc-800">
                <img
                  src={l.cropImage || l.bagImage}
                  alt={l.cropName}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-3 left-3 px-2 py-0.5 rounded-full bg-white/95 text-[11px] font-bold text-emerald-800">
                  {l.qualityGrade.split(" - ")[0]}
                </span>
                {l.status === "in_negotiation" && (
                  <span className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-amber-400 text-[11px] font-bold text-amber-950">
                    In talks
                  </span>
                )}
              </div>

              <div className="p-4 flex-1 flex flex-col gap-3">
                <div>
                  <h3 className="font-extrabold text-zinc-900 dark:text-zinc-50 leading-tight">{l.cropName}</h3>
                  <p className="text-xs text-zinc-500 truncate">{l.variety}</p>
                </div>

                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-xl font-black text-[#1E5E3A] dark:text-emerald-400">
                      {inr(l.expectedPricePerQuintal)}
                      <span className="text-xs font-semibold text-zinc-400"> / quintal</span>
                    </p>
                    <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                      {l.totalTonnes} tonnes available
                    </p>
                  </div>
                </div>

                <p className="text-xs text-zinc-500 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {l.farmerName} · {l.farmerDistrict}
                  </span>
                </p>

                <Button
                  onClick={() => openOffer(l)}
                  className="mt-auto h-11 rounded-2xl bg-[#1E5E3A] hover:bg-[#164c2d] text-white font-bold"
                >
                  {offeredIds.has(l.id) ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 mr-1.5" /> Offer sent · send another
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-1.5" /> Make an offer
                    </>
                  )}
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* My offers */}
      {offers.length > 0 && (
        <section className="rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-extrabold text-zinc-900 dark:text-zinc-50">My offers ({offers.length})</h2>
          </div>
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {offers.slice(0, 5).map((o) => (
              <li key={o.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="font-bold text-zinc-800 dark:text-zinc-100 truncate">{o.cropName}</p>
                  <p className="text-xs text-zinc-500">
                    {o.tonnes} t at {inr(o.pricePerQuintal)}/qtl · {o.farmerName}
                  </p>
                  {o.status === "accepted" && listings.find((l) => l.id === o.listingId)?.farmerPhone && (
                    <a
                      href={`tel:${listings.find((l) => l.id === o.listingId)?.farmerPhone.replace(/\s/g, "")}`}
                      className="inline-flex items-center gap-1 mt-1 text-xs font-bold text-[#1E5E3A] dark:text-emerald-400 underline underline-offset-2"
                    >
                      Call farmer {listings.find((l) => l.id === o.listingId)?.farmerPhone}
                    </a>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <p className="font-black text-zinc-900 dark:text-zinc-50">{inr(o.tonnes * 10 * o.pricePerQuintal)}</p>
                  {o.status === "accepted" ? (
                    <p className="text-[11px] font-black text-emerald-600 flex items-center justify-end gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Accepted
                    </p>
                  ) : o.status === "rejected" ? (
                    <p className="text-[11px] font-bold text-zinc-400">Not accepted</p>
                  ) : (
                    <p className="text-[11px] font-bold text-amber-600">Awaiting farmer</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <PriceRateBoard />

      {/* Offer dialog */}
      <Dialog open={!!offerFor} onOpenChange={(o) => !o && setOfferFor(null)}>
        <DialogContent className="w-[calc(100vw-1.5rem)] max-h-[90dvh] overflow-y-auto [&>*]:min-w-0 max-w-sm rounded-3xl p-5 sm:p-6">
          {offerFor && (
            <form onSubmit={submitOffer} className="space-y-4">
              <DialogHeader>
                <DialogTitle>Make an offer</DialogTitle>
                <DialogDescription>
                  {offerFor.cropName} from {offerFor.farmerName}. Asking {inr(offerFor.expectedPricePerQuintal)}/quintal.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-1.5">
                <Label htmlFor="offer-tonnes" className="text-xs font-bold">
                  Quantity (tonnes) · max {offerFor.totalTonnes}
                </Label>
                <Input
                  id="offer-tonnes"
                  type="number"
                  step={0.1}
                  min={0.1}
                  max={offerFor.totalTonnes}
                  value={tonnes}
                  onChange={(e) => setTonnes(parseFloat(e.target.value) || 0)}
                  className="h-11 rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="offer-price" className="text-xs font-bold">
                  Your price (₹ / quintal)
                </Label>
                <Input
                  id="offer-price"
                  type="number"
                  min={1}
                  value={price}
                  onChange={(e) => setPrice(parseInt(e.target.value) || 0)}
                  className="h-11 rounded-xl font-bold"
                />
                {price > 0 && Math.abs(priceDiff) >= 0.5 && (
                  <p className={`text-[11px] font-semibold ${priceDiff < 0 ? "text-amber-600" : "text-emerald-600"}`}>
                    {Math.abs(priceDiff).toFixed(1)}% {priceDiff < 0 ? "below" : "above"} the asking price
                  </p>
                )}
              </div>

              <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 p-4 flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-900 dark:text-emerald-200">Total offer</span>
                <span className="text-xl font-black text-emerald-900 dark:text-emerald-100">{inr(offerTotal)}</span>
              </div>

              <DialogFooter className="gap-2 sm:gap-0">
                <Button type="button" variant="outline" className="rounded-xl" onClick={() => setOfferFor(null)}>
                  Cancel
                </Button>
                <Button type="submit" className="rounded-xl bg-[#1E5E3A] hover:bg-[#164c2d] text-white font-bold">
                  Send offer
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
