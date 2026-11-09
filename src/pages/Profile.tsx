import React, { useState } from "react";
import {
  User,
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  Wheat,
  Landmark,
  CreditCard,
  Edit3,
  Save,
  Sprout,
  Scale,
  Calendar,
  Building,
  FileText,
  BadgeCheck,
  Check,
  ArrowRight,
} from "lucide-react";
import { Navbar } from "@/components/harvest-bridge/Navbar";
import { SpeakerButton } from "@/components/harvest-bridge/SpeakerButton";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Profile: React.FC = () => {
  const { currentUser, role, language, updateFarmerProfile, updateBuyerProfile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);

  // Form states initialized with current farmer/buyer details
  const farmer = currentUser?.farmerDetails;
  const buyer = currentUser?.buyerDetails;

  const [farmerForm, setFarmerForm] = useState({
    name: farmer?.name || "Sreenandan S",
    email: farmer?.email || "ssreenandan200@gmail.com",
    phone: farmer?.phone || "+91 98450 12345",
    farmName: farmer?.farmName || "Green Valley Agro Farm",
    village: farmer?.village || "Gowripura Village, Maddur Taluk",
    district: farmer?.district || "Mandya",
    state: farmer?.state || "Karnataka",
    pincode: farmer?.pincode || "571428",
    landSizeAcres: farmer?.landSizeAcres || 8.5,
    soilType: farmer?.soilType || "Red Sandy Loam with Organic Compost",
    irrigationSource: farmer?.irrigationSource || "Cauvery Canal Feed & Solar Drip Irrigation",
    upiId: farmer?.upiId || "sreenandan@okaxis",
  });

  const [buyerForm, setBuyerForm] = useState({
    name: buyer?.name || "AgroBazaar Commodities",
    companyName: buyer?.companyName || "AgroBazaar Wholesale Network",
    email: buyer?.email || "buyer.procure@agrobazaar.in",
    phone: buyer?.phone || "+91 99001 99220",
    gstin: buyer?.gstin || "29AABCU9603R1ZM",
    mandiLicenseNumber: buyer?.mandiLicenseNumber || "APMC-BLR-TRD-44810",
  });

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

  const handleSaveFarmer = (e: React.FormEvent) => {
    e.preventDefault();
    updateFarmerProfile(farmerForm);
    setIsEditing(false);
    toast.success("Farmer profile updated successfully!");
  };

  const handleSaveBuyer = (e: React.FormEvent) => {
    e.preventDefault();
    updateBuyerProfile(buyerForm);
    setIsEditing(false);
    toast.success("Buyer profile updated successfully!");
  };

  return (
    <div className="min-h-screen bg-[#F8FAF8] dark:bg-zinc-950 font-sans selection:bg-emerald-600 selection:text-white transition-colors">
      <Navbar />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
        {/* ================= PROFILE TOP HEADER CARD ================= */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-tr from-[#1B5E38] to-emerald-600 text-white flex items-center justify-center font-black text-3xl shadow-md border-4 border-white dark:border-zinc-800">
                  {role === "farmer" ? "👨‍🌾" : "🏢"}
                </div>
                <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-xs">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight">
                    {role === "farmer" ? farmerForm.name : buyerForm.companyName}
                  </h1>
                  <SpeakerButton
                    text={
                      role === "farmer"
                        ? `Farmer Profile of ${farmerForm.name}. Registered Kisan ID KA-MND-2024-8921. Farm located at Mandya, Karnataka with 8.5 acres land size.`
                        : `Buyer Profile of ${buyerForm.companyName}. Verified Mandi Wholesale Procurement License.`
                    }
                    lang={speechLang}
                    size="sm"
                  />
                </div>

                <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 flex items-center gap-2">
                  <span className="font-semibold text-[#1E5E3A] dark:text-emerald-400 capitalize">
                    {role === "farmer" ? "Verified Progressive Farmer" : "Registered Mandi Wholesale Trader"}
                  </span>
                  <span>&bull;</span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-zinc-400" />
                    {role === "farmer" ? `${farmerForm.district}, ${farmerForm.state}` : "Karnataka APMC Hub"}
                  </span>
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1.5 text-[11px]">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 font-bold">
                    <BadgeCheck className="w-3.5 h-3.5" />
                    Aadhaar & Gov Verified
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950/70 text-blue-800 dark:text-blue-300 font-bold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {role === "farmer" ? "Kisan ID: KA-MND-2024-8921" : "GSTIN: 29AABCU9603R1ZM"}
                  </span>
                </div>
              </div>
            </div>

            {/* Edit / Save Toggle */}
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant={isEditing ? "default" : "outline"}
                onClick={() => setIsEditing(!isEditing)}
                className={`rounded-2xl h-11 px-5 text-xs font-bold flex items-center gap-2 ${
                  isEditing ? "bg-[#1E5E3A] hover:bg-[#164c2d] text-white" : ""
                }`}
              >
                {isEditing ? (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Editing Mode</span>
                  </>
                ) : (
                  <>
                    <Edit3 className="w-4 h-4" />
                    <span>Edit Profile</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* ================= FARMER DETAILS VIEW ================= */}
        {role === "farmer" ? (
          <form onSubmit={handleSaveFarmer} className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column: Personal & Farm Information */}
              <div className="lg:col-span-2 space-y-6">
                {/* 1. Basic Farmer Info */}
                <div className="p-6 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
                    <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                      <User className="w-4 h-4 text-[#1E5E3A]" />
                      <span>Farmer Personal & Contact Details</span>
                    </h3>
                    <span className="text-xs text-zinc-400">Primary Contact</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-zinc-600 dark:text-zinc-400">
                        Full Name (రైతు పేరు / किसान का नाम)
                      </label>
                      <input
                        type="text"
                        disabled={!isEditing}
                        value={farmerForm.name}
                        onChange={(e) => setFarmerForm({ ...farmerForm, name: e.target.value })}
                        className="w-full h-10 px-3 text-xs font-bold rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 disabled:opacity-85 text-zinc-900 dark:text-zinc-100"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-zinc-600 dark:text-zinc-400">
                        Email Address (ईमेल)
                      </label>
                      <input
                        type="email"
                        disabled={!isEditing}
                        value={farmerForm.email}
                        onChange={(e) => setFarmerForm({ ...farmerForm, email: e.target.value })}
                        className="w-full h-10 px-3 text-xs font-bold rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 disabled:opacity-85 text-zinc-900 dark:text-zinc-100"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-zinc-600 dark:text-zinc-400">
                        Mobile Number (Compulsory for SMS)
                      </label>
                      <input
                        type="text"
                        disabled={!isEditing}
                        value={farmerForm.phone}
                        onChange={(e) => setFarmerForm({ ...farmerForm, phone: e.target.value })}
                        className="w-full h-10 px-3 text-xs font-bold rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 disabled:opacity-85 text-zinc-900 dark:text-zinc-100 font-mono"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-zinc-600 dark:text-zinc-400">
                        Farm / Estate Name
                      </label>
                      <input
                        type="text"
                        disabled={!isEditing}
                        value={farmerForm.farmName}
                        onChange={(e) => setFarmerForm({ ...farmerForm, farmName: e.target.value })}
                        className="w-full h-10 px-3 text-xs font-bold rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 disabled:opacity-85 text-zinc-900 dark:text-zinc-100"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Land & Agriculture Specifications */}
                <div className="p-6 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
                    <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                      <Sprout className="w-4 h-4 text-[#1E5E3A]" />
                      <span>Land Holding & Farm Geography</span>
                    </h3>
                    <span className="text-xs text-emerald-700 font-bold bg-emerald-50 dark:bg-emerald-950 px-2.5 py-0.5 rounded-full">
                      Revenue Record Verified
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-zinc-600 dark:text-zinc-400">
                        Land Size (Acres)
                      </label>
                      <input
                        type="number"
                        step={0.1}
                        disabled={!isEditing}
                        value={farmerForm.landSizeAcres}
                        onChange={(e) =>
                          setFarmerForm({ ...farmerForm, landSizeAcres: parseFloat(e.target.value) || 0 })
                        }
                        className="w-full h-10 px-3 text-xs font-black rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 disabled:opacity-85 text-zinc-900 dark:text-zinc-100"
                      />
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                      <label className="text-xs font-bold text-zinc-600 dark:text-zinc-400">
                        Soil Composition
                      </label>
                      <input
                        type="text"
                        disabled={!isEditing}
                        value={farmerForm.soilType}
                        onChange={(e) => setFarmerForm({ ...farmerForm, soilType: e.target.value })}
                        className="w-full h-10 px-3 text-xs font-semibold rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 disabled:opacity-85 text-zinc-900 dark:text-zinc-100"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-zinc-600 dark:text-zinc-400">
                      Irrigation & Water Source
                    </label>
                    <input
                      type="text"
                      disabled={!isEditing}
                      value={farmerForm.irrigationSource}
                      onChange={(e) => setFarmerForm({ ...farmerForm, irrigationSource: e.target.value })}
                      className="w-full h-10 px-3 text-xs font-semibold rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 disabled:opacity-85 text-zinc-900 dark:text-zinc-100"
                    />
                  </div>

                  {/* Primary Cultivated Crops */}
                  <div className="space-y-1.5 pt-2">
                    <label className="text-xs font-bold text-zinc-600 dark:text-zinc-400">
                      Primary Crops Grown on Farm
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {(farmer?.primaryCrops || [
                        "Basmati / Sona Masoori Rice",
                        "Sharbati Wheat",
                        "Alphonso Mango",
                        "Freshwater Aquaculture Prawns",
                      ]).map((crop) => (
                        <span
                          key={crop}
                          className="px-3 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-[#1E5E3A] dark:text-emerald-300 flex items-center gap-1.5"
                        >
                          <Wheat className="w-3.5 h-3.5" />
                          <span>{crop}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 3. Village Location Address */}
                <div className="p-6 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
                    <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-[#1E5E3A]" />
                      <span>Farm Address & Village Jurisdiction</span>
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1 sm:col-span-2">
                      <label className="text-xs font-bold text-zinc-600 dark:text-zinc-400">
                        Village / Street Address
                      </label>
                      <input
                        type="text"
                        disabled={!isEditing}
                        value={farmerForm.village}
                        onChange={(e) => setFarmerForm({ ...farmerForm, village: e.target.value })}
                        className="w-full h-10 px-3 text-xs font-semibold rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 disabled:opacity-85 text-zinc-900 dark:text-zinc-100"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-zinc-600 dark:text-zinc-400">
                        District (मंडी जिला)
                      </label>
                      <input
                        type="text"
                        disabled={!isEditing}
                        value={farmerForm.district}
                        onChange={(e) => setFarmerForm({ ...farmerForm, district: e.target.value })}
                        className="w-full h-10 px-3 text-xs font-semibold rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 disabled:opacity-85 text-zinc-900 dark:text-zinc-100"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-zinc-600 dark:text-zinc-400">
                        State (राज्य)
                      </label>
                      <input
                        type="text"
                        disabled={!isEditing}
                        value={farmerForm.state}
                        onChange={(e) => setFarmerForm({ ...farmerForm, state: e.target.value })}
                        className="w-full h-10 px-3 text-xs font-semibold rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 disabled:opacity-85 text-zinc-900 dark:text-zinc-100"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Banking, Government Badges & Metrics */}
              <div className="space-y-6">
                {/* Bank / Direct Payout Card */}
                <div className="p-6 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
                    <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                      <Landmark className="w-4 h-4 text-emerald-600" />
                      <span>Direct Farmer Payouts</span>
                    </h3>
                    <span className="text-[10px] text-emerald-700 bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded-full font-bold">
                      DBT Active
                    </span>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div className="p-3 rounded-2xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/70 dark:border-zinc-700 space-y-1">
                      <span className="text-[10px] text-zinc-400 block">Bank Account:</span>
                      <p className="font-extrabold text-zinc-900 dark:text-zinc-100 font-mono">
                        {farmer?.bankAccountNumber || "XXXX-XXXX-4819 (State Bank of India)"}
                      </p>
                      <span className="text-[10px] text-zinc-500 block">IFSC: SBIN0040182</span>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-zinc-600 dark:text-zinc-400">
                        Farmer UPI ID (तत्काल भुगतान)
                      </label>
                      <input
                        type="text"
                        disabled={!isEditing}
                        value={farmerForm.upiId}
                        onChange={(e) => setFarmerForm({ ...farmerForm, upiId: e.target.value })}
                        className="w-full h-10 px-3 text-xs font-bold rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 disabled:opacity-85 text-emerald-700 dark:text-emerald-400 font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* Government & Kisan Badges */}
                <div className="p-6 rounded-3xl bg-gradient-to-br from-emerald-900 to-[#14472b] text-white shadow-md space-y-4">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-amber-300" />
                    <h3 className="text-sm font-extrabold">Government Certifications</h3>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-center justify-between p-2.5 rounded-xl bg-white/10 backdrop-blur-xs">
                      <span>Kisan Credit Card (KCC)</span>
                      <span className="text-emerald-300 font-bold flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Approved
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-2.5 rounded-xl bg-white/10 backdrop-blur-xs">
                      <span>PM-KISAN Scheme</span>
                      <span className="text-emerald-300 font-bold flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Enrolled
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-2.5 rounded-xl bg-white/10 backdrop-blur-xs">
                      <span>Soil Health Card</span>
                      <span className="text-emerald-300 font-bold flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> 2024 Grade A
                      </span>
                    </div>
                  </div>
                </div>

                {/* Lifetime Delivery Summary */}
                <div className="p-6 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-sm space-y-3">
                  <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-50">
                    Lifetime Marketplace Record
                  </h3>

                  <div className="grid grid-cols-2 gap-3 text-center">
                    <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                      <span className="text-[10px] text-emerald-800 dark:text-emerald-400 font-bold uppercase block">
                        Harvest Delivered
                      </span>
                      <span className="text-lg font-black text-emerald-950 dark:text-emerald-100">
                        {farmer?.totalHarvestSoldTonnes || 48.5} T
                      </span>
                    </div>

                    <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                      <span className="text-[10px] text-amber-800 dark:text-amber-400 font-bold uppercase block">
                        Revenue Earned
                      </span>
                      <span className="text-lg font-black text-amber-950 dark:text-amber-100">
                        {farmer?.totalSalesFormatted || "₹5,85,000"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Save Button for editing */}
            {isEditing && (
              <div className="pt-4 flex items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditing(false)}
                  className="rounded-2xl h-11 px-6 text-xs font-bold"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="rounded-2xl h-11 px-7 bg-[#1E5E3A] hover:bg-[#164c2d] text-white font-extrabold text-xs shadow-md"
                >
                  Save Profile Changes
                </Button>
              </div>
            )}
          </form>
        ) : (
          /* ================= BUYER DETAILS VIEW ================= */
          <form onSubmit={handleSaveBuyer} className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                <div className="p-6 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-sm space-y-4">
                  <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
                    <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                      <Building className="w-4 h-4 text-[#1E5E3A]" />
                      <span>Wholesale Buyer / Business Profile</span>
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-zinc-600 dark:text-zinc-400">
                        Company Name
                      </label>
                      <input
                        type="text"
                        disabled={!isEditing}
                        value={buyerForm.companyName}
                        onChange={(e) => setBuyerForm({ ...buyerForm, companyName: e.target.value })}
                        className="w-full h-10 px-3 text-xs font-bold rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 disabled:opacity-85"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-zinc-600 dark:text-zinc-400">
                        Official Procurement Email
                      </label>
                      <input
                        type="email"
                        disabled={!isEditing}
                        value={buyerForm.email}
                        onChange={(e) => setBuyerForm({ ...buyerForm, email: e.target.value })}
                        className="w-full h-10 px-3 text-xs font-bold rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 disabled:opacity-85"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-zinc-600 dark:text-zinc-400">
                        GSTIN Number
                      </label>
                      <input
                        type="text"
                        disabled={!isEditing}
                        value={buyerForm.gstin}
                        onChange={(e) => setBuyerForm({ ...buyerForm, gstin: e.target.value })}
                        className="w-full h-10 px-3 text-xs font-bold rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 disabled:opacity-85 font-mono"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-zinc-600 dark:text-zinc-400">
                        APMC Mandi License Number
                      </label>
                      <input
                        type="text"
                        disabled={!isEditing}
                        value={buyerForm.mandiLicenseNumber}
                        onChange={(e) => setBuyerForm({ ...buyerForm, mandiLicenseNumber: e.target.value })}
                        className="w-full h-10 px-3 text-xs font-bold rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 disabled:opacity-85 font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <div className="p-6 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-sm space-y-4">
                  <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-50">
                    Buyer Procurement Stats
                  </h3>
                  <div className="space-y-3 text-xs">
                    <div className="flex justify-between py-1.5 border-b border-zinc-100 dark:border-zinc-800">
                      <span className="text-zinc-500">Total Procured:</span>
                      <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
                        {buyer?.totalProcuredTonnes || 280.4} Tonnes
                      </span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-zinc-100 dark:border-zinc-800">
                      <span className="text-zinc-500">Completed Contracts:</span>
                      <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
                        {buyer?.totalOrdersCompleted || 38} Orders
                      </span>
                    </div>
                    <div className="flex justify-between py-1.5">
                      <span className="text-zinc-500">Active Mandi Bids:</span>
                      <span className="font-extrabold text-emerald-600">
                        {buyer?.activePurchaseContracts || 6} Live Quests
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </form>
        )}
      </main>
    </div>
  );
};
