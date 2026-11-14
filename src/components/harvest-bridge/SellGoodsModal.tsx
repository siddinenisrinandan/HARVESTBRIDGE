import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { KrishiAgent } from "./KrishiAgent";
import { AgentAction } from "@/lib/agentApi";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import {
  Camera,
  Upload,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Layers,
  Scale,
  ShieldCheck,
  Check,
  Wheat,
  Image as ImageIcon,
  DollarSign,
  MessageSquare,
} from "lucide-react";
import { CropCategory, CropProductOption, GoodsListing } from "@/types/dashboard";
import { PRODUCT_OPTIONS } from "@/lib/mockData";
import { useAuth } from "@/context/AuthContext";
import { SpeakerButton } from "./SpeakerButton";
import { toast } from "sonner";

interface SellGoodsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (listing: GoodsListing) => void;
  /** Actions from the floating Krishi AI panel; `seq` changes for every new command */
  agentCommand?: { seq: number; actions: AgentAction[] };
}

export const SellGoodsModal: React.FC<SellGoodsModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  agentCommand,
}) => {
  const { currentUser, addListing, language } = useAuth();
  const navigate = useNavigate();

  // Category filter for the visual selection boxes
  const [selectedCategory, setSelectedCategory] = useState<CropCategory | "all">("all");
  const [selectedProduct, setSelectedProduct] = useState<CropProductOption>(
    PRODUCT_OPTIONS[0]
  );

  // Quantity & Bags
  const [bagCount, setBagCount] = useState<number>(100);
  const [bagWeightKg, setBagWeightKg] = useState<number>(50);
  const [unitMode, setUnitMode] = useState<"kg" | "tonnes">("tonnes");

  // Quality details
  const [qualityGrade, setQualityGrade] = useState<
    "Grade A - Export / Premium" | "Grade A - Premium" | "Grade B - Standard" | "Fair Average Quality (FAQ)"
  >("Grade A - Export / Premium");
  const [moisturePercent, setMoisturePercent] = useState<number>(12.0);
  const [expectedPricePerQuintal, setExpectedPricePerQuintal] = useState<number>(
    PRODUCT_OPTIONS[0].suggestedMandiRate
  );

  // Photos & Location
  const [bagImagePreview, setBagImagePreview] = useState<string>(
    PRODUCT_OPTIONS[0].image
  );
  const [grainQualityImage, setGrainQualityImage] = useState<string>("");
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [farmLocation, setFarmLocation] = useState<string>(
    currentUser?.farmerDetails
      ? `${currentUser.farmerDetails.village}, ${currentUser.farmerDetails.district}, ${currentUser.farmerDetails.state}`
      : "Gowripura Village, Maddur Taluk, Mandya, Karnataka"
  );
  const [gpsCoords, setGpsCoords] = useState<string>("12.5226° N, 76.8976° E");
  const [notes, setNotes] = useState<string>(
    "Cleaned, double-sieved and packed in fresh gunny bags. Ready for mandi pickup."
  );

  // Speech language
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

  // Calculated totals
  const totalQuantityKg = bagCount * bagWeightKg;
  const totalTonnes = Number((totalQuantityKg / 1000).toFixed(2));
  const totalQuintals = totalQuantityKg / 100;
  const totalExpectedAmount = Math.round(totalQuintals * expectedPricePerQuintal);

  // Handle selecting a crop box
  const handleSelectProduct = (product: CropProductOption) => {
    setSelectedProduct(product);
    setExpectedPricePerQuintal(product.suggestedMandiRate);
    setBagWeightKg(product.standardBagWeight);
    setBagImagePreview(product.image);
    toast.info(`Selected ${product.name}`);
  };

  // Simulate camera photo snap or file upload
  const handleSimulateCameraCapture = () => {
    // Provide a realistic high-definition grain/bag photograph
    const sampleBagPhotos = [
      "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?auto=format&fit=crop&w=800&q=80",
    ];
    const picked = sampleBagPhotos[Math.floor(Math.random() * sampleBagPhotos.length)];
    setBagImagePreview(picked);
    toast.success("Camera captured bag photo successfully with GPS watermark!");
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setBagImagePreview(reader.result as string);
        toast.success("Bag image uploaded!");
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGrainQualityUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setGrainQualityImage(reader.result as string);
        toast.success("Crop quality closeup uploaded!");
      };
      reader.readAsDataURL(file);
    }
  };

  // Location GPS auto-detect
  const handleDetectLocation = () => {
    setIsDetectingLocation(true);
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setIsDetectingLocation(false);
          const coords = `${pos.coords.latitude.toFixed(4)}° N, ${pos.coords.longitude.toFixed(4)}° E`;
          setGpsCoords(coords);
          toast.success(`GPS Location acquired: ${coords}`);
        },
        () => {
          setIsDetectingLocation(false);
          // Fallback realistic Mandya Ag Zone GPS
          setGpsCoords("12.5226° N, 76.8976° E (Mandya Ag Zone)");
          toast.info("Location set to Registered Farm Coordinates");
        },
        { timeout: 6000 }
      );
    } else {
      setIsDetectingLocation(false);
      setGpsCoords("12.5226° N, 76.8976° E");
      toast.info("Using registered farm coordinates");
    }
  };

  // Submit listing
  const handleSubmitListing = (e: React.FormEvent) => {
    e.preventDefault();
    submitListing();
  };

  // ---------- Krishi AI agent integration ----------
  const getFormSnapshot = () => ({
    productId: selectedProduct.id,
    productName: selectedProduct.name,
    bagCount,
    bagWeightKg,
    qualityGrade,
    moisturePercent,
    expectedPricePerQuintal,
    farmLocation,
    notes,
  });

  const applyAgentActions = (actions: AgentAction[]) => {
    for (const action of actions) {
      if (action.type === "fill_sell_form") {
        const f = action.fields;
        const product = f.productId ? PRODUCT_OPTIONS.find((p) => p.id === f.productId) : undefined;
        if (product) {
          // same as clicking the crop box; explicit values below override its defaults
          setSelectedCategory("all");
          setSelectedProduct(product);
          setExpectedPricePerQuintal(product.suggestedMandiRate);
          setBagWeightKg(product.standardBagWeight);
          setBagImagePreview(product.image);
        }
        if (f.bagCount !== undefined) setBagCount(f.bagCount);
        if (f.bagWeightKg !== undefined) setBagWeightKg(f.bagWeightKg);
        if (f.qualityGrade !== undefined) setQualityGrade(f.qualityGrade);
        if (f.moisturePercent !== undefined) setMoisturePercent(f.moisturePercent);
        if (f.expectedPricePerQuintal !== undefined) setExpectedPricePerQuintal(f.expectedPricePerQuintal);
        if (f.farmLocation !== undefined) setFarmLocation(f.farmLocation);
        if (f.notes !== undefined) setNotes(f.notes);
      } else if (action.type === "submit_sell_form") {
        // wait one render so any values filled in the same reply are included
        setPendingSubmit(true);
      } else if (action.type === "navigate") {
        onClose();
        navigate(action.page === "dashboard" ? "/dashboard" : `/${action.page}`);
      }
    }
  };

  const [pendingSubmit, setPendingSubmit] = useState(false);
  useEffect(() => {
    if (!pendingSubmit) return;
    setPendingSubmit(false);
    submitListing();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingSubmit]);

  // Commands coming from the floating Krishi AI panel (e.g. "sell 50 bags of wheat")
  useEffect(() => {
    if (isOpen && agentCommand?.actions.length) applyAgentActions(agentCommand.actions);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agentCommand?.seq, isOpen]);

  const submitListing = () => {
    if (bagCount <= 0) {
      toast.error("Please enter a valid bag count");
      return;
    }

    if (expectedPricePerQuintal <= 0) {
      toast.error("Please specify expected price per quintal");
      return;
    }

    const newListing = addListing({
      farmerName: currentUser?.farmerDetails?.name || currentUser?.name || "Sreenandan S",
      farmerPhone: currentUser?.farmerDetails?.phone || currentUser?.phone || "+91 98450 12345",
      farmerLocation: farmLocation,
      farmerDistrict: currentUser?.farmerDetails?.district || "Mandya, Karnataka",
      category: selectedProduct.category,
      cropName: selectedProduct.name,
      variety: selectedProduct.variety,
      totalQuantityKg,
      totalTonnes,
      bagCount,
      bagWeightKg,
      bagImage: bagImagePreview || selectedProduct.image,
      cropImage: grainQualityImage || selectedProduct.image,
      qualityGrade,
      moisturePercent,
      expectedPricePerQuintal,
      expectedTotalAmount: totalExpectedAmount,
      gpsCoordinates: gpsCoords,
      smsAlertEnabled: true,
      notes,
    });

    toast.success("Harvest listed successfully! Live under Buyer Quests.", {
      description: "SMS notification alert active: You will receive an SMS as soon as a buyer places an order.",
    });

    if (onSuccess) {
      onSuccess(newListing);
    }
    onClose();
  };

  const filteredProducts =
    selectedCategory === "all"
      ? PRODUCT_OPTIONS
      : PRODUCT_OPTIONS.filter((p) => p.category === selectedCategory);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 sm:p-7 shadow-2xl">
        <DialogHeader className="border-b border-zinc-100 dark:border-zinc-800 pb-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 flex items-center justify-center font-bold">
                <Wheat className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
              </div>
              <div>
                <DialogTitle className="text-xl sm:text-2xl font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                  <span>Sell Harvest Goods</span>
                  <SpeakerButton
                    text="Sell Goods form. Choose your crop, enter bags quantity, upload bag photos with camera, verify quality and set your rate."
                    lang={speechLang}
                    size="sm"
                  />
                </DialogTitle>
                <DialogDescription className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Direct farm-to-buyer listing with verified location and instant SMS alerts on buyer orders.
                </DialogDescription>
              </div>
            </div>
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Direct Mandi Quest</span>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmitListing} className="space-y-6 pt-3">
          {/* ================= KRISHI AI: FILL BY VOICE ================= */}
          <KrishiAgent
            variant="inline"
            screen="sell_form"
            getForm={getFormSnapshot}
            onActions={applyAgentActions}
          />

          {/* ================= STEP 1: VISUAL PRODUCT SELECTOR BOXES ================= */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-[#1E5E3A] text-white text-xs font-bold flex items-center justify-center">
                  1
                </span>
                <label className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                  Select Product / Crop
                </label>
                <SpeakerButton
                  text="Step 1: Choose your product. Click on any box like Rice, Wheat, Fruits or Seafood."
                  lang={speechLang}
                  size="sm"
                />
              </div>

              {/* Category Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
                {(
                  [
                    { id: "all", label: "All" },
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
                    className={`px-2.5 py-1 rounded-xl font-semibold whitespace-nowrap transition-all ${
                      selectedCategory === cat.id
                        ? "bg-[#1E5E3A] text-white shadow-xs"
                        : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Visual Crop Boxes Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-56 overflow-y-auto p-1 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl bg-zinc-50/50 dark:bg-zinc-950/40">
              {filteredProducts.map((prod) => {
                const isSelected = selectedProduct.id === prod.id;
                return (
                  <div
                    key={prod.id}
                    onClick={() => handleSelectProduct(prod)}
                    className={`group relative flex flex-col rounded-2xl border-2 overflow-hidden cursor-pointer transition-all ${
                      isSelected
                        ? "border-[#1E5E3A] bg-emerald-50/80 dark:bg-emerald-950/50 shadow-md ring-2 ring-emerald-600/30"
                        : "border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:border-emerald-300"
                    }`}
                  >
                    <div className="relative h-24 w-full overflow-hidden bg-zinc-100">
                      <img
                        src={prod.image}
                        alt={prod.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute top-1.5 right-1.5">
                        {isSelected && (
                          <div className="w-5 h-5 rounded-full bg-[#1E5E3A] text-white flex items-center justify-center shadow-xs">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </div>
                        )}
                      </div>
                      <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-black/60 backdrop-blur-xs text-[10px] font-bold text-white capitalize">
                        {prod.category}
                      </span>
                    </div>

                    <div className="p-2.5 flex-1 flex flex-col justify-between">
                      <div>
                        <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 leading-snug line-clamp-1">
                          {prod.name}
                        </h4>
                        <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5 line-clamp-1">
                          {prod.variety}
                        </p>
                      </div>

                      <div className="mt-2 pt-1 border-t border-zinc-100 dark:border-zinc-700/60 flex items-center justify-between">
                        <span className="text-[10px] text-zinc-400">Mandi Rate:</span>
                        <span className="text-xs font-extrabold text-[#1E5E3A] dark:text-emerald-400">
                          ₹{prod.suggestedMandiRate.toLocaleString("en-IN")}/Q
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Selected Product Banner */}
            <div className="flex items-center justify-between p-3 rounded-2xl bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200/90 dark:border-emerald-800/80 text-xs">
              <div className="flex items-center gap-2.5">
                <span className="text-lg">🌾</span>
                <div>
                  <span className="font-bold text-emerald-950 dark:text-emerald-200">
                    Selected: {selectedProduct.name}
                  </span>
                  <span className="text-emerald-700 dark:text-emerald-400 ml-2">
                    ({selectedProduct.variety})
                  </span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-zinc-500 dark:text-zinc-400 text-[11px]">Today's Bench Rate: </span>
                <span className="font-bold text-emerald-800 dark:text-emerald-300">
                  ₹{selectedProduct.suggestedMandiRate}/Quintal
                </span>
              </div>
            </div>
          </div>

          {/* ================= STEP 2: QUANTITY, BAGS & TONNES ================= */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#1E5E3A] text-white text-xs font-bold flex items-center justify-center">
                2
              </span>
              <label className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                Quantity & Bag Count
              </label>
              <SpeakerButton
                text="Step 2: Enter the number of bags and weight per bag. Total quantity in kilograms and tonnes is calculated automatically."
                lang={speechLang}
                size="sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Bag Count */}
              <div className="space-y-1.5 p-3 rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#1E5E3A]" />
                  <span>Number of Bags (बोरी / సంచి)</span>
                </label>
                <input
                  type="number"
                  min={1}
                  max={10000}
                  value={bagCount}
                  onChange={(e) => setBagCount(Math.max(1, parseInt(e.target.value) || 0))}
                  className="w-full h-11 px-3 text-lg font-extrabold rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#1E5E3A]"
                />
                <p className="text-[10px] text-zinc-400">Total physical gunny bags ready</p>
              </div>

              {/* Weight per Bag */}
              <div className="space-y-1.5 p-3 rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-[#1E5E3A]" />
                  <span>Weight per Bag (Kg)</span>
                </label>
                <div className="flex gap-1.5">
                  {[20, 25, 50, 100].map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setBagWeightKg(w)}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-lg border transition-all ${
                        bagWeightKg === w
                          ? "bg-[#1E5E3A] text-white border-[#1E5E3A]"
                          : "bg-zinc-50 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700"
                      }`}
                    >
                      {w}kg
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min={5}
                  max={200}
                  value={bagWeightKg}
                  onChange={(e) => setBagWeightKg(Math.max(1, parseInt(e.target.value) || 50))}
                  className="w-full h-8 px-3 text-xs font-bold rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 focus:outline-none"
                  placeholder="Custom weight"
                />
              </div>

              {/* Auto Total Calculated Box */}
              <div className="space-y-1.5 p-3 rounded-2xl bg-gradient-to-br from-[#1E5E3A] to-[#14472b] text-white flex flex-col justify-between shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-emerald-200">Total Harvest Volume</span>
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-white/20 text-white">
                    Auto-Calc
                  </span>
                </div>
                <div className="my-1">
                  <div className="text-2xl font-black text-white">
                    {totalTonnes} <span className="text-sm font-semibold text-emerald-200">Tonnes</span>
                  </div>
                  <div className="text-xs text-emerald-100 font-medium mt-0.5">
                    = {totalQuantityKg.toLocaleString("en-IN")} Kg &bull; {totalQuintals} Quintals
                  </div>
                </div>
                <div className="text-[10px] text-emerald-200/80">
                  Calculated from {bagCount} bags &times; {bagWeightKg} kg
                </div>
              </div>
            </div>
          </div>

          {/* ================= STEP 3: UPLOAD BAG PHOTOS & LOCATION ================= */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#1E5E3A] text-white text-xs font-bold flex items-center justify-center">
                3
              </span>
              <label className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                Upload Bag Image (Camera Option) & Farm Location
              </label>
              <SpeakerButton
                text="Step 3: Upload photos of your packed bags using camera or file upload. Your farm location and GPS coordinates will be verified."
                lang={speechLang}
                size="sm"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {/* Bag Photo Box with Camera Action */}
              <div className="p-3.5 rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-[#1E5E3A]" />
                    <span>Harvest & Bag Photos</span>
                  </span>
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full">
                    GPS Tagged
                  </span>
                </div>

                <div className="relative h-40 rounded-xl overflow-hidden bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center group">
                  {bagImagePreview ? (
                    <>
                      <img
                        src={bagImagePreview}
                        alt="Bag upload preview"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={handleSimulateCameraCapture}
                          className="px-3 py-1.5 rounded-xl bg-white text-zinc-900 font-bold text-xs flex items-center gap-1.5 shadow-md"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          <span>Retake Camera</span>
                        </button>
                      </div>
                      <div className="absolute bottom-2 left-2 bg-black/70 backdrop-blur-xs text-white text-[10px] px-2 py-0.5 rounded-md flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-emerald-400" />
                        <span>GPS: {gpsCoords}</span>
                      </div>
                    </>
                  ) : (
                    <div className="text-center p-4">
                      <Camera className="w-8 h-8 text-zinc-400 mx-auto mb-1" />
                      <p className="text-xs text-zinc-500">No bag photo uploaded</p>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    onClick={handleSimulateCameraCapture}
                    variant="outline"
                    className="h-10 rounded-xl border-emerald-300 dark:border-emerald-700 text-[#1E5E3A] dark:text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                  >
                    <Camera className="w-4 h-4 text-emerald-600" />
                    <span>Capture Camera</span>
                  </Button>

                  <label className="h-10 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 text-zinc-700 dark:text-zinc-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer">
                    <Upload className="w-4 h-4 text-zinc-500" />
                    <span>Upload Gallery</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Location & GPS Box */}
              <div className="p-3.5 rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 space-y-3 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#1E5E3A]" />
                      <span>Farm / Storage Location</span>
                    </span>
                    <button
                      type="button"
                      onClick={handleDetectLocation}
                      disabled={isDetectingLocation}
                      className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline flex items-center gap-1"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>{isDetectingLocation ? "Detecting..." : "Detect Farm GPS"}</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    <input
                      type="text"
                      value={farmLocation}
                      onChange={(e) => setFarmLocation(e.target.value)}
                      placeholder="Village, Taluk, District, State"
                      className="w-full h-10 px-3 text-xs font-semibold rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#1E5E3A]"
                    />

                    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs">
                      <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <p className="font-bold text-emerald-900 dark:text-emerald-200">
                          {gpsCoords}
                        </p>
                        <p className="text-[10px] text-emerald-700 dark:text-emerald-400">
                          Buyers see exact transport distance & road route.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Closeup Grain / Quality Photo Upload */}
                <div className="pt-2 border-t border-zinc-100 dark:border-zinc-700/60">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 flex items-center gap-1">
                      <span>Crop Grain Quality Closeup</span>
                      {grainQualityImage && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                    </label>
                    <label className="text-[11px] font-bold text-[#1E5E3A] dark:text-emerald-400 cursor-pointer hover:underline">
                      + Add Closeup
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleGrainQualityUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ================= STEP 4: QUALITY, PRICE & BUYER QUEST ================= */}
          <div className="space-y-3 pt-1">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#1E5E3A] text-white text-xs font-bold flex items-center justify-center">
                4
              </span>
              <label className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                Quality Inspection & Expected Price Rate
              </label>
              <SpeakerButton
                text="Step 4: Select crop quality grade, moisture level and your expected price rate per quintal. Total revenue is calculated."
                lang={speechLang}
                size="sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Quality Grade */}
              <div className="space-y-1.5 p-3 rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  Crop / Rice Quality Grade
                </label>
                <Select
                  value={qualityGrade}
                  onValueChange={(val: any) => setQualityGrade(val)}
                >
                  <SelectTrigger className="h-10 text-xs font-bold rounded-xl bg-zinc-50 dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white dark:bg-zinc-900 rounded-xl">
                    <SelectItem value="Grade A - Export / Premium" className="text-xs font-semibold">
                      Grade A - Export / Premium
                    </SelectItem>
                    <SelectItem value="Grade A - Premium" className="text-xs font-semibold">
                      Grade A - Premium
                    </SelectItem>
                    <SelectItem value="Grade B - Standard" className="text-xs font-semibold">
                      Grade B - Standard
                    </SelectItem>
                    <SelectItem value="Fair Average Quality (FAQ)" className="text-xs font-semibold">
                      Fair Average Quality (FAQ)
                    </SelectItem>
                  </SelectContent>
                </Select>
                <div className="flex items-center justify-between text-[10px] text-zinc-500">
                  <span>Moisture: </span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      step={0.1}
                      min={8}
                      max={20}
                      value={moisturePercent}
                      onChange={(e) => setMoisturePercent(parseFloat(e.target.value) || 12)}
                      className="w-12 h-6 px-1 text-center font-bold rounded border border-zinc-200 bg-zinc-50 text-zinc-900"
                    />
                    <span>%</span>
                  </div>
                </div>
              </div>

              {/* Price Rate Expected */}
              <div className="space-y-1.5 p-3 rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
                    <DollarSign className="w-3.5 h-3.5 text-[#1E5E3A]" />
                    <span>Expected Price (₹ / Q)</span>
                  </label>
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold">
                    Bench: ₹{selectedProduct.suggestedMandiRate}
                  </span>
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-zinc-400">
                    ₹
                  </span>
                  <input
                    type="number"
                    min={500}
                    step={10}
                    value={expectedPricePerQuintal}
                    onChange={(e) =>
                      setExpectedPricePerQuintal(Math.max(100, parseInt(e.target.value) || 0))
                    }
                    className="w-full h-10 pl-7 pr-3 text-sm font-black rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-50 focus:outline-none focus:ring-2 focus:ring-[#1E5E3A]"
                  />
                </div>
                <p className="text-[10px] text-zinc-400">Rate per 100 kg (1 Quintal)</p>
              </div>

              {/* Total Estimated Farmer Revenue */}
              <div className="space-y-1 p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex flex-col justify-between">
                <span className="text-xs font-bold text-amber-900 dark:text-amber-300">
                  Total Expected Revenue
                </span>
                <div className="text-xl font-black text-amber-950 dark:text-amber-200">
                  ₹ {totalExpectedAmount.toLocaleString("en-IN")}
                </div>
                <p className="text-[10px] text-amber-800/80 dark:text-amber-400">
                  Direct bank transfer / UPI upon buyer confirmation.
                </p>
              </div>
            </div>

            {/* Additional Farmer Notes */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                Additional Quality Notes / Harvest Packaging
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Details about grain moisture, drying, bag stitching, or sample availability..."
                className="w-full p-2.5 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-[#1E5E3A]"
              />
            </div>
          </div>

          {/* ================= BUYER QUEST & SMS NOTICE ================= */}
          <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-start gap-3">
            <MessageSquare className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-xs text-emerald-900 dark:text-emerald-200 leading-relaxed">
              <span className="font-bold">Live Buyer Quest & Instant SMS System: </span>
              Once uploaded, your goods will appear directly on the Buyer Marketplace Quest board.
              Whenever any verified wholesale buyer places an order or submits a purchase offer,
              you will receive an <span className="font-bold underline">instant SMS alert</span> on your
              registered mobile (+91 {currentUser?.phone?.replace(/\D/g, "").slice(-10) || "9845012345"}).
            </div>
          </div>

          {/* ================= SUBMISSION BUTTONS ================= */}
          <div className="pt-2 flex items-center justify-end gap-3 border-t border-zinc-100 dark:border-zinc-800">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="rounded-xl px-5 h-11 text-xs font-bold"
            >
              Cancel
            </Button>

            <Button
              type="submit"
              className="rounded-xl px-6 h-11 bg-[#1E5E3A] hover:bg-[#164c2d] text-white font-extrabold text-sm shadow-md flex items-center gap-2"
            >
              <Upload className="w-4 h-4" />
              <span>Send & Publish to Buyer Quest</span>
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
