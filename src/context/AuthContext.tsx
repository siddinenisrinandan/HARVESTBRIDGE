import React, { createContext, useContext, useState, useEffect } from "react";
import {
  GoodsListing,
  MandiPriceRate,
  FarmerProfileData,
  BuyerProfileData,
} from "@/types/dashboard";
import { LanguageCode } from "@/types/auth";
import {
  INITIAL_GOODS_LISTINGS,
  MANDI_PRICE_RATES,
  DEFAULT_FARMER_PROFILE,
  DEFAULT_BUYER_PROFILE,
} from "@/lib/mockData";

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
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEY_USER = "harvestbridge_user_v2";
const STORAGE_KEY_LISTINGS = "harvestbridge_listings_v2";
const STORAGE_KEY_LANG = "harvestbridge_lang_v2";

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

  const [mandiRates] = useState<MandiPriceRate[]>(MANDI_PRICE_RATES);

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
