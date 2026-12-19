import { useState } from "react";
import {
  Flame,
  Plus,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Trash2,
  Zap,
} from "lucide-react";
import {
  FactoryData,
  FuelKey,
  MONTHS,
  PURCHASE_CATEGORIES,
  PurchaseCategoryKey,
  PurchaseRow,
} from "../data/emissionFactors";
import {
  FootprintResults,
  formatInr,
  formatLakhs,
  formatNumber,
} from "../utils/calculations";

type InputTab = "electricity" | "fuel" | "purchases";

interface DataInputSectionProps {
  data: FactoryData;
  footprint: FootprintResults;
  onChange: (next: FactoryData) => void;
  onLoadDemo: () => void;
  onReset: () => void;
  isDemoLoaded: boolean;
}

const FUEL_META: { key: FuelKey; label: string; unitHint: string }[] = [
  { key: "diesel", label: "Diesel", unitHint: "Generator & backup power" },
  { key: "petrol", label: "Petrol", unitHint: "Utility & plant runs" },
  { key: "lpg", label: "LPG", unitHint: "Heating, cutting & brazing" },
];

export function DataInputSection({
  data,
  footprint,
  onChange,
  onLoadDemo,
  onReset,
  isDemoLoaded,
}: DataInputSectionProps) {
  const [activeTab, setActiveTab] = useState<InputTab>("electricity");
  const [activeFuel, setActiveFuel] = useState<FuelKey>("diesel");
  const [quickFillKwh, setQuickFillKwh] = useState("10000");
  const [quickFillFuel, setQuickFillFuel] = useState("300");

  const updateElectricityMonth = (index: number, raw: string) => {
    const val = Math.max(0, Number(raw) || 0);
    const monthlyKwh = [...data.electricity.monthlyKwh];
    monthlyKwh[index] = val;
    onChange({
      ...data,
      electricity: { ...data.electricity, monthlyKwh },
    });
  };

  const applyQuickFillKwh = () => {
    const val = Math.max(0, Number(quickFillKwh) || 0);
    onChange({
      ...data,
      electricity: {
        ...data.electricity,
        monthlyKwh: Array(12).fill(val),
      },
    });
  };

  const updateTariff = (raw: string) => {
    const val = Math.max(0, Number(raw) || 0);
    onChange({
      ...data,
      electricity: { ...data.electricity, tariffPerKwh: val },
    });
  };

  const updateFuelMonth = (fuel: FuelKey, index: number, raw: string) => {
    const val = Math.max(0, Number(raw) || 0);
    const litres = [...data.fuel[fuel].litres];
    litres[index] = val;
    onChange({
      ...data,
      fuel: {
        ...data.fuel,
        [fuel]: { ...data.fuel[fuel], litres },
      },
    });
  };

  const applyQuickFillFuel = () => {
    const val = Math.max(0, Number(quickFillFuel) || 0);
    onChange({
      ...data,
      fuel: {
        ...data.fuel,
        [activeFuel]: {
          ...data.fuel[activeFuel],
          litres: Array(12).fill(val),
        },
      },
    });
  };

  const updateFuelPrice = (fuel: FuelKey, raw: string) => {
    const val = Math.max(0, Number(raw) || 0);
    onChange({
      ...data,
      fuel: {
        ...data.fuel,
        [fuel]: { ...data.fuel[fuel], pricePerLitre: val },
      },
    });
  };

  const updatePurchaseRow = (id: string, patch: Partial<PurchaseRow>) => {
    onChange({
      ...data,
      purchases: data.purchases.map((row) =>
        row.id === id ? { ...row, ...patch } : row
      ),
    });
  };

  const addPurchaseRow = () => {
    const nextRow: PurchaseRow = {
      id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      category: "steel",
      description: "",
      spendInr: 0,
    };
    onChange({ ...data, purchases: [...data.purchases, nextRow] });
  };

  const removePurchaseRow = (id: string) => {
    if (data.purchases.length <= 1) {
      onChange({
        ...data,
        purchases: [{ id: "row-1", category: "steel", description: "", spendInr: 0 }],
      });
      return;
    }
    onChange({
      ...data,
      purchases: data.purchases.filter((r) => r.id !== id),
    });
  };

  const totalFuelLitresAll =
    footprint.annualFuelLitres.diesel +
    footprint.annualFuelLitres.petrol +
    footprint.annualFuelLitres.lpg;

  return (
    <section
      id="data-input"
      className="scroll-mt-24 rounded-2xl border border-[#1E3A2C] bg-[#0F1F18] p-5 shadow-lg shadow-black/20 sm:p-7"
    >
      {/* Top Toolbar */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#1A3327] pb-5 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium text-[#7AD699]">Step 1 · Activity Records</p>
          <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#EAF5EE]">
            Factory Energy & Purchase Data
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-[#96B8A4]">
            Enter monthly bills and annual material purchases. Every total and chart updates live as you type.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {isDemoLoaded || footprint.totalTonnes > 0 ? (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl border border-[#244434] bg-transparent px-4 py-2 text-sm font-medium text-[#A3C4B0] transition-colors hover:border-[#34614B] hover:text-[#EAF5EE]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Clear</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={onLoadDemo}
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl bg-[#4ADE80] px-5 py-2.5 text-sm font-semibold text-[#052113] shadow-sm shadow-[#4ADE80]/20 transition-all hover:bg-[#65E897] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4ADE80]"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Load Demo Factory</span>
          </button>
        </div>
      </div>

      {/* Company & Period Inline Bar */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-[#8EB39D]">
            Company / Unit Name (for supplier report)
          </span>
          <input
            type="text"
            value={data.companyName}
            onChange={(e) => onChange({ ...data, companyName: e.target.value })}
            placeholder="e.g. Kaveri Precision Fabricators Pvt. Ltd."
            className="w-full rounded-xl border border-[#1F3A2D] bg-[#09150F] px-3.5 py-2.5 text-sm text-[#EAF5EE] placeholder-[#527360] outline-none transition-colors focus:border-[#4ADE80]"
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-medium text-[#8EB39D]">
            Reporting Period
          </span>
          <input
            type="text"
            value={data.reportingPeriod}
            onChange={(e) => onChange({ ...data, reportingPeriod: e.target.value })}
            placeholder="FY 2025–26 (Apr 2025 – Mar 2026)"
            className="w-full rounded-xl border border-[#1F3A2D] bg-[#09150F] px-3.5 py-2.5 text-sm text-[#EAF5EE] placeholder-[#527360] outline-none transition-colors focus:border-[#4ADE80]"
          />
        </label>
      </div>

      {/* Segmented Tabs */}
      <div className="mt-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div
          role="tablist"
          aria-label="Data input categories"
          className="inline-flex w-full gap-1 rounded-xl bg-[#09150F] p-1 sm:w-auto"
        >
          {(
            [
              { id: "electricity", label: "Electricity", icon: Zap },
              { id: "fuel", label: "Fuel", icon: Flame },
              { id: "purchases", label: "Purchases", icon: ShoppingBag },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(id)}
                className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-all sm:flex-initial ${
                  active
                    ? "bg-[#1A3427] text-[#4ADE80] shadow-sm"
                    : "text-[#8EB39D] hover:text-[#EAF5EE]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Live Tab Summary Metric (unboxed clean typography) */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#96B8A4]">
          {activeTab === "electricity" && (
            <>
              <span>
                Annual:{" "}
                <strong className="font-mono font-semibold text-[#EAF5EE] tabular-nums">
                  {formatNumber(footprint.annualKwh, 0)} kWh
                </strong>
              </span>
              <span aria-hidden="true" className="text-[#2E5440]">·</span>
              <span>
                Bill:{" "}
                <strong className="font-mono font-semibold text-[#EAF5EE] tabular-nums">
                  {formatInr(footprint.annualElectricityCost)}
                </strong>
              </span>
              <span aria-hidden="true" className="text-[#2E5440]">·</span>
              <span>
                Scope 2:{" "}
                <strong className="font-mono font-semibold text-[#4ADE80] tabular-nums">
                  {formatNumber(footprint.scope2Tonnes, 2)} tCO2e
                </strong>
              </span>
            </>
          )}
          {activeTab === "fuel" && (
            <>
              <span>
                Annual:{" "}
                <strong className="font-mono font-semibold text-[#EAF5EE] tabular-nums">
                  {formatNumber(totalFuelLitresAll, 0)} L
                </strong>
              </span>
              <span aria-hidden="true" className="text-[#2E5440]">·</span>
              <span>
                Cost:{" "}
                <strong className="font-mono font-semibold text-[#EAF5EE] tabular-nums">
                  {formatInr(footprint.totalFuelCost)}
                </strong>
              </span>
              <span aria-hidden="true" className="text-[#2E5440]">·</span>
              <span>
                Scope 1:{" "}
                <strong className="font-mono font-semibold text-[#F59E0B] tabular-nums">
                  {formatNumber(footprint.scope1Tonnes, 2)} tCO2e
                </strong>
              </span>
            </>
          )}
          {activeTab === "purchases" && (
            <>
              <span>
                Total Spend:{" "}
                <strong className="font-mono font-semibold text-[#EAF5EE] tabular-nums">
                  {formatLakhs(footprint.totalPurchasesInr)}
                </strong>
              </span>
              <span aria-hidden="true" className="text-[#2E5440]">·</span>
              <span>
                Scope 3:{" "}
                <strong className="font-mono font-semibold text-[#38BDF8] tabular-nums">
                  {formatNumber(footprint.scope3Tonnes, 2)} tCO2e
                </strong>
              </span>
            </>
          )}
        </div>
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {activeTab === "electricity" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1A3327] pb-5">
              <label className="block w-full max-w-[220px]">
                <span className="mb-1.5 block text-xs font-medium text-[#8EB39D]">
                  Average Tariff (₹ / kWh)
                </span>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm text-[#6E947E]">
                    ₹
                  </span>
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={data.electricity.tariffPerKwh || ""}
                    onChange={(e) => updateTariff(e.target.value)}
                    placeholder="9.0"
                    className="w-full rounded-xl border border-[#1F3A2D] bg-[#09150F] py-2.5 pl-8 pr-14 font-mono text-sm text-[#EAF5EE] tabular-nums outline-none transition-colors focus:border-[#4ADE80]"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#6E947E]">
                    / kWh
                  </span>
                </div>
              </label>

              <div className="flex items-end gap-2">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-medium text-[#8EB39D]">
                    Quick-fill all 12 months (kWh)
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={quickFillKwh}
                    onChange={(e) => setQuickFillKwh(e.target.value)}
                    className="w-32 rounded-xl border border-[#1F3A2D] bg-[#09150F] px-3 py-2.5 font-mono text-sm text-[#EAF5EE] tabular-nums outline-none focus:border-[#4ADE80]"
                  />
                </label>
                <button
                  type="button"
                  onClick={applyQuickFillKwh}
                  className="min-h-[42px] cursor-pointer whitespace-nowrap rounded-xl border border-[#244434] bg-[#142A20] px-4 py-2 text-xs font-semibold text-[#AEE8C0] transition-colors hover:border-[#4ADE80] hover:text-[#EAF5EE]"
                >
                  Apply to All
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {MONTHS.map((month, idx) => (
                <label key={month} className="block">
                  <span className="mb-1 flex items-center justify-between text-xs text-[#8EB39D]">
                    <span>{month}</span>
                    <span className="text-[10px] text-[#5B7F6A]">kWh</span>
                  </span>
                  <input
                    type="number"
                    min={0}
                    step="100"
                    value={data.electricity.monthlyKwh[idx] || ""}
                    onChange={(e) => updateElectricityMonth(idx, e.target.value)}
                    placeholder="0"
                    className="w-full rounded-xl border border-[#1F3A2D] bg-[#09150F] px-3 py-2 font-mono text-sm text-[#EAF5EE] tabular-nums outline-none transition-colors focus:border-[#4ADE80]"
                  />
                </label>
              ))}
            </div>
          </div>
        )}

        {activeTab === "fuel" && (
          <div className="space-y-5">
            {/* Sub-selector for Diesel / Petrol / LPG */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1A3327] pb-5">
              <div className="flex flex-wrap gap-2">
                {FUEL_META.map(({ key, label }) => {
                  const selected = activeFuel === key;
                  const fuelTonnes = footprint.scope1ByFuelTonnes[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setActiveFuel(key);
                        setQuickFillFuel(
                          key === "diesel" ? "300" : key === "lpg" ? "80" : "25"
                        );
                      }}
                      className={`cursor-pointer rounded-xl border px-4 py-2 text-left transition-all ${
                        selected
                          ? "border-[#4ADE80]/60 bg-[#173024] text-[#EAF5EE]"
                          : "border-[#1F3A2D] bg-[#09150F] text-[#8EB39D] hover:border-[#2E5440] hover:text-[#EAF5EE]"
                      }`}
                    >
                      <span className="block text-sm font-semibold">{label}</span>
                      <span className="mt-0.5 block font-mono text-xs text-[#7BA08A] tabular-nums">
                        {formatNumber(footprint.annualFuelLitres[key], 0)} L ·{" "}
                        {formatNumber(fuelTonnes, 2)} tCO2e
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-end gap-3">
                <label className="block w-36">
                  <span className="mb-1.5 block text-xs font-medium text-[#8EB39D]">
                    {FUEL_META.find((f) => f.key === activeFuel)?.label} Price (₹/L)
                  </span>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm text-[#6E947E]">
                      ₹
                    </span>
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      value={data.fuel[activeFuel].pricePerLitre || ""}
                      onChange={(e) => updateFuelPrice(activeFuel, e.target.value)}
                      className="w-full rounded-xl border border-[#1F3A2D] bg-[#09150F] py-2.5 pl-7 pr-8 font-mono text-sm text-[#EAF5EE] tabular-nums outline-none focus:border-[#4ADE80]"
                    />
                    <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[#6E947E]">
                      /L
                    </span>
                  </div>
                </label>

                <div className="flex items-end gap-2">
                  <label className="block w-28">
                    <span className="mb-1.5 block text-xs font-medium text-[#8EB39D]">
                      Fill all (L/mo)
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={quickFillFuel}
                      onChange={(e) => setQuickFillFuel(e.target.value)}
                      className="w-full rounded-xl border border-[#1F3A2D] bg-[#09150F] px-3 py-2.5 font-mono text-sm text-[#EAF5EE] tabular-nums outline-none focus:border-[#4ADE80]"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={applyQuickFillFuel}
                    className="min-h-[42px] cursor-pointer whitespace-nowrap rounded-xl border border-[#244434] bg-[#142A20] px-3.5 py-2 text-xs font-semibold text-[#AEE8C0] transition-colors hover:border-[#4ADE80] hover:text-[#EAF5EE]"
                  >
                    Apply
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {MONTHS.map((month, idx) => (
                <label key={month} className="block">
                  <span className="mb-1 flex items-center justify-between text-xs text-[#8EB39D]">
                    <span>{month}</span>
                    <span className="text-[10px] text-[#5B7F6A]">Litres</span>
                  </span>
                  <input
                    type="number"
                    min={0}
                    step="1"
                    value={data.fuel[activeFuel].litres[idx] || ""}
                    onChange={(e) => updateFuelMonth(activeFuel, idx, e.target.value)}
                    placeholder="0"
                    className="w-full rounded-xl border border-[#1F3A2D] bg-[#09150F] px-3 py-2 font-mono text-sm text-[#EAF5EE] tabular-nums outline-none transition-colors focus:border-[#4ADE80]"
                  />
                </label>
              ))}
            </div>
            <p className="text-xs text-[#739882]">
              {FUEL_META.find((f) => f.key === activeFuel)?.unitHint} — Scope 1 direct combustion emissions.
            </p>
          </div>
        )}

        {activeTab === "purchases" && (
          <div className="space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#1A3327] text-xs font-medium text-[#7DA18B]">
                    <th className="pb-2.5 pr-3">Category</th>
                    <th className="pb-2.5 px-3">Item / Supplier Note (optional)</th>
                    <th className="pb-2.5 px-3 text-right">Annual Spend (₹)</th>
                    <th className="pb-2.5 pl-3 text-right w-12"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#162C21]">
                  {data.purchases.map((row) => (
                    <tr key={row.id} className="group">
                      <td className="py-2.5 pr-3">
                        <select
                          aria-label="Purchase category"
                          value={row.category}
                          onChange={(e) =>
                            updatePurchaseRow(row.id, {
                              category: e.target.value as PurchaseCategoryKey,
                            })
                          }
                          className="w-full min-w-[180px] cursor-pointer rounded-xl border border-[#1F3A2D] bg-[#09150F] px-3 py-2 text-sm text-[#EAF5EE] outline-none focus:border-[#4ADE80]"
                        >
                          {PURCHASE_CATEGORIES.map((cat) => (
                            <option key={cat.key} value={cat.key}>
                              {cat.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="text"
                          value={row.description}
                          onChange={(e) =>
                            updatePurchaseRow(row.id, { description: e.target.value })
                          }
                          placeholder="e.g. Sheet steel coils, cartons..."
                          className="w-full rounded-xl border border-[#1F3A2D] bg-[#09150F] px-3 py-2 text-sm text-[#EAF5EE] placeholder-[#4B6C59] outline-none focus:border-[#4ADE80]"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="relative ml-auto max-w-[180px]">
                          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm text-[#6E947E]">
                            ₹
                          </span>
                          <input
                            type="number"
                            min={0}
                            step="1000"
                            value={row.spendInr || ""}
                            onChange={(e) =>
                              updatePurchaseRow(row.id, {
                                spendInr: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            placeholder="0"
                            className="w-full rounded-xl border border-[#1F3A2D] bg-[#09150F] py-2 pl-7 pr-3 text-right font-mono text-sm text-[#EAF5EE] tabular-nums outline-none focus:border-[#4ADE80]"
                          />
                        </div>
                      </td>
                      <td className="py-2.5 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => removePurchaseRow(row.id)}
                          aria-label="Remove purchase row"
                          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#6E947E] transition-colors hover:bg-red-500/10 hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#1A3327] pt-4">
              <button
                type="button"
                onClick={addPurchaseRow}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-[#244434] bg-[#142A20] px-4 py-2 text-sm font-medium text-[#AEE8C0] transition-colors hover:border-[#4ADE80] hover:text-[#EAF5EE]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add Purchase Row</span>
              </button>

              <p className="text-sm text-[#96B8A4]">
                Total Recorded Spend:{" "}
                <strong className="font-mono font-semibold text-[#EAF5EE] tabular-nums">
                  {formatInr(footprint.totalPurchasesInr)}
                </strong>{" "}
                <span className="text-[#6E947E]">
                  ({formatLakhs(footprint.totalPurchasesInr)})
                </span>
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
