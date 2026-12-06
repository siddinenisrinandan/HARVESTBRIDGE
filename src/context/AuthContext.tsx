import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  GoodsListing,
  MandiPriceRate,
  FarmerProfileData,
  BuyerProfileData,
  PlatformUser,
  AdminActivity,
} from "@/types/dashboard";
import { LanguageCode } from "@/types/auth";
import {
  INITIAL_GOODS_LISTINGS,
  MANDI_PRICE_RATES,
  INITIAL_PLATFORM_USERS,
} from "@/lib/mockData";
import { marketApi, setAdminPin, authApi, getSession, setSession, type Account, type ProfileUpdate } from "@/lib/marketApi";
import { firebaseAuth, firebaseReady, googleProvider } from "@/lib/firebase";
import {
  signInWithPopup,
  signOut as firebaseSignOut,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  type ConfirmationResult,
} from "firebase/auth";

export interface CurrentUser {
  /** Google account id (set after real sign-in) */
  uid?: string;
  photoUrl?: string;
  name: string;
  email: string;
  phone: string;
  role: "farmer" | "buyer";
  farmerDetails?: FarmerProfileData;
  buyerDetails?: BuyerProfileData;
  /** the real account as stored on the server (provider, details, join date) */
  account?: Account;
}

export interface BuyerOffer {
  id: string;
  listingId: string;
  cropName: string;
  farmerName: string;
  tonnes: number;
  pricePerQuintal: number;
  sentAt: string;
  /** awaiting_farmer → accepted / rejected (decided by the farmer who owns the listing) */
  status: "awaiting_farmer" | "accepted" | "rejected" | string;
  decidedAt?: string;
  buyerEmail?: string;
  buyerName?: string;
  buyerPhone?: string;
  buyerUid?: string;
}

/** Which website this is. Each site has one fixed role. */
export type SiteRole = "farmer" | "buyer" | "admin";
export const SITE: SiteRole = ((import.meta.env.VITE_SITE as string | undefined) || "farmer") as SiteRole;

type NewListing = Omit<GoodsListing, "id" | "createdAt" | "buyerRequestsCount" | "status">;

interface AuthContextType {
  site: SiteRole;
  currentUser: CurrentUser | null;
  role: "farmer" | "buyer";
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  logout: () => void;
  /** checking: verifying a saved session · signedOut · needsProfile: Google OK, choose farmer/buyer · signedIn */
  authStatus: "checking" | "signedOut" | "needsProfile" | "signedIn";
  /** account waiting for its first-time profile (farmer/buyer, phone…) */
  pendingAccount: Account | null;
  googleReady: boolean;
  signInWithGoogle: () => Promise<void>;
  /** step 1: send an OTP by SMS to a 10-digit Indian mobile number */
  sendPhoneCode: (tenDigits: string) => Promise<void>;
  /** step 2: check the 6-digit OTP and sign in */
  confirmPhoneCode: (code: string) => Promise<void>;
  finishProfile: (p: { role: "farmer" | "buyer"; name: string; phone: string; location: string }) => Promise<void>;
  /** true when the shared server is reachable and data has loaded at least once */
  online: boolean;
  /** 'loading' until the first load finishes; 'error' if the server could not be reached before any data arrived */
  dataStatus: "loading" | "ready" | "error";
  listings: GoodsListing[];
  addListing: (newListing: NewListing) => Promise<GoodsListing>;
  updateListing: (id: string, updated: Partial<GoodsListing>) => Promise<void>;
  deleteListing: (id: string) => Promise<void>;
  offers: BuyerOffer[];
  sendOffer: (offer: Omit<BuyerOffer, "id" | "sentAt" | "status" | "buyerEmail" | "buyerName">) => Promise<void>;
  /** farmer accepts or rejects a buyer's offer on their own listing */
  decideOffer: (offerId: string, decision: "accepted" | "rejected") => Promise<void>;
  mandiRates: MandiPriceRate[];
  /** save profile changes on the server (name, phone, location, farm / business details) */
  saveProfile: (update: ProfileUpdate) => Promise<void>;

