export type FuelKey = "diesel" | "petrol" | "lpg";

export type PurchaseCategoryKey =
  | "steel"
  | "aluminium"
  | "plastics"
  | "paper_packaging"
  | "chemicals_paint"
  | "logistics";

export type DataQualityTag = "Actual" | "Estimated";

export interface EmissionFactorMeta {
  value: number;
  unit: string;
  label: string;
  scope: 1 | 2 | 3;
  source: string;
  dataQuality: DataQualityTag;
}

/**
 * Single editable emission factors object for CarbonLite.
 * Scope 1: kgCO2e per litre
 * Scope 2: kgCO2e per kWh (India grid average)
 * Scope 3: kgCO2e per ₹ spent (spend-based EEIO estimate)
 */
export const DEFAULT_EMISSION_FACTORS = {
  scope1: {
    diesel: {
      value: 2.68,
      unit: "kgCO2e / L",
      label: "Diesel (Generator & Stationary)",
      scope: 1,
      source: "IPCC 2006 / MoEFCC India default factor",
      dataQuality: "Actual",
    },
    petrol: {
      value: 2.31,
      unit: "kgCO2e / L",
      label: "Petrol (Utility Vehicles)",
      scope: 1,
      source: "IPCC 2006 / India fuel combustion average",
      dataQuality: "Actual",
    },
    lpg: {
      value: 1.51,
      unit: "kgCO2e / L",
      label: "LPG (Heating & Brazing)",
      scope: 1,
      source: "IPCC 2006 / India LPG volumetric average",
      dataQuality: "Actual",
    },
  },
  scope2: {
    electricity: {
      value: 0.82,
      unit: "kgCO2e / kWh",
      label: "Grid Electricity (India Average)",
      scope: 2,
      source: "CEA CO2 Baseline Database — India Grid Avg",
      dataQuality: "Actual",
    },
  },
  scope3: {
    steel: {
      value: 0.033,
      unit: "kgCO2e / ₹",
      label: "Steel",
      scope: 3,
      source: "India spend-based EEIO average (ferrous metals)",
      dataQuality: "Estimated",
    },
    aluminium: {
      value: 0.036,
      unit: "kgCO2e / ₹",
      label: "Aluminium",
      scope: 3,
      source: "India spend-based EEIO average (non-ferrous metals)",
      dataQuality: "Estimated",
    },
    plastics: {
      value: 0.021,
      unit: "kgCO2e / ₹",
      label: "Plastics",
      scope: 3,
      source: "India spend-based EEIO average (polymers & resins)",
      dataQuality: "Estimated",
    },
    paper_packaging: {
      value: 0.024,
      unit: "kgCO2e / ₹",
      label: "Paper & Packaging",
      scope: 3,
      source: "India spend-based EEIO average (corrugated & cartons)",
      dataQuality: "Estimated",
    },
    chemicals_paint: {
      value: 0.020,
      unit: "kgCO2e / ₹",
      label: "Chemicals & Paint",
      scope: 3,
      source: "India spend-based EEIO average (coatings & solvents)",
      dataQuality: "Estimated",
    },
    logistics: {
      value: 0.015,
      unit: "kgCO2e / ₹",
      label: "Logistics",
      scope: 3,
      source: "India spend-based EEIO average (road freight & courier)",
      dataQuality: "Estimated",
    },
  },
} as const satisfies {
  scope1: Record<FuelKey, EmissionFactorMeta>;
  scope2: { electricity: EmissionFactorMeta };
  scope3: Record<PurchaseCategoryKey, EmissionFactorMeta>;
};

export interface EmissionFactorsState {
  scope1: Record<FuelKey, EmissionFactorMeta>;
  scope2: { electricity: EmissionFactorMeta };
  scope3: Record<PurchaseCategoryKey, EmissionFactorMeta>;
}

export function cloneDefaultFactors(): EmissionFactorsState {
  return {
    scope1: {
      diesel: { ...DEFAULT_EMISSION_FACTORS.scope1.diesel },
      petrol: { ...DEFAULT_EMISSION_FACTORS.scope1.petrol },
      lpg: { ...DEFAULT_EMISSION_FACTORS.scope1.lpg },
    },
    scope2: {
      electricity: { ...DEFAULT_EMISSION_FACTORS.scope2.electricity },
    },
    scope3: {
      steel: { ...DEFAULT_EMISSION_FACTORS.scope3.steel },
      aluminium: { ...DEFAULT_EMISSION_FACTORS.scope3.aluminium },
      plastics: { ...DEFAULT_EMISSION_FACTORS.scope3.plastics },
      paper_packaging: { ...DEFAULT_EMISSION_FACTORS.scope3.paper_packaging },
      chemicals_paint: { ...DEFAULT_EMISSION_FACTORS.scope3.chemicals_paint },
      logistics: { ...DEFAULT_EMISSION_FACTORS.scope3.logistics },
    },
  };
}

