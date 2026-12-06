import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Wheat,
  Plus,
  TrendingUp,
  MapPin,
  Camera,
  Layers,
  Scale,
  MessageSquare,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Filter,
  ShoppingCart,
  Phone,
  User,
  Clock,
  Mic,
  DollarSign,
  AlertCircle,
  Trash2,
} from "lucide-react";
import { Navbar } from "@/components/harvest-bridge/Navbar";
import { SellGoodsModal } from "@/components/harvest-bridge/SellGoodsModal";
import { BuyerMarketplace } from "@/components/harvest-bridge/BuyerMarketplace";
import { PriceRateBoard } from "@/components/harvest-bridge/PriceRateBoard";
import { KrishiAgent } from "@/components/harvest-bridge/KrishiAgent";
import { AgentAction } from "@/lib/agentApi";
import { Navigate, useNavigate } from "react-router-dom";
import { SpeakerButton } from "@/components/harvest-bridge/SpeakerButton";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { ConfirmDelete } from "@/components/admin/shared";
import { ListingRequestsDialog } from "@/components/harvest-bridge/ListingRequests";
import type { GoodsListing } from "@/types/dashboard";
import { toast } from "sonner";

export const Dashboard: React.FC = () => {
  const { currentUser, role, listings, offers, language, deleteListing } = useAuth();
  const [requestsFor, setRequestsFor] = useState<GoodsListing | null>(null);
  const myFarmerName = currentUser?.farmerDetails?.name || currentUser?.name;
  // only lots this signed-in farmer listed (matched by account id, checked again on the server)
  const myListings = listings.filter((l) => !!currentUser?.uid && l.farmerUid === currentUser.uid);
  // real numbers for this farmer's own lots
  const liveLots = myListings.filter((l) => l.status !== "sold").length;
  const tonnesListed = Math.round(myListings.reduce((s, l) => s + (Number(l.totalTonnes) || 0), 0) * 100) / 100;
  const myListingIds = new Set(myListings.map((l) => l.id));
  const requestsReceived = offers.filter((o) => myListingIds.has(o.listingId)).length;
  // per listing: how many requests, how many still waiting, and the best accepted price
  const requestInfo = (listingId: string) => {
    const mine = offers.filter((o) => o.listingId === listingId);
    const accepted = mine.filter((o) => o.status === "accepted");
    return {
      total: mine.length,
      waiting: mine.filter((o) => o.status === "awaiting_farmer").length,
      acceptedPrice: accepted.length ? Math.max(...accepted.map((o) => o.pricePerQuintal)) : null,
    };
  };
  // value of sold lots: the accepted buyers' totals, or the asking total if no offer was accepted
  const soldValue = myListings
    .filter((l) => l.status === "sold")
    .reduce((s, l) => {
      const accepted = offers.filter((o) => o.listingId === l.id && o.status === "accepted");
      const dealTotal = accepted.reduce((t, o) => t + o.tonnes * 10 * o.pricePerQuintal, 0);
      return s + (dealTotal || Number(l.expectedTotalAmount) || l.totalTonnes * 10 * l.expectedPricePerQuintal || 0);
    }, 0);
  const [isSellModalOpen, setIsSellModalOpen] = useState(false);
  const [isVoiceAssistantOpen, setIsVoiceAssistantOpen] = useState(false);
  const [agentCommand, setAgentCommand] = useState<{ seq: number; actions: AgentAction[] }>();
  const navigate = useNavigate();

  // Actions decided by Krishi AI (backend) while the floating panel is open
  const handleAgentActions = (actions: AgentAction[]) => {
    const formActions = actions.filter((a) => a.type === "fill_sell_form" || a.type === "submit_sell_form");
    if (actions.some((a) => a.type === "open_sell_form") || formActions.length) {
      setIsVoiceAssistantOpen(false); // the form has its own voice bar
      setIsSellModalOpen(true);
    }
    if (formActions.length) setAgentCommand((prev) => ({ seq: (prev?.seq ?? 0) + 1, actions: formActions }));
    const nav = actions.find((a) => a.type === "navigate");
    if (nav && nav.type === "navigate") {
      setIsVoiceAssistantOpen(false);
      navigate(nav.page === "dashboard" ? "/dashboard" : `/${nav.page}`);
    }
  };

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

  if (!currentUser) return <Navigate to="/" replace />;

  return (
    <div className="min-h-screen bg-[#F8FAF8] dark:bg-zinc-950 font-sans selection:bg-emerald-600 selection:text-white transition-colors">
      <Navbar onOpenVoiceAssistant={() => setIsVoiceAssistantOpen(true)} />

      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-6 sm:space-y-8">
        {/* ================= TOP WELCOME & ROLE HERO ================= */}
        {role === "farmer" && (
        <div className="bg-gradient-to-r from-[#1B5E38] via-[#164c2d] to-[#0f3821] rounded-3xl p-5 sm:p-9 text-white shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-10 left-1/3 w-80 h-80 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-xs text-[11px] font-extrabold uppercase tracking-wider text-emerald-200">
                  {role === "farmer" ? "👨‍🌾 Farmer Dashboard" : "🛒 Buyer Procurement Hub"}
                </span>
                <span className="text-emerald-300 text-xs font-semibold">
                  {currentUser?.farmerDetails?.district ? <>&bull; {currentUser.farmerDetails.district}</> : null}
                </span>
                <SpeakerButton
                  text={
                    role === "farmer"
                      ? `Welcome ${currentUser?.name || "Farmer"} to your HarvestBridge Dashboard. You can sell goods, check mandi prices, and talk with Krishi AI voice assistant.`
                      : `Welcome Buyer to the agricultural marketplace. Browse verified farmer harvests with GPS tracking.`
                  }
                  lang={speechLang}
                  size="sm"
                  className="text-emerald-200 hover:text-white"
                />
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight leading-tight">
                {role === "farmer"
                  ? `Welcome, ${currentUser?.name || "Farmer"}!`
                  : `Wholesale Procurement Desk`}
              </h1>

            </div>

            {/* Quick Action Buttons */}
            <div className="grid grid-cols-1 sm:flex sm:flex-wrap sm:items-center gap-2.5 sm:gap-3">
              {role === "farmer" ? (
                <>
                  <Button
                    onClick={() => setIsSellModalOpen(true)}
                    className="w-full sm:w-auto h-12 px-6 rounded-2xl bg-white hover:bg-emerald-50 text-[#1B5E38] font-black text-base sm:text-sm shadow-lg hover:shadow-xl active:scale-95 transition-all flex items-center justify-center gap-2"
                  >
                    <Plus className="w-5 h-5 stroke-[3]" />
                    <span>Sell Harvest Goods</span>
                  </Button>

                  <Button
                    onClick={() => setIsVoiceAssistantOpen(true)}
                    variant="outline"
                    className="w-full sm:w-auto h-12 px-5 rounded-2xl border-white/30 bg-white/10 hover:bg-white/20 text-white font-bold text-sm backdrop-blur-xs flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
                    <span>Talk to Krishi AI</span>
                  </Button>
                </>
              ) : (
                <div className="flex items-center gap-3">
                  <div className="bg-white/10 backdrop-blur-xs border border-white/15 px-4 py-2.5 rounded-2xl text-xs">
                    <div className="text-emerald-200 text-[10px] uppercase font-bold">Available Lots</div>
                    <div className="text-lg font-black">{listings.length} Farm Batches</div>
                  </div>
                  <Button
                    onClick={() => {
                      const el = document.getElementById("buyer-catalog");
                      el?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="h-12 px-5 rounded-2xl bg-white text-[#1B5E38] font-black text-xs shadow-md"
                  >
                    <span>Browse All Lots</span>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
        )}

        {/* ================= FARMER VIEW CONTENT ================= */}
        {role === "farmer" ? (
          <>
            {/* Quick Key Metrics / Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
              <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-zinc-400 text-xs font-semibold">
                  <span>Harvest Listed</span>
                  <Scale className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-50">
                  {tonnesListed} Tonnes
                </div>
              </div>

              <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-zinc-400 text-xs font-semibold">
                  <span>Active Listings</span>
                  <Wheat className="w-4 h-4 text-amber-600" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-50">
                  {liveLots} Lots Live
                </div>
              </div>

              <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-zinc-400 text-xs font-semibold">
                  <span>Buyer Requests</span>
                  <MessageSquare className="w-4 h-4 text-blue-600" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-50">
                  {requestsReceived} {requestsReceived === 1 ? "Request" : "Requests"}
                </div>
              </div>

              <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-zinc-400 text-xs font-semibold">
                  <span>Sold Value</span>
                  <DollarSign className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-emerald-800 dark:text-emerald-400">
                  ₹ {soldValue.toLocaleString("en-IN")}
                </div>
              </div>
            </div>

            {/* ================= SECTION 1: MY ACTIVE GOODS & BUYER QUESTS ================= */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🌾</span>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight">
                      My Listings
                    </h2>
                    <SpeakerButton
                      text="My listings. Your harvest lots and buyer requests."
                      lang={speechLang}
                      size="sm"
                    />
                  </div>
                </div>

                <Button
                  onClick={() => setIsSellModalOpen(true)}
                  className="rounded-xl h-10 px-4 bg-[#1E5E3A] hover:bg-[#164c2d] text-white font-bold text-xs flex items-center gap-1.5 shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>List New Harvest</span>
                </Button>
              </div>

              {/* Grid of Farmer Listings */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {myListings.map((item) => {
                  const info = requestInfo(item.id);
                  return (
                  <div
                    key={item.id}
                    className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4 group"
                  >
                    <div>
                      {/* Top Images: Bag Photo with Camera Badge */}
                      <div className="relative h-44 rounded-2xl overflow-hidden bg-zinc-100 dark:bg-zinc-800">
                        <img
                          src={item.bagImage}
                          alt={item.cropName}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />

                        <div className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-emerald-600 text-[10px] font-bold text-white shadow-xs">
                          {item.qualityGrade.split(" - ")[0]}
                        </div>

                        {item.status === "sold" && (
                          <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                            <span className="px-4 py-1.5 rounded-xl bg-white text-zinc-900 text-sm font-black tracking-widest shadow">SOLD</span>
                          </div>
                        )}

                        {info.acceptedPrice !== null && (
                          <div className="absolute top-2.5 left-2.5 flex items-center gap-1 px-2.5 py-1 rounded-full bg-white text-[11px] font-black text-emerald-700 shadow">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Accepted · ₹{info.acceptedPrice.toLocaleString("en-IN")}/Q
                          </div>
                        )}

                        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between px-2.5 py-1 rounded-xl bg-black/75 backdrop-blur-xs text-white text-[10px]">
                          <span className="flex items-center gap-1 truncate">
                            <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
                            <span className="truncate">{item.farmerLocation}</span>
                          </span>
                        </div>
                      </div>

                      {/* Title & Variety */}
                      <div className="mt-3.5 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50 leading-tight">
                            {item.cropName}
                          </h3>
                          <span className="text-xs font-black text-[#1E5E3A] dark:text-emerald-400 whitespace-nowrap">
                            ₹{item.expectedPricePerQuintal.toLocaleString("en-IN")}/Q
                          </span>
                        </div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          {item.variety}
                        </p>
                      </div>

                      {/* Bags and Tonnes specs */}
                      <div className="mt-3 grid grid-cols-2 gap-2 p-2.5 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/70 dark:border-zinc-700/60 text-xs">
                        <div>
                          <span className="text-[10px] text-zinc-400 block">Total Bags:</span>
                          <span className="font-extrabold text-zinc-800 dark:text-zinc-200">
                            {item.bagCount} Bags ({item.bagWeightKg}kg ea)
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-zinc-400 block">Quantity:</span>
                          <span className="font-extrabold text-emerald-700 dark:text-emerald-400">
                            {item.totalTonnes} Tonnes ({item.totalQuantityKg.toLocaleString("en-IN")} kg)
                          </span>
                        </div>
                      </div>

                      {/* Notes / Quality */}
                      {item.notes && (
                        <p className="mt-2.5 text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-1 italic">
                          "{item.notes}"
                        </p>
                      )}
                    </div>

                    {/* Bottom Status & Buyer SMS alert */}
                    <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setRequestsFor(item)}
                        className="inline-flex items-center gap-2 h-10 px-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-[#1E5E3A] dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors"
                      >
                        <MessageSquare className="w-4 h-4" />
                        View requests ({info.total})
                        {info.waiting > 0 && (
                          <span className="min-w-5 h-5 px-1.5 rounded-full bg-amber-500 text-white text-[10px] font-black flex items-center justify-center">
                            {info.waiting} new
                          </span>
                        )}
                      </button>

                      <div className="flex items-center gap-1.5">
                        {/* Farmers can delete only their own listings */}
                        {item.farmerUid === currentUser?.uid && (
                          <ConfirmDelete
                            title="Delete this listing?"
                            description={`${item.cropName} — ${item.bagCount} bags (${item.totalTonnes} t) at ₹${item.expectedPricePerQuintal.toLocaleString("en-IN")}/quintal will be removed and buyers will no longer see it. This cannot be undone.`}
                            onConfirm={() => {
                              deleteListing(item.id);
                              toast.success(`${item.cropName} listing deleted`);
                            }}
                          >
                            <button
                              type="button"
                              title="Delete listing"
                              aria-label={`Delete ${item.cropName} listing`}
                              className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </ConfirmDelete>
                        )}
                      </div>
                    </div>
                  </div>
                  );
                })}
              </div>
              <ListingRequestsDialog listing={requestsFor} onOpenChange={(o) => !o && setRequestsFor(null)} />
            </div>

            {/* ================= SECTION 2: LIVE MANDI PRICE RATES ================= */}
            <PriceRateBoard />

          </>
        ) : (
          <BuyerMarketplace />
        )}
      </main>

      {/* ================= SELL GOODS MODAL ================= */}
      <SellGoodsModal
        isOpen={isSellModalOpen}
        onClose={() => setIsSellModalOpen(false)}
        agentCommand={agentCommand}
      />

      {/* ================= KRISHI AI AGENT (Gemini backend) ================= */}
      {isVoiceAssistantOpen && (
        <KrishiAgent
          variant="panel"
          screen={isSellModalOpen ? "sell_form" : "dashboard"}
          onActions={handleAgentActions}
          onClose={() => setIsVoiceAssistantOpen(false)}
        />
      )}

    </div>
  );
};
