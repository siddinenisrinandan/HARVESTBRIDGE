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
  Search,
  ShoppingCart,
  Send,
  Phone,
  User,
  Clock,
  Mic,
  DollarSign,
  AlertCircle,
} from "lucide-react";
import { Navbar } from "@/components/harvest-bridge/Navbar";
import { SellGoodsModal } from "@/components/harvest-bridge/SellGoodsModal";
import { PriceRateBoard } from "@/components/harvest-bridge/PriceRateBoard";
import { AiVoiceAssistant } from "@/components/harvest-bridge/AiVoiceAssistant";
import { SpeakerButton } from "@/components/harvest-bridge/SpeakerButton";
import { useAuth } from "@/context/AuthContext";
import { GoodsListing, CropCategory } from "@/types/dashboard";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";

export const Dashboard: React.FC = () => {
  const { currentUser, role, listings, language } = useAuth();
  const [isSellModalOpen, setIsSellModalOpen] = useState(false);
  const [isVoiceAssistantOpen, setIsVoiceAssistantOpen] = useState(false);

  // Buyer marketplace state
  const [buyerCategoryFilter, setBuyerCategoryFilter] = useState<CropCategory | "all">("all");
  const [buyerSearch, setBuyerSearch] = useState("");
  const [selectedListingForQuote, setSelectedListingForQuote] = useState<GoodsListing | null>(null);
  const [quoteQuantityTonnes, setQuoteQuantityTonnes] = useState<number>(2);
  const [quoteOfferedPrice, setQuoteOfferedPrice] = useState<number>(3400);

  const speechLang = (() => {
    switch (language) {
      case "hi": return "hi-IN";
      case "te": return "te-IN";
      case "pa": return "pa-IN";
      case "mr": return "mr-IN";
      case "gu": return "gu-IN";
      case "ta": return "ta-IN";
      default: return "en-IN";
    }
  })();

  // Filter listings for buyer view
  const filteredListings = listings.filter((item) => {
    const matchesCat = buyerCategoryFilter === "all" || item.category === buyerCategoryFilter;
    const matchesSearch =
      item.cropName.toLowerCase().includes(buyerSearch.toLowerCase()) ||
      item.farmerDistrict.toLowerCase().includes(buyerSearch.toLowerCase()) ||
      item.variety.toLowerCase().includes(buyerSearch.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const handleSendBuyerQuote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedListingForQuote) return;

    toast.success("Purchase quotation submitted!", {
      description: `SMS alert dispatched to Farmer ${selectedListingForQuote.farmerName} (${selectedListingForQuote.farmerPhone}). They will review and contact you.`,
    });
    setSelectedListingForQuote(null);
  };

  return (
    <div className="min-h-screen bg-[#F8FAF8] dark:bg-zinc-950 font-sans selection:bg-emerald-600 selection:text-white transition-colors">
      <Navbar onOpenVoiceAssistant={() => setIsVoiceAssistantOpen(true)} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
        {/* ================= TOP WELCOME & ROLE HERO ================= */}
        <div className="bg-gradient-to-r from-[#1B5E38] via-[#164c2d] to-[#0f3821] rounded-3xl p-6 sm:p-9 text-white shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-10 left-1/3 w-80 h-80 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-xs text-[11px] font-extrabold uppercase tracking-wider text-emerald-200">
                  {role === "farmer" ? "👨‍🌾 Farmer Dashboard" : "🛒 Buyer Procurement Hub"}
                </span>
                <span className="text-emerald-300 text-xs font-semibold">
                  &bull; {currentUser?.farmerDetails?.district || "Mandya, Karnataka"}
                </span>
                <SpeakerButton
                  text={
                    role === "farmer"
                      ? `Welcome Farmer ${currentUser?.name || "Sreenandan"} to your HarvestBridge Dashboard. You can sell goods, check mandi prices, and talk with Krishi AI voice assistant.`
                      : `Welcome Buyer to the agricultural marketplace. Browse verified farmer harvests with GPS tracking.`
                  }
                  lang={speechLang}
                  size="sm"
                  className="text-emerald-200 hover:text-white"
                />
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight leading-tight">
                {role === "farmer"
                  ? `Welcome, ${currentUser?.name || "Sreenandan S"}!`
                  : `Wholesale Procurement Desk`}
              </h1>

              <p className="text-emerald-100/90 text-xs sm:text-sm leading-relaxed">
                {role === "farmer"
                  ? "Sell your harvested crops with visual box selection, bag counts, camera photos, and GPS location. Get instant SMS alerts when buyers send orders."
                  : "Direct farm-gate sourcing for rice, wheat, fruits, seafood, and vegetables. Verified grain quality and direct farmer communication."}
              </p>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap items-center gap-3">
              {role === "farmer" ? (
                <>
                  <Button
                    onClick={() => setIsSellModalOpen(true)}
                    className="h-12 px-6 rounded-2xl bg-white hover:bg-emerald-50 text-[#1B5E38] font-black text-sm shadow-lg hover:shadow-xl active:scale-95 transition-all flex items-center gap-2"
                  >
                    <Plus className="w-5 h-5 stroke-[3]" />
                    <span>Sell Harvest Goods</span>
                  </Button>

                  <Button
                    onClick={() => setIsVoiceAssistantOpen(true)}
                    variant="outline"
                    className="h-12 px-5 rounded-2xl border-white/30 bg-white/10 hover:bg-white/20 text-white font-bold text-xs backdrop-blur-xs flex items-center gap-2"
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

        {/* ================= FARMER VIEW CONTENT ================= */}
        {role === "farmer" ? (
          <>
            {/* Quick Key Metrics / Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
              <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-zinc-400 text-xs font-semibold">
                  <span>Total Harvest Sold</span>
                  <Scale className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-50">
                  {currentUser?.farmerDetails?.totalHarvestSoldTonnes || 48.5} Tonnes
                </div>
                <div className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Verified Farm Delivery
                </div>
              </div>

              <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-zinc-400 text-xs font-semibold">
                  <span>Active Goods on Quest</span>
                  <Wheat className="w-4 h-4 text-amber-600" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-50">
                  {listings.length} Lots Live
                </div>
                <div className="text-[11px] text-zinc-500">
                  Rice, Wheat & Mangoes
                </div>
              </div>

              <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-zinc-400 text-xs font-semibold">
                  <span>Buyer Requests & SMS</span>
                  <MessageSquare className="w-4 h-4 text-blue-600" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-50">
                  14 Inquiries
                </div>
                <div className="text-[11px] text-blue-600 font-bold">
                  Instant SMS to +91 9845012345
                </div>
              </div>

              <div className="p-4 sm:p-5 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-xs space-y-1">
                <div className="flex items-center justify-between text-zinc-400 text-xs font-semibold">
                  <span>Total Realized Revenue</span>
                  <DollarSign className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-emerald-800 dark:text-emerald-400">
                  {currentUser?.farmerDetails?.totalSalesFormatted || "₹ 5,85,000"}
                </div>
                <div className="text-[11px] text-zinc-400">
                  Direct Bank & UPI Transfer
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
                      My Listed Goods & Buyer Quests
                    </h2>
                    <SpeakerButton
                      text="My Listed Goods and Buyer Quests. Review your active harvest listings, bag counts, photos and buyer order requests."
                      lang={speechLang}
                      size="sm"
                    />
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Live products available to verified buyers with camera photos, bag counts, and SMS alert linkage.
                  </p>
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
                {listings.map((item) => (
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
                        <div className="absolute top-2.5 left-2.5 flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-xs text-[10px] font-bold text-white">
                          <Camera className="w-3 h-3 text-emerald-400" />
                          <span>Camera Bag Verified</span>
                        </div>

                        <div className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-emerald-600 text-[10px] font-bold text-white shadow-xs">
                          {item.qualityGrade.split(" - ")[0]}
                        </div>

                        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between px-2.5 py-1 rounded-xl bg-black/75 backdrop-blur-xs text-white text-[10px]">
                          <span className="flex items-center gap-1 truncate max-w-[70%]">
                            <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
                            <span className="truncate">{item.farmerLocation}</span>
                          </span>
                          <span className="text-emerald-300 font-mono">
                            {item.gpsCoordinates ? "GPS OK" : "Reg Farm"}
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
                        <p className="mt-2.5 text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-2 italic">
                          "{item.notes}"
                        </p>
                      )}
                    </div>

                    {/* Bottom Status & Buyer SMS alert */}
                    <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="font-bold text-zinc-700 dark:text-zinc-300">
                          {item.buyerRequestsCount} Buyer Quests
                        </span>
                      </div>

                      <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-lg">
                        <MessageSquare className="w-3 h-3" />
                        <span>SMS Alert Linked</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ================= SECTION 2: LIVE MANDI PRICE RATES ================= */}
            <PriceRateBoard />

            {/* ================= SECTION 3: AI VOICE HELPER BANNER ================= */}
            <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-900 via-teal-900 to-[#14472b] text-white shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-xs flex items-center justify-center shrink-0 border border-white/20">
                  <Sparkles className="w-6 h-6 text-amber-300 animate-pulse" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base sm:text-lg font-extrabold">
                      Krishi AI Voice Navigation (अपनी भाषा में बोलें और सुनें)
                    </h3>
                    <SpeakerButton
                      text="Need help? Click the AI Voice Assistant to guide you through selling goods, checking prices, and navigating your farm dashboard in your mother tongue."
                      lang={speechLang}
                      size="sm"
                      className="text-emerald-200"
                    />
                  </div>
                  <p className="text-xs sm:text-sm text-emerald-100/80 leading-relaxed">
                    Hear daily market price audio, walk step-by-step through crop listing, and receive voice navigation in Hindi, Telugu, Punjabi, Marathi, Gujarati, Tamil, or English.
                  </p>
                </div>
              </div>

              <Button
                onClick={() => setIsVoiceAssistantOpen(true)}
                className="h-11 px-5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-black text-xs shadow-md shrink-0 flex items-center gap-2"
              >
                <Mic className="w-4 h-4" />
                <span>Open Voice Guide</span>
              </Button>
            </div>
          </>
        ) : (
          /* ================= BUYER VIEW CONTENT ================= */
          <div id="buyer-catalog" className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight">
                  Marketplace: Direct Farm-Gate Harvest Batches
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Connect directly with verified farmers. Submit bids, negotiate purchase contracts, and send instant SMS alerts.
                </p>
              </div>

              {/* Search & Category Pills */}
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={buyerSearch}
                    onChange={(e) => setBuyerSearch(e.target.value)}
                    placeholder="Search crop or district..."
                    className="w-48 sm:w-60 h-9 pl-8 pr-3 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-800 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Category Filter */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
              {(
                [
                  { id: "all", label: "All Harvests" },
                  { id: "rice", label: "🌾 Rice & Paddy" },
                  { id: "wheat", label: "🌾 Wheat" },
                  { id: "fruits", label: "🥭 Fruits" },
                  { id: "seafood", label: "🦐 Seafood & Aquaculture" },
                  { id: "vegetables", label: "🍅 Vegetables" },
                  { id: "pulses", label: "🌱 Pulses" },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setBuyerCategoryFilter(cat.id as any)}
                  className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all ${
                    buyerCategoryFilter === cat.id
                      ? "bg-[#1E5E3A] text-white shadow-xs"
                      : "bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Buyer Listings Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredListings.map((item) => (
                <div
                  key={item.id}
                  className="rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4"
                >
                  <div>
                    <div className="relative h-44 rounded-2xl overflow-hidden bg-zinc-100">
                      <img
                        src={item.bagImage}
                        alt={item.cropName}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-2 left-2 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-xs text-white text-[10px] font-bold flex items-center gap-1">
                        <Camera className="w-3 h-3 text-emerald-400" />
                        <span>Camera Bag Photo</span>
                      </div>
                      <div className="absolute bottom-2 left-2 right-2 px-2.5 py-1 rounded-xl bg-black/75 backdrop-blur-xs text-white text-[10px] flex justify-between">
                        <span className="flex items-center gap-1 truncate max-w-[75%]">
                          <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
                          <span className="truncate">{item.farmerLocation}</span>
                        </span>
                        <span className="text-emerald-300 font-mono">
                          {item.gpsCoordinates ? "GPS Verified" : "Mandi Zone"}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3.5 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50">
                          {item.cropName}
                        </h3>
                        <span className="text-xs font-black text-[#1E5E3A] dark:text-emerald-400">
                          ₹{item.expectedPricePerQuintal.toLocaleString("en-IN")}/Q
                        </span>
                      </div>
                      <p className="text-xs text-zinc-500">{item.variety}</p>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 p-2.5 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 text-xs">
                      <div>
                        <span className="text-[10px] text-zinc-400 block">Total Bags:</span>
                        <span className="font-extrabold text-zinc-800 dark:text-zinc-200">
                          {item.bagCount} Bags ({item.bagWeightKg}kg)
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-zinc-400 block">Available Tonnes:</span>
                        <span className="font-extrabold text-emerald-700 dark:text-emerald-400">
                          {item.totalTonnes} Tonnes
                        </span>
                      </div>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-xs text-zinc-500">
                      <span>Farmer: <strong className="text-zinc-800 dark:text-zinc-200">{item.farmerName}</strong></span>
                      <span className="text-[10px] bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 rounded-full font-bold">
                        {item.qualityGrade.split(" - ")[0]}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center gap-2">
                    <Button
                      onClick={() => {
                        setSelectedListingForQuote(item);
                        setQuoteOfferedPrice(item.expectedPricePerQuintal);
                        setQuoteQuantityTonnes(item.totalTonnes);
                      }}
                      className="flex-1 h-10 rounded-xl bg-[#1E5E3A] hover:bg-[#164c2d] text-white font-bold text-xs flex items-center justify-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Send Order / SMS Quote</span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {/* Buyer Mandi Reference */}
            <PriceRateBoard />
          </div>
        )}
      </main>

      {/* ================= SELL GOODS MODAL ================= */}
      <SellGoodsModal
        isOpen={isSellModalOpen}
        onClose={() => setIsSellModalOpen(false)}
      />

      {/* ================= AI VOICE ASSISTANT WIDGET ================= */}
      <AiVoiceAssistant
        isOpen={isVoiceAssistantOpen}
        onClose={() => setIsVoiceAssistantOpen(false)}
        onOpenSellModal={() => {
          setIsVoiceAssistantOpen(false);
          setIsSellModalOpen(true);
        }}
      />

      {/* ================= BUYER QUOTE MODAL ================= */}
      {selectedListingForQuote && (
        <Dialog
          open={Boolean(selectedListingForQuote)}
          onOpenChange={() => setSelectedListingForQuote(null)}
        >
          <DialogContent className="max-w-md bg-white dark:bg-zinc-900 rounded-3xl p-6">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold">
                Send Purchase Order / Quotation
              </DialogTitle>
              <DialogDescription className="text-xs text-zinc-500">
                To Farmer: {selectedListingForQuote.farmerName} &bull; {selectedListingForQuote.farmerPhone}
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSendBuyerQuote} className="space-y-4 pt-2">
              <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-xs text-emerald-900 dark:text-emerald-200">
                Crop: <strong>{selectedListingForQuote.cropName}</strong> ({selectedListingForQuote.variety})<br />
                Available: {selectedListingForQuote.totalTonnes} Tonnes ({selectedListingForQuote.bagCount} bags)
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Quantity Required (Tonnes)
                </label>
                <input
                  type="number"
                  step={0.1}
                  max={selectedListingForQuote.totalTonnes}
                  value={quoteQuantityTonnes}
                  onChange={(e) => setQuoteQuantityTonnes(parseFloat(e.target.value) || 1)}
                  className="w-full h-10 px-3 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Offered Price (₹ / Quintal)
                </label>
                <input
                  type="number"
                  value={quoteOfferedPrice}
                  onChange={(e) => setQuoteOfferedPrice(parseInt(e.target.value) || 0)}
                  className="w-full h-10 px-3 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 font-bold"
                />
              </div>

              <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-[11px] text-blue-900 dark:text-blue-200 flex items-start gap-2">
                <MessageSquare className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <span>
                  Farmer will immediately receive an instant SMS notification with your contact details and offer price.
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSelectedListingForQuote(null)}
                  className="rounded-xl text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="rounded-xl bg-[#1E5E3A] hover:bg-[#164c2d] text-white text-xs font-bold"
                >
                  Send Quotation & Trigger SMS
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};