/** Indian Financial Year months (April to March) */
export const MONTHS = [
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
  "Jan",
  "Feb",
  "Mar",
] as const;

export const PURCHASE_CATEGORIES: { key: PurchaseCategoryKey; label: string }[] = [
  { key: "steel", label: "Steel" },
  { key: "aluminium", label: "Aluminium" },
  { key: "plastics", label: "Plastics" },
  { key: "paper_packaging", label: "Paper & Packaging" },
  { key: "chemicals_paint", label: "Chemicals & Paint" },
  { key: "logistics", label: "Logistics" },
];

export interface PurchaseRow {
  id: string;
  category: PurchaseCategoryKey;
  description: string;
  spendInr: number;
}

export interface FuelMonthlyInput {
  litres: number[]; // 12 months
  pricePerLitre: number;
}

export interface FactoryData {
  companyName: string;
  reportingPeriod: string;
  electricity: {
    monthlyKwh: number[]; // 12 months
    tariffPerKwh: number;
  };
  fuel: Record<FuelKey, FuelMonthlyInput>;
  purchases: PurchaseRow[];
}

export const EMPTY_FACTORY_DATA: FactoryData = {
  companyName: "Your Manufacturing Unit",
  reportingPeriod: "FY 2025–26 (Apr 2025 – Mar 2026)",
  electricity: {
    monthlyKwh: Array(12).fill(0),
    tariffPerKwh: 9,
  },
  fuel: {
    diesel: { litres: Array(12).fill(0), pricePerLitre: 92 },
    petrol: { litres: Array(12).fill(0), pricePerLitre: 104 },
    lpg: { litres: Array(12).fill(0), pricePerLitre: 62 },
  },
  purchases: [
    { id: "row-1", category: "steel", description: "", spendInr: 0 },
  ],
};

/**
 * Realistic Indian small metal-fabrication MSME demo dataset:
 * - Electricity: 120,000 kWh/yr (~10,000 kWh/month avg) @ ₹9/kWh
 * - Diesel: 3,600 L/yr (~300 L/month avg for DG set) @ ₹92/L
 * - Petrol: 300 L/yr (~25 L/month avg for utility runs) @ ₹104/L
 * - LPG: 960 L/yr (~80 L/month avg for brazing/heating) @ ₹62/L
 * - Purchases: ₹40,00,000 (₹40 lakh)
 */
export const DEMO_FACTORY_DATA: FactoryData = {
  companyName: "Kaveri Precision Fabricators Pvt. Ltd.",
  reportingPeriod: "FY 2025–26 (Apr 2025 – Mar 2026)",
  electricity: {
    monthlyKwh: [10800, 11600, 11200, 9800, 9500, 9900, 9200, 9100, 9300, 9600, 9400, 10600],
    tariffPerKwh: 9,
  },
  fuel: {
    diesel: {
      litres: [340, 410, 380, 290, 260, 270, 280, 240, 250, 260, 270, 350],
      pricePerLitre: 92,
    },
    petrol: {
      litres: [25, 28, 26, 22, 24, 25, 26, 22, 24, 25, 25, 28],
      pricePerLitre: 104,
    },
    lpg: {
      litres: [82, 78, 76, 80, 82, 84, 78, 76, 82, 84, 78, 80],
      pricePerLitre: 62,
    },
  },
  purchases: [
    { id: "demo-1", category: "steel", description: "HR & CR sheet steel coils", spendInr: 1850000 },
    { id: "demo-2", category: "aluminium", description: "Extruded profiles & sheets", spendInr: 750000 },
    { id: "demo-3", category: "plastics", description: "Grommets, caps & polymer inserts", spendInr: 280000 },
    { id: "demo-4", category: "paper_packaging", description: "Corrugated boxes & Kraft wrap", spendInr: 320000 },
    { id: "demo-5", category: "chemicals_paint", description: "Powder coat & rust preventives", spendInr: 420000 },
    { id: "demo-6", category: "logistics", description: "Inbound steel & buyer dispatch", spendInr: 380000 },
  ],
};
