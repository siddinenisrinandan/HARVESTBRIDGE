import React, { createContext, useContext, useState, useEffect } from "react";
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
  DEFAULT_FARMER_PROFILE,
  DEFAULT_BUYER_PROFILE,
  INITIAL_PLATFORM_USERS,
} from "@/lib/mockData";

// Demo-only admin PIN. This is checked in the browser, so it is NOT real security —
// move admin auth to a server route (server/routes/api/) before going to production.
const ADMIN_PIN: string = import.meta.env.VITE_ADMIN_PIN || "admin123";

const loadJSON = <T,>(key: string, fallback: T): T => {
  try {
    const saved = localStorage.getItem(key);
    if (saved) return JSON.parse(saved) as T;
  } catch {
    // fallback
  }
  return fallback;
};

const saveJSON = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
};

const withTrend = (rate: MandiPriceRate): MandiPriceRate => {
  const change =
    rate.yesterdayPrice > 0
      ? ((rate.todayPrice - rate.yesterdayPrice) / rate.yesterdayPrice) * 100
      : 0;
  const changePercent = Math.round(change * 100) / 100;
  return {
    ...rate,
    changePercent,
    trend: changePercent > 0 ? "up" : changePercent < 0 ? "down" : "steady",
  };
};

export interface CurrentUser {
  name: string;
  email: string;
  phone: string;
  role: "farmer" | "buyer";
  farmerDetails?: FarmerProfileData;
  buyerDetails?: BuyerProfileData;
}

interface AuthContextType {
  currentUser: CurrentUser | null;
  role: "farmer" | "buyer";
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  switchRole: (newRole: "farmer" | "buyer") => void;
  login: (email: string, role?: "farmer" | "buyer", name?: string, phone?: string) => void;
  logout: () => void;
  listings: GoodsListing[];
  addListing: (newListing: Omit<GoodsListing, "id" | "createdAt" | "buyerRequestsCount" | "status">) => GoodsListing;
  mandiRates: MandiPriceRate[];
  updateFarmerProfile: (updated: Partial<FarmerProfileData>) => void;
  updateBuyerProfile: (updated: Partial<BuyerProfileData>) => void;

