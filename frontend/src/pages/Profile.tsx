import { Navigate } from "react-router-dom";
import React, { useMemo, useState } from "react";
import { User, MapPin, Wheat, Edit3, Sprout, Building, BadgeCheck, Loader2, Smartphone, Mail } from "lucide-react";
import { Navbar } from "@/components/harvest-bridge/Navbar";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

/** Only the signed-in person's own data. Anything not filled in yet shows as empty — never sample values. */

const INPUT =
  "w-full h-11 px-3 text-sm font-semibold rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 disabled:opacity-90 placeholder:text-zinc-400 placeholder:font-normal";
const CARD = "p-5 sm:p-6 rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-sm space-y-4";

const Field: React.FC<{ label: string; children: React.ReactNode; className?: string }> = ({ label, children, className }) => (
  <div className={`space-y-1 ${className ?? ""}`}>
    <label className="text-xs font-bold text-zinc-600 dark:text-zinc-400">{label}</label>
    {children}
  </div>
);

const SectionTitle: React.FC<{ icon: React.ReactNode; title: string }> = ({ icon, title }) => (
  <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-50 flex items-center gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-3">
    {icon}
    <span>{title}</span>
  </h3>
);

const Stat: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div className="flex justify-between gap-3 py-2 border-b last:border-0 border-zinc-100 dark:border-zinc-800 text-sm">
    <span className="text-zinc-500">{label}</span>
    <span className="font-extrabold text-zinc-900 dark:text-zinc-100 text-right">{value}</span>
  </div>
);

const memberSince = (iso?: string) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
};

