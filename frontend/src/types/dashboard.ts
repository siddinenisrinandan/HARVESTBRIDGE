export type CropCategory =
  | 'rice'
  | 'wheat'
  | 'fruits'
  | 'seafood'
  | 'vegetables'
  | 'pulses'
  | 'spices'
  | 'cereals';

export interface CropProductOption {
  id: string;
  name: string;
  category: CropCategory;
  variety: string;
  image: string;
  suggestedMandiRate: number; // in ₹ per Quintal (100 kg)
  unit: 'Quintal' | 'Kg' | 'Tonne';
  standardBagWeight: number; // in kg
}

export interface GoodsListing {
  id: string;
  /** Google account id of the farmer who listed it (set by the server) */
  farmerUid?: string;
  farmerName: string;
  farmerPhone: string;
  farmerLocation: string;
  farmerDistrict: string;
  category: CropCategory;
  cropName: string;
  variety: string;
  totalQuantityKg: number;
  totalTonnes: number;
  bagCount: number;
  bagWeightKg: number;
  bagImage: string;
  cropImage?: string;
  qualityGrade: 'Grade A - Export / Premium' | 'Grade A - Premium' | 'Grade B - Standard' | 'Fair Average Quality (FAQ)';
  moisturePercent: number;
  expectedPricePerQuintal: number;
  expectedTotalAmount: number;
  gpsCoordinates?: string;
  status: 'active' | 'in_negotiation' | 'sold';
  buyerRequestsCount: number;
  createdAt: string;
  smsAlertEnabled: boolean;
  notes?: string;
}

export interface MandiPriceRate {
  id: string;
  commodity: string;
  category: CropCategory;
  variety: string;
  marketName: string;
  state: string;
  todayPrice: number; // ₹ / Quintal
  yesterdayPrice: number;
  minPrice: number;
  maxPrice: number;
  trend: 'up' | 'down' | 'steady';
  changePercent: number;
  updatedTime: string;
}

export interface FarmerProfileData {
  name: string;
  email: string;
  phone: string;
  role: 'farmer';
  kisanId: string;
  farmName: string;
  village: string;
  taluk: string;
  district: string;
  state: string;
  pincode: string;
  landSizeAcres: number;
  soilType: string;
  irrigationSource: string;
  primaryCrops: string[];
  bankAccountNumber: string;
  ifscCode: string;
  upiId: string;
  aadhaarVerified: boolean;
  kisanCreditCard: boolean;
  totalSalesFormatted: string;
  totalHarvestSoldTonnes: number;
  memberSince: string;
}

export interface BuyerProfileData {
  name: string;
  companyName: string;
  email: string;
  phone: string;
  role: 'buyer';
  buyerType: 'Wholesale Mandi Trader' | 'Food Processing Mill' | 'Exporters' | 'Retail Chain';
  gstin: string;
  mandiLicenseNumber: string;
  operatingCities: string[];
  totalProcuredTonnes: number;
  totalOrdersCompleted: number;
  activePurchaseContracts: number;
  memberSince: string;
}

export type PlatformUserStatus = 'active' | 'suspended';

export interface PlatformUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'farmer' | 'buyer';
  location: string;
  status: PlatformUserStatus;
  verified: boolean;
  joinedAt: string;
}

export interface AdminActivity {
  id: string;
  action: string;
  detail: string;
  at: string; // ISO timestamp
}