  // ---- Admin ----
  isAdmin: boolean;
  adminLogin: (pin: string) => boolean;
  adminLogout: () => void;
  updateListing: (id: string, updated: Partial<GoodsListing>) => void;
  deleteListing: (id: string) => void;
  addMandiRate: (rate: Omit<MandiPriceRate, "id" | "trend" | "changePercent" | "updatedTime">) => void;
  updateMandiRate: (id: string, updated: Partial<MandiPriceRate>) => void;
  deleteMandiRate: (id: string) => void;
  platformUsers: PlatformUser[];
  updatePlatformUser: (id: string, updated: Partial<PlatformUser>) => void;
  deletePlatformUser: (id: string) => void;
  adminActivity: AdminActivity[];
  resetDemoData: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEY_USER = "harvestbridge_user_v2";
const STORAGE_KEY_LISTINGS = "harvestbridge_listings_v2";
const STORAGE_KEY_LANG = "harvestbridge_lang_v2";
const STORAGE_KEY_MANDI = "harvestbridge_mandi_v1";
const STORAGE_KEY_USERS = "harvestbridge_platform_users_v1";
const STORAGE_KEY_ACTIVITY = "harvestbridge_admin_activity_v1";
const STORAGE_KEY_ADMIN = "harvestbridge_is_admin_v1";

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_LANG);
      if (saved) return saved as LanguageCode;
    } catch {
      // fallback
    }
    return "en";
  });

  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_USER);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      // fallback
    }
    // Default logged in user for seamless experience (Farmer Sreenandan)
    return {
      name: DEFAULT_FARMER_PROFILE.name,
      email: DEFAULT_FARMER_PROFILE.email,
      phone: DEFAULT_FARMER_PROFILE.phone,
      role: "farmer",
      farmerDetails: DEFAULT_FARMER_PROFILE,
      buyerDetails: DEFAULT_BUYER_PROFILE,
    };
  });

  const [role, setRole] = useState<"farmer" | "buyer">(
    currentUser?.role || "farmer"
  );

  const [listings, setListings] = useState<GoodsListing[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_LISTINGS);
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return INITIAL_GOODS_LISTINGS;
  });

  const [mandiRates, setMandiRates] = useState<MandiPriceRate[]>(() =>
    loadJSON(STORAGE_KEY_MANDI, MANDI_PRICE_RATES)
  );
  const [platformUsers, setPlatformUsers] = useState<PlatformUser[]>(() =>
    loadJSON(STORAGE_KEY_USERS, INITIAL_PLATFORM_USERS)
  );
  const [adminActivity, setAdminActivity] = useState<AdminActivity[]>(() =>
    loadJSON(STORAGE_KEY_ACTIVITY, [] as AdminActivity[])
  );
  const [isAdmin, setIsAdmin] = useState<boolean>(() =>
    loadJSON(STORAGE_KEY_ADMIN, false)
  );

  const logActivity = (action: string, detail: string) => {
    setAdminActivity((prev) => {
      const entry: AdminActivity = {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        action,
        detail,
        at: new Date().toISOString(),
      };
      const updated = [entry, ...prev].slice(0, 200);
      saveJSON(STORAGE_KEY_ACTIVITY, updated);
      return updated;
    });
  };

  const adminLogin = (pin: string) => {
    if (pin !== ADMIN_PIN) return false;
    setIsAdmin(true);
    saveJSON(STORAGE_KEY_ADMIN, true);
    logActivity("Admin sign-in", "Admin console unlocked");
    return true;
  };

  const adminLogout = () => {
    setIsAdmin(false);
    saveJSON(STORAGE_KEY_ADMIN, false);
  };

  const updateListing = (id: string, updated: Partial<GoodsListing>) => {
    setListings((prev) => {
      const next = prev.map((l) => {
        if (l.id !== id) return l;
        const merged = { ...l, ...updated };
        // keep derived totals consistent
        merged.totalTonnes = Math.round((merged.totalQuantityKg / 1000) * 100) / 100;
        merged.expectedTotalAmount = Math.round(
          (merged.totalQuantityKg / 100) * merged.expectedPricePerQuintal
        );
        return merged;
      });
      saveJSON(STORAGE_KEY_LISTINGS, next);
      return next;
    });
    const target = listings.find((l) => l.id === id);
    logActivity(
      "Listing updated",
      `${target?.cropName ?? id}${updated.status ? ` → ${updated.status}` : ""}`
    );
  };

  const deleteListing = (id: string) => {
    const target = listings.find((l) => l.id === id);
    setListings((prev) => {
      const next = prev.filter((l) => l.id !== id);
      saveJSON(STORAGE_KEY_LISTINGS, next);
      return next;
    });
    logActivity("Listing removed", `${target?.cropName ?? id} by ${target?.farmerName ?? "unknown"}`);
  };

  const addMandiRate: AuthContextType["addMandiRate"] = (rate) => {
    const newRate = withTrend({
      ...rate,
      id: `mandi-${Date.now()}`,
      trend: "steady",
      changePercent: 0,
      updatedTime: "Just now",
    });
    setMandiRates((prev) => {
      const next = [newRate, ...prev];
      saveJSON(STORAGE_KEY_MANDI, next);
      return next;
    });
    logActivity("Mandi rate added", `${rate.commodity} @ ${rate.marketName}`);
  };

  const updateMandiRate = (id: string, updated: Partial<MandiPriceRate>) => {
    setMandiRates((prev) => {
      const next = prev.map((r) =>
        r.id === id ? withTrend({ ...r, ...updated, updatedTime: "Just now" }) : r
      );
      saveJSON(STORAGE_KEY_MANDI, next);
      return next;
    });
    const target = mandiRates.find((r) => r.id === id);
    logActivity(
      "Mandi rate updated",
      `${target?.commodity ?? id}${updated.todayPrice !== undefined ? ` → ₹${updated.todayPrice}/qtl` : ""}`
    );
  };

  const deleteMandiRate = (id: string) => {
    const target = mandiRates.find((r) => r.id === id);
    setMandiRates((prev) => {
      const next = prev.filter((r) => r.id !== id);
      saveJSON(STORAGE_KEY_MANDI, next);
      return next;
    });
    logActivity("Mandi rate removed", `${target?.commodity ?? id} @ ${target?.marketName ?? ""}`);
  };

  const updatePlatformUser = (id: string, updated: Partial<PlatformUser>) => {
    const target = platformUsers.find((u) => u.id === id);
    setPlatformUsers((prev) => {
      const next = prev.map((u) => (u.id === id ? { ...u, ...updated } : u));
      saveJSON(STORAGE_KEY_USERS, next);
      return next;
    });
    const what =
      updated.status !== undefined
        ? updated.status === "suspended" ? "suspended" : "re-activated"
        : updated.verified !== undefined
          ? updated.verified ? "verified" : "unverified"
          : "edited";
    logActivity("User " + what, target?.name ?? id);
  };

  const deletePlatformUser = (id: string) => {
    const target = platformUsers.find((u) => u.id === id);
    setPlatformUsers((prev) => {
      const next = prev.filter((u) => u.id !== id);
      saveJSON(STORAGE_KEY_USERS, next);
      return next;
    });
    logActivity("User removed", target?.name ?? id);
  };

  const resetDemoData = () => {
    setListings(INITIAL_GOODS_LISTINGS);
    setMandiRates(MANDI_PRICE_RATES);
    setPlatformUsers(INITIAL_PLATFORM_USERS);
    saveJSON(STORAGE_KEY_LISTINGS, INITIAL_GOODS_LISTINGS);
    saveJSON(STORAGE_KEY_MANDI, MANDI_PRICE_RATES);
    saveJSON(STORAGE_KEY_USERS, INITIAL_PLATFORM_USERS);
    logActivity("Demo data reset", "Listings, mandi rates and users restored to defaults");
  };

  const setLanguage = (lang: LanguageCode) => {
    setLanguageState(lang);
    try {
      localStorage.setItem(STORAGE_KEY_LANG, lang);
    } catch {
      // ignore
    }
  };

  const switchRole = (newRole: "farmer" | "buyer") => {
    setRole(newRole);
    if (currentUser) {
      const updated = { ...currentUser, role: newRole };
      setCurrentUser(updated);
      try {
        localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(updated));
      } catch {
        // ignore
      }
    }
  };

  const login = (
    email: string,
    loginRole: "farmer" | "buyer" = "farmer",
    name?: string,
    phone?: string
  ) => {
    const isSpecificFarmer = email.toLowerCase() === "ssreenandan200@gmail.com";

    const user: CurrentUser = {
      name: isSpecificFarmer ? DEFAULT_FARMER_PROFILE.name : name || (loginRole === "farmer" ? "Sreenandan S" : "AgroBazaar Trader"),
      email: email,
      phone: isSpecificFarmer ? DEFAULT_FARMER_PROFILE.phone : phone || "+91 98450 12345",
      role: loginRole,
      farmerDetails: {
        ...DEFAULT_FARMER_PROFILE,
        name: isSpecificFarmer ? DEFAULT_FARMER_PROFILE.name : name || DEFAULT_FARMER_PROFILE.name,
        email: email,
      },
      buyerDetails: DEFAULT_BUYER_PROFILE,
    };

    setCurrentUser(user);
    setRole(loginRole);
    try {
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user));
    } catch {
      // ignore
    }
  };

  const logout = () => {
    setCurrentUser(null);
    try {
      localStorage.removeItem(STORAGE_KEY_USER);
    } catch {
      // ignore
    }
  };

  const addListing = (
    newListingData: Omit<GoodsListing, "id" | "createdAt" | "buyerRequestsCount" | "status">
  ): GoodsListing => {
    const newListing: GoodsListing = {
      ...newListingData,
      id: `list-${Date.now()}`,
      createdAt: "Just now",
      buyerRequestsCount: 0,
      status: "active",
    };

    setListings((prev) => {
      const updated = [newListing, ...prev];
      try {
        localStorage.setItem(STORAGE_KEY_LISTINGS, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });

    return newListing;
  };

  const updateFarmerProfile = (updated: Partial<FarmerProfileData>) => {
    if (!currentUser || !currentUser.farmerDetails) return;
    const newDetails = { ...currentUser.farmerDetails, ...updated };
    const newUser: CurrentUser = {
      ...currentUser,
      farmerDetails: newDetails,
      name: newDetails.name,
      email: newDetails.email,
      phone: newDetails.phone,
    };
    setCurrentUser(newUser);
    try {
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(newUser));
    } catch {
      // ignore
    }
  };

  const updateBuyerProfile = (updated: Partial<BuyerProfileData>) => {
    if (!currentUser || !currentUser.buyerDetails) return;
    const newDetails = { ...currentUser.buyerDetails, ...updated };
    const newUser: CurrentUser = {
      ...currentUser,
      buyerDetails: newDetails,
      name: newDetails.name,
      email: newDetails.email,
      phone: newDetails.phone,
    };
    setCurrentUser(newUser);
    try {
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(newUser));
    } catch {
      // ignore
    }
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        role,
        language,
        setLanguage,
        switchRole,
        login,
        logout,
        listings,
        addListing,
        mandiRates,
        updateFarmerProfile,
        updateBuyerProfile,
        isAdmin,
        adminLogin,
        adminLogout,
        updateListing,
        deleteListing,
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