export const Profile: React.FC = () => {
  const { currentUser, role, listings, offers, saveProfile } = useAuth();
  const account = currentUser?.account;
  const details = account?.details ?? {};
  const phoneVerified = account?.provider === "phone";

  const initial = useMemo(
    () => ({
      name: currentUser?.name ?? "",
      phone: (currentUser?.phone ?? "").replace(/^\+91\s*/, ""),
      location: account?.location ?? "",
      farmName: details.farmName ?? "",
      village: details.village ?? "",
      state: details.state ?? "",
      landSizeAcres: details.landSizeAcres ? String(details.landSizeAcres) : "",
      soilType: details.soilType ?? "",
      irrigationSource: details.irrigationSource ?? "",
      primaryCrops: (details.primaryCrops ?? []).join(", "),
      companyName: details.companyName ?? "",
      gstin: details.gstin ?? "",
      mandiLicenseNumber: details.mandiLicenseNumber ?? "",
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [account]
  );
  const [form, setForm] = useState(initial);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  // real marketplace numbers for this account
  const myListings = listings.filter((l) => !!currentUser?.uid && l.farmerUid === currentUser.uid);
  const myOffers = offers.filter((o) => !!currentUser?.uid && o.buyerUid === currentUser.uid);
  const tonnesListed = myListings.reduce((sum, l) => sum + (Number(l.totalTonnes) || 0), 0);
  const requestsReceived = myListings.reduce((sum, l) => sum + (Number(l.buyerRequestsCount) || 0), 0);

  if (!currentUser || !account) return <Navigate to="/" replace />;

  const startEdit = () => {
    setForm(initial);
    setIsEditing(true);
  };

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error("Enter your name.");
    const digits = form.phone.replace(/\D/g, "").slice(-10);
    if (!phoneVerified && digits && digits.length !== 10) return toast.error("Enter a 10-digit mobile number.");
    setSaving(true);
    try {
      await saveProfile({
        name: form.name.trim(),
        phone: phoneVerified || !digits ? undefined : `+91 ${digits}`,
        location: form.location.trim(),
        details:
          role === "farmer"
            ? {
                farmName: form.farmName,
                village: form.village,
                state: form.state,
                landSizeAcres: Number(form.landSizeAcres) || 0,
                soilType: form.soilType,
                irrigationSource: form.irrigationSource,
                primaryCrops: form.primaryCrops.split(",").map((c) => c.trim()).filter(Boolean),
              }
            : { companyName: form.companyName, gstin: form.gstin.toUpperCase(), mandiLicenseNumber: form.mandiLicenseNumber, state: form.state },
      });
      setIsEditing(false);
      toast.success("Profile saved.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const shown = isEditing ? form : initial;
  const place = [shown.location, shown.state].filter(Boolean).join(", ");
  const ro = !isEditing;

  return (
    <div className="min-h-screen bg-[#F8FAF8] dark:bg-zinc-950 font-sans transition-colors has-bottom-nav">
      <Navbar />

      <main className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6">
        {/* ---------- header ---------- */}
        <div className={`${CARD} !space-y-0 flex flex-col sm:flex-row sm:items-center justify-between gap-5`}>
          <div className="flex items-center gap-4 min-w-0">
            {account.photoUrl ? (
              <img src={account.photoUrl} alt="" referrerPolicy="no-referrer" className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl object-cover border-4 border-white dark:border-zinc-800 shadow" />
            ) : (
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-gradient-to-tr from-[#1B5E38] to-emerald-600 text-3xl flex items-center justify-center shadow">
                {role === "farmer" ? "👨‍🌾" : "🛒"}
              </div>
            )}
            <div className="min-w-0 space-y-1">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-50 tracking-tight truncate">
                {role === "buyer" && initial.companyName ? initial.companyName : initial.name || "Your profile"}
              </h1>
              <p className="text-sm text-zinc-500 flex flex-wrap items-center gap-x-2">
                <span className="font-semibold text-[#1E5E3A] dark:text-emerald-400">{role === "farmer" ? "Farmer" : "Buyer"}</span>
                {place && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {place}
                  </span>
                )}
              </p>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 text-[11px] font-bold">
                <BadgeCheck className="w-3.5 h-3.5" />
                {phoneVerified ? "Mobile number verified" : "Google account verified"}
              </span>
            </div>
          </div>
          {!isEditing && (
            <Button type="button" variant="outline" onClick={startEdit} className="rounded-2xl h-11 px-5 font-bold gap-2 self-start sm:self-auto">
              <Edit3 className="w-4 h-4" /> Edit profile
            </Button>
          )}
        </div>

        <form onSubmit={onSave} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* ---------- contact ---------- */}
            <div className={CARD}>
              <SectionTitle icon={<User className="w-4 h-4 text-[#1E5E3A]" />} title="Contact details" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Name">
                  <input className={INPUT} disabled={ro} value={shown.name} onChange={set("name")} />
                </Field>
                {role === "buyer" && (
                  <Field label="Company / shop name">
                    <input className={INPUT} disabled={ro} value={shown.companyName} onChange={set("companyName")} placeholder="Not added yet" />
                  </Field>
                )}
                <Field label="Email">
                  <div className={`${INPUT} flex items-center gap-2 opacity-90`}>
                    <Mail className="w-4 h-4 text-zinc-400 shrink-0" />
                    <span className="truncate">{account.email || "—"}</span>
                  </div>
                </Field>
                <Field label={phoneVerified ? "Mobile number (verified)" : "Mobile number"}>
                  <div className="flex items-center gap-2">
                    <span className="h-11 px-3 flex items-center rounded-xl bg-zinc-100 dark:bg-zinc-800 text-sm font-bold">+91</span>
                    <input
                      className={INPUT}
                      inputMode="numeric"
                      disabled={ro || phoneVerified}
                      value={shown.phone}
                      onChange={set("phone")}
                      placeholder="Not added yet"
                    />
                    {phoneVerified && <Smartphone className="w-4 h-4 text-emerald-600 shrink-0" />}
                  </div>
                </Field>
                {role === "farmer" && (
                  <Field label="Farm name">
                    <input className={INPUT} disabled={ro} value={shown.farmName} onChange={set("farmName")} placeholder="Not added yet" />
                  </Field>
                )}
              </div>
            </div>

            {/* ---------- farm (farmers) / business (buyers) ---------- */}
            {role === "farmer" ? (
              <div className={CARD}>
                <SectionTitle icon={<Sprout className="w-4 h-4 text-[#1E5E3A]" />} title="Farm details" />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Field label="Land size (acres)">
                    <input className={INPUT} type="number" min={0} step={0.1} disabled={ro} value={shown.landSizeAcres} onChange={set("landSizeAcres")} placeholder="—" />
                  </Field>
                  <Field label="Soil type" className="sm:col-span-2">
                    <input className={INPUT} disabled={ro} value={shown.soilType} onChange={set("soilType")} placeholder="Not added yet" />
                  </Field>
                </div>
                <Field label="Water / irrigation">
                  <input className={INPUT} disabled={ro} value={shown.irrigationSource} onChange={set("irrigationSource")} placeholder="Not added yet" />
                </Field>
                <Field label="Main crops">
                  {isEditing ? (
                    <input className={INPUT} value={form.primaryCrops} onChange={set("primaryCrops")} placeholder="Rice, Cotton, Chilli (separate with commas)" />
                  ) : initial.primaryCrops ? (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {initial.primaryCrops.split(", ").map((crop) => (
                        <span key={crop} className="px-3 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-[#1E5E3A] dark:text-emerald-300 flex items-center gap-1.5">
                          <Wheat className="w-3.5 h-3.5" /> {crop}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-zinc-400">Not added yet</p>
                  )}
                </Field>
              </div>
            ) : (
              <div className={CARD}>
                <SectionTitle icon={<Building className="w-4 h-4 text-[#1E5E3A]" />} title="Business details (optional)" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="GSTIN">
                    <input className={`${INPUT} font-mono uppercase`} disabled={ro} value={shown.gstin} onChange={set("gstin")} placeholder="Not added yet" />
                  </Field>
                  <Field label="APMC / mandi licence number">
                    <input className={`${INPUT} font-mono`} disabled={ro} value={shown.mandiLicenseNumber} onChange={set("mandiLicenseNumber")} placeholder="Not added yet" />
                  </Field>
                </div>
              </div>
            )}

            {/* ---------- address ---------- */}
            <div className={CARD}>
              <SectionTitle icon={<MapPin className="w-4 h-4 text-[#1E5E3A]" />} title="Address" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {role === "farmer" && (
                  <Field label="Village / street" className="sm:col-span-2">
                    <input className={INPUT} disabled={ro} value={shown.village} onChange={set("village")} placeholder="Not added yet" />
                  </Field>
                )}
                <Field label={role === "farmer" ? "District" : "City / district"}>
                  <input className={INPUT} disabled={ro} value={shown.location} onChange={set("location")} placeholder="Not added yet" />
                </Field>
                <Field label="State">
                  <input className={INPUT} disabled={ro} value={shown.state} onChange={set("state")} placeholder="Not added yet" />
                </Field>
              </div>
            </div>

            {isEditing && (
              <div className="flex items-center justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => setIsEditing(false)} disabled={saving} className="rounded-2xl h-11 px-6 font-bold">
                  Cancel
                </Button>
                <Button type="submit" disabled={saving} className="rounded-2xl h-11 px-7 bg-[#1E5E3A] hover:bg-[#164c2d] text-white font-extrabold">
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save"}
                </Button>
              </div>
            )}
          </div>

          {/* ---------- real activity ---------- */}
          <div className="space-y-6">
            <div className={CARD}>
              <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-50">My HarvestBridge activity</h3>
              <div>
                {role === "farmer" ? (
                  <>
                    <Stat label="Listings posted" value={myListings.length} />
                    <Stat label="Harvest listed" value={`${Math.round(tonnesListed * 100) / 100} T`} />
                    <Stat label="Buyer requests received" value={requestsReceived} />
                  </>
                ) : (
                  <Stat label="Requests sent to farmers" value={myOffers.length} />
                )}
                <Stat label="Member since" value={memberSince(account.createdAt)} />
              </div>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
};
