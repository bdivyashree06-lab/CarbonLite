import {
  EmissionFactorsState,
  FactoryData,
  FuelKey,
  MONTHS,
  PurchaseCategoryKey,
} from "../data/emissionFactors";

export interface EmissionSourceItem {
  id: string;
  label: string;
  scope: 1 | 2 | 3;
  tonnesCo2e: number;
  sharePercent: number;
  activitySummary: string;
}

export interface MonthlyTrendPoint {
  month: string;
  scope1Tonnes: number;
  scope2Tonnes: number;
  totalTonnes: number;
}

export interface FootprintResults {
  annualKwh: number;
  annualElectricityCost: number;
  annualFuelLitres: Record<FuelKey, number>;
  annualFuelCost: Record<FuelKey, number>;
  totalFuelCost: number;
  totalPurchasesInr: number;
  scope1ByFuelTonnes: Record<FuelKey, number>;
  scope1Tonnes: number;
  scope2Tonnes: number;
  scope3ByCategoryTonnes: Record<PurchaseCategoryKey, number>;
  scope3ByCategorySpend: Record<PurchaseCategoryKey, number>;
  scope3Tonnes: number;
  totalTonnes: number;
  intensityPerLakh: number;
  monthlyTrend: MonthlyTrendPoint[];
  allSources: EmissionSourceItem[];
  top3Sources: EmissionSourceItem[];
}

export type PaybackTier = "fast" | "good" | "medium" | "long" | "na";

export interface RoiRecommendation {
  id: string;
  title: string;
  categoryLabel: string;
  capexInr: number;
  annualSavingsInr: number;
  paybackMonths: number | null;
  co2SavedTonnes: number;
  energyOrFuelSavedLabel: string;
  detailMetric: string;
  paybackTier: PaybackTier;
  paybackBadgeLabel: string;
  templateExplanation: string;
}

export interface RoiSummary {
  recommendations: RoiRecommendation[];
  totalCapexInr: number;
  totalAnnualSavingsInr: number;
  totalCo2SavedTonnes: number;
  footprintReductionPercent: number;
}

