import { useEffect } from "react";
import { Leaf, Printer, X } from "lucide-react";
import {
  EmissionFactorsState,
  FactoryData,
  FuelKey,
  PurchaseCategoryKey,
} from "../data/emissionFactors";
import { FootprintResults, formatLakhs, formatNumber } from "../utils/calculations";

interface SupplierReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: FactoryData;
  factors: EmissionFactorsState;
  footprint: FootprintResults;
  onUpdateMeta: (patch: { companyName?: string; reportingPeriod?: string }) => void;
}

export function SupplierReportModal({
  isOpen,
  onClose,
  data,
  factors,
  footprint,
  onUpdateMeta,
}: SupplierReportModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const generatedDate = new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date());

  const factorRows = [
    ...(["diesel", "petrol", "lpg"] as FuelKey[]).map((key) => ({
      scope: "Scope 1",
      label: factors.scope1[key].label,
      activity: `${formatNumber(footprint.annualFuelLitres[key], 0)} L`,
      factorValue: `${factors.scope1[key].value} ${factors.scope1[key].unit}`,
      emissions: footprint.scope1ByFuelTonnes[key],
      source: factors.scope1[key].source,
      quality: factors.scope1[key].dataQuality,
    })),
    {
      scope: "Scope 2",
      label: factors.scope2.electricity.label,
      activity: `${formatNumber(footprint.annualKwh, 0)} kWh`,
      factorValue: `${factors.scope2.electricity.value} ${factors.scope2.electricity.unit}`,
      emissions: footprint.scope2Tonnes,
      source: factors.scope2.electricity.source,
      quality: factors.scope2.electricity.dataQuality,
    },
    ...(Object.keys(factors.scope3) as PurchaseCategoryKey[]).map((key) => ({
      scope: "Scope 3",
      label: factors.scope3[key].label,
      activity: formatLakhs(footprint.scope3ByCategorySpend[key]),
      factorValue: `${factors.scope3[key].value} ${factors.scope3[key].unit}`,
      emissions: footprint.scope3ByCategoryTonnes[key],
      source: factors.scope3[key].source,
      quality: factors.scope3[key].dataQuality,
    })),
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Supplier Emissions Report"
      className="print-only-report fixed inset-0 z-50 overflow-y-auto bg-black/75 p-4 backdrop-blur-sm sm:p-8"
    >
      {/* Top Action Bar (hidden when printing) */}
      <div className="no-print mx-auto mb-4 flex max-w-4xl flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium text-[#C8EBD4]">
          Supplier-Ready Emissions Summary · Print Preview
        </p>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl bg-[#4ADE80] px-4 py-2 text-sm font-semibold text-[#052113] transition-colors hover:bg-[#65E897]"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Print / Save PDF</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report preview"
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#2C523E] bg-[#0F1F18] px-3.5 py-2 text-sm font-medium text-[#EAF5EE] transition-colors hover:border-[#4ADE80]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            <span>Close</span>
          </button>
        </div>
      </div>

      {/* Crisp Print-Friendly White Document Sheet */}
      <div className="print-sheet mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl sm:p-10">
        {/* Document Header */}
        <div className="flex flex-col justify-between gap-4 border-b-2 border-emerald-900 pb-6 sm:flex-row sm:items-start">
          <div>
            <div className="flex items-center gap-2 text-emerald-900">
              <Leaf className="h-5 w-5" aria-hidden="true" />
              <span className="font-display text-lg font-bold tracking-tight">CarbonLite</span>
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
              Supplier GHG Emissions Disclosure
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Prepared for buyer supply-chain emissions reporting
            </p>
          </div>
          <div className="text-left text-xs text-slate-600 sm:text-right">
            <p className="font-semibold text-slate-900">Generated on {generatedDate}</p>
            <p className="mt-0.5">Standard: GHG Protocol Corporate Accounting</p>
            <p className="mt-0.5">Units: Metric tonnes CO2e (tCO2e)</p>
          </div>
        </div>

        {/* Editable Company Name & Period */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600">
              Company Name
            </span>
            <input
              type="text"
              value={data.companyName}
              onChange={(e) => onUpdateMeta({ companyName: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-emerald-700 print:border-0 print:bg-transparent print:p-0 print:text-base"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600">
              Reporting Period
            </span>
            <input
              type="text"
              value={data.reportingPeriod}
              onChange={(e) => onUpdateMeta({ reportingPeriod: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-emerald-700 print:border-0 print:bg-transparent print:p-0 print:text-base"
            />
          </label>
        </div>

        {/* Scope 1 / 2 / 3 Totals Summary */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-emerald-900/20 bg-emerald-50 p-4">
            <p className="text-xs font-semibold text-emerald-900">Total Footprint</p>
            <p className="mt-1 font-mono text-2xl font-bold text-emerald-950 tabular-nums">
              {formatNumber(footprint.totalTonnes, 2)}
            </p>
            <p className="text-xs text-emerald-800">tCO2e / year</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold text-slate-600">Scope 1 (Direct)</p>
            <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {formatNumber(footprint.scope1Tonnes, 2)}
            </p>
            <p className="text-xs text-slate-500">tCO2e · Fuel</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold text-slate-600">Scope 2 (Power)</p>
            <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {formatNumber(footprint.scope2Tonnes, 2)}
            </p>
            <p className="text-xs text-slate-500">tCO2e · Electricity</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold text-slate-600">Scope 3 (Supply)</p>
            <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {formatNumber(footprint.scope3Tonnes, 2)}
            </p>
            <p className="text-xs text-slate-500">tCO2e · Purchases</p>
          </div>
        </div>

        <p className="mt-3 text-xs text-slate-600 tabular-nums">
          Purchase intensity:{" "}
          <strong className="font-mono text-slate-900">
            {formatNumber(footprint.intensityPerLakh, 2)} tCO2e per ₹ lakh
          </strong>{" "}
          of annual procurement ({formatLakhs(footprint.totalPurchasesInr)} total spend).
        </p>

        {/* Full Emission Factors & Data Quality Table */}
        <div className="mt-7">
          <h2 className="font-display text-base font-bold text-slate-900">
            Activity Data, Emission Factors & Data Quality
          </h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-y border-slate-300 bg-slate-100 text-slate-700">
                  <th className="py-2.5 pl-2 pr-2 font-semibold">Scope</th>
                  <th className="py-2.5 px-2 font-semibold">Source / Category</th>
                  <th className="py-2.5 px-2 text-right font-semibold">Activity</th>
                  <th className="py-2.5 px-2 text-right font-semibold">Factor</th>
                  <th className="py-2.5 px-2 text-right font-semibold">tCO2e</th>
                  <th className="py-2.5 px-2 font-semibold">Source Note</th>
                  <th className="py-2.5 pl-2 pr-2 text-center font-semibold">Data Quality</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {factorRows.map((row) => (
                  <tr key={`${row.scope}-${row.label}`}>
                    <td className="py-2.5 pl-2 pr-2 font-medium text-slate-700 whitespace-nowrap">
                      {row.scope}
                    </td>
                    <td className="py-2.5 px-2 font-medium text-slate-900">{row.label}</td>
                    <td className="py-2.5 px-2 text-right font-mono text-slate-800 tabular-nums whitespace-nowrap">
                      {row.activity}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                      {row.factorValue}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatNumber(row.emissions, 2)}
                    </td>
                    <td className="py-2.5 px-2 text-slate-600">{row.source}</td>
                    <td className="py-2.5 pl-2 pr-2 text-center whitespace-nowrap">
                      <span
                        className={`inline-block rounded px-2 py-0.5 text-[11px] font-semibold ${
                          row.quality === "Actual"
                            ? "bg-emerald-100 text-emerald-900"
                            : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        {row.quality}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-400 bg-slate-50 font-semibold text-slate-900">
                  <td colSpan={4} className="py-2.5 pl-2 pr-2">
                    Total Annual Emissions (Scope 1 + 2 + 3)
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    {formatNumber(footprint.totalTonnes, 2)}
                  </td>
                  <td colSpan={2} className="py-2.5 pl-2 pr-2 text-slate-600 font-normal">
                    tCO2e
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* Methodology Note */}
        <div className="mt-7 border-t border-slate-200 pt-4 text-xs leading-relaxed text-slate-600">
          <p className="font-semibold text-slate-900">Methodology & Assurance Note</p>
          <p className="mt-1">
            This report follows the <strong>GHG Protocol Corporate Accounting and Reporting Standard</strong> scope structure (Scope 1 direct fuel combustion, Scope 2 purchased grid electricity, and Scope 3 upstream purchased goods &amp; logistics). Electricity and fuel entries are tagged <em>Actual</em> where derived from monthly utility bills and fuel invoices; procurement categories are tagged <em>Estimated</em> based on spend-based average emission factors for India.
          </p>
          <p className="mt-2 text-[11px] text-slate-500">
            Estimates based on average emission factors and stated assumptions.
          </p>
        </div>
      </div>
    </div>
  );
}