  // ---- admin ----
  isAdmin: boolean;
  adminLogin: (pin: string) => Promise<boolean>;
  adminLogout: () => void;
  addMandiRate: (rate: Omit<MandiPriceRate, "id" | "trend" | "changePercent" | "updatedTime">) => Promise<void>;
  updateMandiRate: (id: string, updated: Partial<MandiPriceRate>) => Promise<void>;
  deleteMandiRate: (id: string) => Promise<void>;
  platformUsers: PlatformUser[];
  updatePlatformUser: (id: string, updated: Partial<PlatformUser>) => Promise<void>;
  deletePlatformUser: (id: string) => Promise<void>;
  adminActivity: AdminActivity[];
  resetDemoData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Only the signed-in person and language stay in this browser; shared data lives on the server.
const STORAGE_KEY_USER = "harvestbridge_user_v2";
const STORAGE_KEY_LANG = "harvestbridge_lang_v2";
const POLL_MS = 15_000;

function loadLocal<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    if (saved) return JSON.parse(saved) as T;
  } catch {
    // fallback
  }
  return fallback;
}

function saveLocal(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

const withTrend = (rate: MandiPriceRate): MandiPriceRate => {
  const change =
    rate.yesterdayPrice > 0 ? ((rate.todayPrice - rate.yesterdayPrice) / rate.yesterdayPrice) * 100 : 0;
  const changePercent = Math.round(change * 100) / 100;
  return {
    ...rate,
    changePercent,
    trend: changePercent > 0 ? "up" : changePercent < 0 ? "down" : "steady",
  };
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<LanguageCode>(() => loadLocal(STORAGE_KEY_LANG, "en" as LanguageCode));

  // Signed in only with a session from the backend (issued after Google sign-in).
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(() => {
    return getSession() ? loadLocal<CurrentUser | null>(STORAGE_KEY_USER, null) : null;
  });

  // On the farmer and buyer sites the role is fixed by the site itself.
  const role: "farmer" | "buyer" = currentUser?.role ?? "farmer";

  const [online, setOnline] = useState(false);
  const [dataStatus, setDataStatus] = useState<"loading" | "ready" | "error">("loading");
  const [listings, setListings] = useState<GoodsListing[]>([]);
  const [offers, setOffers] = useState<BuyerOffer[]>([]);
  const [mandiRates, setMandiRates] = useState<MandiPriceRate[]>([]);
  const [platformUsers, setPlatformUsers] = useState<PlatformUser[]>([]);
  const [adminActivity, setAdminActivity] = useState<AdminActivity[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);

  const isAdminRef = useRef(isAdmin);
  isAdminRef.current = isAdmin;
  const identity = { farmerName: currentUser?.farmerDetails?.name || currentUser?.name };
  const identityRef = useRef(identity);
  identityRef.current = identity;

  // ---- loading shared data from the server ----
  const refresh = useCallback(async () => {
    try {
      const [l, o, m] = await Promise.all([marketApi.listings(), marketApi.offers(), marketApi.mandiRates()]);
      setListings(l.listings as GoodsListing[]);
      setOffers(o.offers as BuyerOffer[]);
      setMandiRates(m.rates as MandiPriceRate[]);
      if (isAdminRef.current) {
        const [u, a] = await Promise.all([marketApi.users(), marketApi.activity()]);
        setPlatformUsers(u.users as PlatformUser[]);
        setAdminActivity(a.activity);
      }
      setOnline(true);
      setDataStatus("ready");
    } catch {
      setOnline(false);
      // keep showing data we already have; only report an error if nothing ever loaded
      setDataStatus((prev) => (prev === "ready" ? "ready" : "error"));
    }
  }, []);

  // First run: if the database is empty, send the sample data once.
  useEffect(() => {
    (async () => {
      try {
        const status = await marketApi.dataStatus();
        if (status.listings === 0 && status.mandiRates === 0 && status.users === 0) {
          await marketApi.seed({
            listings: INITIAL_GOODS_LISTINGS,
            mandiRates: MANDI_PRICE_RATES,
            users: INITIAL_PLATFORM_USERS,
          });
        }
      } catch {
        // server not reachable yet; the poll below will retry
      }
      refresh();
    })();
    const timer = window.setInterval(refresh, POLL_MS);
    return () => window.clearInterval(timer);
  }, [refresh]);

  // Admin data (users, activity) is loaded when the admin signs in too.
  useEffect(() => {
    if (isAdmin) refresh();
  }, [isAdmin, refresh]);

  // ---- language & session ----
  const setLanguage = (lang: LanguageCode) => {
    setLanguageState(lang);
    saveLocal(STORAGE_KEY_LANG, lang);
  };

  // ---------- real sign-in (Google via Firebase, checked by our backend) ----------
  const [authStatus, setAuthStatus] = useState<AuthContextType["authStatus"]>(() =>
    getSession() ? "checking" : "signedOut"
  );
  const [pendingAccount, setPendingAccount] = useState<Account | null>(null);

  const toCurrentUser = (a: Account): CurrentUser => {
    const name = a.name || a.email || "HarvestBridge user";
    const d = a.details ?? {};
    return {
      uid: a.uid,
      photoUrl: a.photoUrl ?? undefined,
      name,
      email: a.email || "",
      phone: a.phone || "",
      role: (a.role ?? "farmer") as "farmer" | "buyer",
      account: a,
      // only the person's own data: anything they haven't filled in stays empty (no sample values)
      farmerDetails: {
        name,
        email: a.email || "",
        phone: a.phone || "",
        role: "farmer",
        kisanId: "",
        farmName: d.farmName || "",
        village: d.village || "",
        taluk: "",
        district: a.location || "",
        state: d.state || "",
        pincode: "",
        landSizeAcres: d.landSizeAcres || 0,
        soilType: d.soilType || "",
        irrigationSource: d.irrigationSource || "",
        primaryCrops: d.primaryCrops || [],
        bankAccountNumber: "",
        ifscCode: "",
        upiId: "",
        aadhaarVerified: false,
        kisanCreditCard: false,
        totalSalesFormatted: "",
        totalHarvestSoldTonnes: 0,
        memberSince: a.createdAt || "",
      },
      buyerDetails: {
        name,
        companyName: d.companyName || "",
        email: a.email || "",
        phone: a.phone || "",
        role: "buyer",
        buyerType: "Wholesale Mandi Trader",
        gstin: d.gstin || "",
        mandiLicenseNumber: d.mandiLicenseNumber || "",
        operatingCities: [],
        totalProcuredTonnes: 0,
        totalOrdersCompleted: 0,
        activePurchaseContracts: 0,
        memberSince: a.createdAt || "",
      },
    };
  };

  const applyAccount = (a: Account) => {
    if (!a.role) {
      setPendingAccount(a);
      setAuthStatus("needsProfile");
      return;
    }
    const user = toCurrentUser(a);
    setCurrentUser(user);
    saveLocal(STORAGE_KEY_USER, user);
    setPendingAccount(null);
    setAuthStatus("signedIn");
  };

  const clearSignIn = () => {
    setSession(null);
    setCurrentUser(null);
    setPendingAccount(null);
    setAuthStatus("signedOut");
    try {
      localStorage.removeItem(STORAGE_KEY_USER);
    } catch {
      // ignore
    }
  };

  // Check a saved session once when the site opens.
  useEffect(() => {
    if (!getSession()) {
      try {
        localStorage.removeItem(STORAGE_KEY_USER); // old demo sign-ins are not valid any more
      } catch {
        // ignore
      }
      return;
    }
    authApi
      .me()
      .then(({ account }) => applyAccount(account))
      .catch(() => clearSignIn());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signInWithGoogle = async () => {
    if (!firebaseAuth) throw new Error("Google sign-in is not set up yet.");
    const cred = await signInWithPopup(firebaseAuth, googleProvider);
    const idToken = await cred.user.getIdToken();
    const { token, account } = await authApi.google(idToken);
    setSession(token);
    applyAccount(account);
  };

  // ---- phone OTP (Firebase sends the SMS; invisible reCAPTCHA blocks bots) ----
  const phoneConfirm = React.useRef<ConfirmationResult | null>(null);
  const recaptcha = React.useRef<RecaptchaVerifier | null>(null);

  const resetRecaptcha = () => {
    try {
      recaptcha.current?.clear();
    } catch {
      // already gone
    }
    recaptcha.current = null;
    document.getElementById("recaptcha-box")?.replaceChildren();
  };

  const sendPhoneCode = async (tenDigits: string) => {
    if (!firebaseAuth) throw new Error("Phone sign-in is not set up yet.");
    // A reCAPTCHA can only be drawn once per element, so every attempt gets a brand-new element.
    resetRecaptcha();
    const box = document.getElementById("recaptcha-box");
    if (!box) throw new Error("Please reload the page and try again.");
    const slot = document.createElement("div");
    box.appendChild(slot);
    recaptcha.current = new RecaptchaVerifier(firebaseAuth, slot, { size: "invisible" });
    try {
      phoneConfirm.current = await signInWithPhoneNumber(firebaseAuth, `+91${tenDigits}`, recaptcha.current);
    } catch (err) {
      resetRecaptcha();
      throw err;
    }
  };

  const confirmPhoneCode = async (code: string) => {
    if (!phoneConfirm.current) throw new Error("Please request a new code.");
    const cred = await phoneConfirm.current.confirm(code);
    const idToken = await cred.user.getIdToken();
    const { token, account } = await authApi.phone(idToken);
    phoneConfirm.current = null;
    resetRecaptcha(); // its box leaves the page after sign-in
    setSession(token);
    applyAccount(account);
  };

  const finishProfile: AuthContextType["finishProfile"] = async (p) => {
    const { account } = await authApi.profile(p);
    applyAccount(account);
  };

  const logout = () => {
    authApi.logout().catch(() => null);
    if (firebaseAuth) firebaseSignOut(firebaseAuth).catch(() => null);
    clearSignIn();
  };

  // ---- farmer & buyer actions (saved on the server) ----
  const addListing = async (data: NewListing): Promise<GoodsListing> => {
    const { listing } = await marketApi.createListing(
      { ...data, status: "active", buyerRequestsCount: 0 },
      identityRef.current
    );
    const created = listing as GoodsListing;
    setListings((prev) => [created, ...prev]);
    return created;
  };

  const withTotals = (l: GoodsListing, patch: Partial<GoodsListing>): Partial<GoodsListing> => {
    const next = { ...l, ...patch };
    if (patch.totalQuantityKg === undefined && patch.expectedPricePerQuintal === undefined) return patch;
    return {
      ...patch,
      totalTonnes: Math.round((next.totalQuantityKg / 1000) * 100) / 100,
      expectedTotalAmount: Math.round((next.totalQuantityKg / 100) * next.expectedPricePerQuintal),
    };
  };

  const updateListing = async (id: string, updated: Partial<GoodsListing>) => {
    const current = listings.find((l) => l.id === id);
    const patch = current ? withTotals(current, updated) : updated;
    setListings((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    try {
      await marketApi.patchListing(id, patch, identityRef.current);
    } finally {
      refresh();
    }
  };

  const deleteListing = async (id: string) => {
    setListings((prev) => prev.filter((l) => l.id !== id));
    try {
      await marketApi.deleteListing(id, identityRef.current);
    } finally {
      refresh();
    }
  };

  const sendOffer: AuthContextType["sendOffer"] = async (offer) => {
    const { offer: saved } = await marketApi.createOffer({
      ...offer,
      buyerEmail: currentUser?.email,
      buyerName: currentUser?.buyerDetails?.companyName || currentUser?.name,
    });
    setOffers((prev) => [saved as BuyerOffer, ...prev]);
  };

  const decideOffer: AuthContextType["decideOffer"] = async (offerId, decision) => {
    const { offer } = await marketApi.decideOffer(offerId, decision);
    setOffers((prev) => prev.map((o) => (o.id === offerId ? (offer as BuyerOffer) : o)));
    refresh(); // listing status may change to "in talks"
  };

  const saveProfile: AuthContextType["saveProfile"] = async (update) => {
    const { account } = await authApi.profile(update);
    applyAccount(account);
  };

  // ---- admin actions ----
  const adminLogin = async (pin: string): Promise<boolean> => {
    setAdminPin(pin);
    try {
      await marketApi.users(); // the server checks the PIN here
    } catch {
      setAdminPin(null);
      return false;
    }
    setIsAdmin(true);
    await marketApi.activity().catch(() => null);
    return true;
  };

  const adminLogout = () => {
    setAdminPin(null);
    setIsAdmin(false);
  };

  const addMandiRate: AuthContextType["addMandiRate"] = async (rate) => {
    const doc = withTrend({ ...rate, id: "", trend: "steady", changePercent: 0, updatedTime: "Just now" });
    const { rate: saved } = await marketApi.createRate({ ...doc, id: undefined });
    setMandiRates((prev) => [saved as MandiPriceRate, ...prev]);
    refresh();
  };

  const updateMandiRate = async (id: string, updated: Partial<MandiPriceRate>) => {
    const current = mandiRates.find((r) => r.id === id);
    const next = current ? withTrend({ ...current, ...updated, updatedTime: "Just now" }) : null;
    const { rate } = await marketApi.patchRate(id, next ?? { ...updated, updatedTime: "Just now" });
    setMandiRates((prev) => prev.map((r) => (r.id === id ? (rate as MandiPriceRate) : r)));
    refresh();
  };

  const deleteMandiRate = async (id: string) => {
    await marketApi.deleteRate(id);
    setMandiRates((prev) => prev.filter((r) => r.id !== id));
    refresh();
  };

  const updatePlatformUser = async (id: string, updated: Partial<PlatformUser>) => {
    const { user } = await marketApi.patchUser(id, updated);
    setPlatformUsers((prev) => prev.map((u) => (u.id === id ? (user as PlatformUser) : u)));
    refresh();
  };

  const deletePlatformUser = async (id: string) => {
    await marketApi.deleteUser(id);
    setPlatformUsers((prev) => prev.filter((u) => u.id !== id));
    refresh();
  };

  const resetDemoData = async () => {
    await marketApi.reset({
      listings: INITIAL_GOODS_LISTINGS,
      mandiRates: MANDI_PRICE_RATES,
      users: INITIAL_PLATFORM_USERS,
    });
    refresh();
  };

  return (
    <AuthContext.Provider
      value={{
        site: SITE,
        currentUser,
        role,
        language,
        setLanguage,
        logout,
        authStatus,
        pendingAccount,
        googleReady: firebaseReady,
        signInWithGoogle,
        sendPhoneCode,
        confirmPhoneCode,
        finishProfile,
        online,
        dataStatus,
        listings,
        addListing,
        updateListing,
        deleteListing,
        offers,
        decideOffer,
        sendOffer,
        mandiRates,
        saveProfile,
        isAdmin,
        adminLogin,
        adminLogout,
        addMandiRate,
        updateMandiRate,
        deleteMandiRate,
        platformUsers,
        updatePlatformUser,
        deletePlatformUser,
        adminActivity,
        resetDemoData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