function safeNum(n: number): number {
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function calculateFootprint(
  data: FactoryData,
  factors: EmissionFactorsState
): FootprintResults {
  const annualKwh = data.electricity.monthlyKwh.reduce((sum, v) => sum + safeNum(v), 0);
  const tariff = safeNum(data.electricity.tariffPerKwh);
  const annualElectricityCost = annualKwh * tariff;

  const fuelKeys: FuelKey[] = ["diesel", "petrol", "lpg"];
  const annualFuelLitres: Record<FuelKey, number> = { diesel: 0, petrol: 0, lpg: 0 };
  const annualFuelCost: Record<FuelKey, number> = { diesel: 0, petrol: 0, lpg: 0 };
  const scope1ByFuelTonnes: Record<FuelKey, number> = { diesel: 0, petrol: 0, lpg: 0 };

  let totalFuelCost = 0;
  let scope1Kg = 0;

  for (const key of fuelKeys) {
    const litres = data.fuel[key].litres.reduce((sum, v) => sum + safeNum(v), 0);
    const price = safeNum(data.fuel[key].pricePerLitre);
    const factor = safeNum(factors.scope1[key].value);
    const kg = litres * factor;
    annualFuelLitres[key] = litres;
    annualFuelCost[key] = litres * price;
    totalFuelCost += litres * price;
    scope1ByFuelTonnes[key] = kg / 1000;
    scope1Kg += kg;
  }

  const scope1Tonnes = scope1Kg / 1000;
  const elecFactor = safeNum(factors.scope2.electricity.value);
  const scope2Kg = annualKwh * elecFactor;
  const scope2Tonnes = scope2Kg / 1000;

  const categoryKeys: PurchaseCategoryKey[] = [
    "steel",
    "aluminium",
    "plastics",
    "paper_packaging",
    "chemicals_paint",
    "logistics",
  ];
  const scope3ByCategoryTonnes: Record<PurchaseCategoryKey, number> = {
    steel: 0,
    aluminium: 0,
    plastics: 0,
    paper_packaging: 0,
    chemicals_paint: 0,
    logistics: 0,
  };
  const scope3ByCategorySpend: Record<PurchaseCategoryKey, number> = {
    steel: 0,
    aluminium: 0,
    plastics: 0,
    paper_packaging: 0,
    chemicals_paint: 0,
    logistics: 0,
  };

  let totalPurchasesInr = 0;
  let scope3Kg = 0;

  for (const row of data.purchases) {
    const spend = safeNum(row.spendInr);
    const factor = safeNum(factors.scope3[row.category].value);
    const kg = spend * factor;
    totalPurchasesInr += spend;
    scope3ByCategorySpend[row.category] += spend;
    scope3ByCategoryTonnes[row.category] += kg / 1000;
    scope3Kg += kg;
  }

  const scope3Tonnes = scope3Kg / 1000;
  const totalTonnes = scope1Tonnes + scope2Tonnes + scope3Tonnes;
  const purchaseLakhs = totalPurchasesInr / 100000;
  const intensityPerLakh = purchaseLakhs > 0 ? totalTonnes / purchaseLakhs : 0;

  // Monthly trend (Scope 1 + 2)
  const monthlyTrend: MonthlyTrendPoint[] = MONTHS.map((month, idx) => {
    const s1Kg =
      safeNum(data.fuel.diesel.litres[idx]) * safeNum(factors.scope1.diesel.value) +
      safeNum(data.fuel.petrol.litres[idx]) * safeNum(factors.scope1.petrol.value) +
      safeNum(data.fuel.lpg.litres[idx]) * safeNum(factors.scope1.lpg.value);
    const s2Kg = safeNum(data.electricity.monthlyKwh[idx]) * elecFactor;
    const s1 = Number((s1Kg / 1000).toFixed(2));
    const s2 = Number((s2Kg / 1000).toFixed(2));
    return {
      month,
      scope1Tonnes: s1,
      scope2Tonnes: s2,
      totalTonnes: Number((s1 + s2).toFixed(2)),
    };
  });

  // Build ranked list of all emission sources
  const rawSources: Omit<EmissionSourceItem, "sharePercent">[] = [
    {
      id: "electricity",
      label: "Grid Electricity",
      scope: 2,
      tonnesCo2e: scope2Tonnes,
      activitySummary: `${formatNumber(annualKwh, 0)} kWh`,
    },
    ...fuelKeys.map((key) => ({
      id: `fuel-${key}`,
      label: key === "lpg" ? "LPG" : key.charAt(0).toUpperCase() + key.slice(1),
      scope: 1 as const,
      tonnesCo2e: scope1ByFuelTonnes[key],
      activitySummary: `${formatNumber(annualFuelLitres[key], 0)} L`,
    })),
    ...categoryKeys.map((key) => ({
      id: `cat-${key}`,
      label: factors.scope3[key].label,
      scope: 3 as const,
      tonnesCo2e: scope3ByCategoryTonnes[key],
      activitySummary: formatLakhs(scope3ByCategorySpend[key]),
    })),
  ];

  const allSources: EmissionSourceItem[] = rawSources
    .map((item) => ({
      ...item,
      sharePercent: totalTonnes > 0 ? (item.tonnesCo2e / totalTonnes) * 100 : 0,
    }))
    .sort((a, b) => b.tonnesCo2e - a.tonnesCo2e);

  const top3Sources = allSources.filter((s) => s.tonnesCo2e > 0).slice(0, 3);

  return {
    annualKwh,
    annualElectricityCost,
    annualFuelLitres,
    annualFuelCost,
    totalFuelCost,
    totalPurchasesInr,
    scope1ByFuelTonnes,
    scope1Tonnes,
    scope2Tonnes,
    scope3ByCategoryTonnes,
    scope3ByCategorySpend,
    scope3Tonnes,
    totalTonnes,
    intensityPerLakh,
    monthlyTrend,
    allSources,
    top3Sources,
  };
}

function getPaybackBadge(months: number | null): { tier: PaybackTier; label: string } {
  if (months === null || !Number.isFinite(months)) {
    return { tier: "na", label: "Add usage data" };
  }
  if (months <= 18) {
    return { tier: "fast", label: "Fast payback" };
  }
  if (months <= 36) {
    return { tier: "good", label: "Strong return" };
  }
  if (months <= 50) {
    return { tier: "medium", label: "Medium-term" };
  }
  return { tier: "long", label: "Long-term" };
}

export function calculateRoi(
  data: FactoryData,
  factors: EmissionFactorsState,
  footprint: FootprintResults
): RoiSummary {
  const annualKwh = footprint.annualKwh;
  const tariff = safeNum(data.electricity.tariffPerKwh);
  const elecFactor = safeNum(factors.scope2.electricity.value);

  const annualDieselLitres = footprint.annualFuelLitres.diesel;
  const dieselPrice = safeNum(data.fuel.diesel.pricePerLitre);
  const dieselFactor = safeNum(factors.scope1.diesel.value);

  // 1. LED Retrofit: 12% of annual kWh; capex ₹0.5 per annual kWh
  const ledKwhSaved = annualKwh * 0.12;
  const ledCapex = annualKwh * 0.5;
  const ledSavings = ledKwhSaved * tariff;
  const ledCo2 = (ledKwhSaved * elecFactor) / 1000;
  const ledPayback = ledSavings > 0 ? (ledCapex / ledSavings) * 12 : null;
  const ledBadge = getPaybackBadge(ledPayback);

  // 2. VFD on Motors: 15% of annual kWh; capex ₹2 per annual kWh
  const vfdKwhSaved = annualKwh * 0.15;
  const vfdCapex = annualKwh * 2;
  const vfdSavings = vfdKwhSaved * tariff;
  const vfdCo2 = (vfdKwhSaved * elecFactor) / 1000;
  const vfdPayback = vfdSavings > 0 ? (vfdCapex / vfdSavings) * 12 : null;
  const vfdBadge = getPaybackBadge(vfdPayback);

  // 3. Rooftop Solar: 40% of annual kWh ÷ 1,400 kWh/kW/yr; capex ₹50,000/kW
  const solarKwhGenerated = annualKwh * 0.4;
  const solarSizeKw = solarKwhGenerated / 1400;
  const solarCapex = solarSizeKw * 50000;
  const solarSavings = solarKwhGenerated * tariff;
  const solarCo2 = (solarKwhGenerated * elecFactor) / 1000;
  const solarPayback = solarSavings > 0 ? (solarCapex / solarSavings) * 12 : null;
  const solarBadge = getPaybackBadge(solarPayback);

  // 4. Diesel to PNG/LPG Switch: replaces 50% of diesel; cuts CO2 by 25% & cost by 20%; capex ₹1,50,000
  const dieselReplaced = annualDieselLitres * 0.5;
  const dieselCapex = 150000;
  const dieselSavings = dieselReplaced * dieselPrice * 0.2;
  const dieselCo2 = (dieselReplaced * dieselFactor * 0.25) / 1000;
  const dieselPayback = dieselSavings > 0 ? (dieselCapex / dieselSavings) * 12 : null;
  const dieselBadge = getPaybackBadge(dieselPayback);

  const items: RoiRecommendation[] = [
    {
      id: "led-retrofit",
      title: "LED Lighting Retrofit",
      categoryLabel: "Scope 2 · Lighting",
      capexInr: ledCapex,
      annualSavingsInr: ledSavings,
      paybackMonths: ledPayback,
      co2SavedTonnes: ledCo2,
      energyOrFuelSavedLabel: `${formatNumber(ledKwhSaved, 0)} kWh/yr saved`,
      detailMetric: "12% electricity reduction",
      paybackTier: ledBadge.tier,
      paybackBadgeLabel: ledBadge.label,
      templateExplanation:
        ledSavings > 0
          ? `Upgrading factory lighting to LEDs cuts ${formatNumber(ledKwhSaved, 0)} kWh annually, paying back your ${formatInr(ledCapex)} outlay in ${ledPayback?.toFixed(1)} months while cutting ${ledCo2.toFixed(1)} tCO2e.`
          : "Enter your monthly electricity usage to estimate LED retrofit savings and payback.",
    },
    {
      id: "vfd-motors",
      title: "VFD on Motors",
      categoryLabel: "Scope 2 · Machinery",
      capexInr: vfdCapex,
      annualSavingsInr: vfdSavings,
      paybackMonths: vfdPayback,
      co2SavedTonnes: vfdCo2,
      energyOrFuelSavedLabel: `${formatNumber(vfdKwhSaved, 0)} kWh/yr saved`,
      detailMetric: "15% electricity reduction",
      paybackTier: vfdBadge.tier,
      paybackBadgeLabel: vfdBadge.label,
      templateExplanation:
        vfdSavings > 0
          ? `Variable frequency drives trim wasted motor load to save ${formatInr(vfdSavings)} every year and recover the ${formatInr(vfdCapex)} investment in ${vfdPayback?.toFixed(1)} months.`
          : "Enter your monthly electricity usage to estimate VFD motor savings and payback.",
    },
    {
      id: "rooftop-solar",
      title: "Rooftop Solar Plant",
      categoryLabel: "Scope 2 · Generation",
      capexInr: solarCapex,
      annualSavingsInr: solarSavings,
      paybackMonths: solarPayback,
      co2SavedTonnes: solarCo2,
      energyOrFuelSavedLabel: `${solarSizeKw.toFixed(1)} kW system · ${formatNumber(solarKwhGenerated, 0)} kWh/yr`,
      detailMetric: `40% grid offset (${solarSizeKw.toFixed(1)} kW)`,
      paybackTier: solarBadge.tier,
      paybackBadgeLabel: solarBadge.label,
      templateExplanation:
        solarSavings > 0
          ? `A ${solarSizeKw.toFixed(1)} kW rooftop array covers 40% of your power demand, locking in ${formatInr(solarSavings)} annual savings and ${solarCo2.toFixed(1)} tCO2e cuts.`
          : "Enter your monthly electricity usage to size a rooftop solar plant and calculate payback.",
    },
    {
      id: "diesel-to-gas",
      title: "Diesel to PNG / LPG Switch",
      categoryLabel: "Scope 1 · Fuel",
      capexInr: dieselCapex,
      annualSavingsInr: dieselSavings,
      paybackMonths: dieselPayback,
      co2SavedTonnes: dieselCo2,
      energyOrFuelSavedLabel: `${formatNumber(dieselReplaced, 0)} L diesel/yr replaced`,
      detailMetric: "50% diesel converted to gas",
      paybackTier: dieselBadge.tier,
      paybackBadgeLabel: dieselBadge.label,
      templateExplanation:
        dieselSavings > 0
          ? `Converting half your diesel use (${formatNumber(dieselReplaced, 0)} L/yr) to cleaner gas lowers fuel bills by ${formatInr(dieselSavings)}/yr and trims ${dieselCo2.toFixed(2)} tCO2e of Scope 1 emissions.`
          : "Enter your monthly diesel usage to calculate fuel-switch savings and payback.",
    },
  ];

  // Sort best payback first (nulls at end)
  items.sort((a, b) => {
    if (a.paybackMonths === null && b.paybackMonths === null) return 0;
    if (a.paybackMonths === null) return 1;
    if (b.paybackMonths === null) return -1;
    return a.paybackMonths - b.paybackMonths;
  });

  const totalCapexInr = items.reduce((s, r) => s + r.capexInr, 0);
  const totalAnnualSavingsInr = items.reduce((s, r) => s + r.annualSavingsInr, 0);
  const totalCo2SavedTonnes = items.reduce((s, r) => s + r.co2SavedTonnes, 0);
  const footprintReductionPercent =
    footprint.totalTonnes > 0 ? (totalCo2SavedTonnes / footprint.totalTonnes) * 100 : 0;

  return {
    recommendations: items,
    totalCapexInr,
    totalAnnualSavingsInr,
    totalCo2SavedTonnes,
    footprintReductionPercent,
  };
}

export function formatNumber(val: number, decimals = 1): string {
  if (!Number.isFinite(val)) return "0";
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(val);
}

export function formatInr(val: number): string {
  if (!Number.isFinite(val)) return "₹0";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(val));
}

export function formatLakhs(val: number): string {
  if (!Number.isFinite(val) || val === 0) return "₹0";
  if (val < 100000) return formatInr(val);
  return `₹${(val / 100000).toFixed(2)} lakh`;
}
