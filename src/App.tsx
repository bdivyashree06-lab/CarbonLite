/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo, useState } from "react";
import { ArrowDown, FileText, Leaf, Sparkles } from "lucide-react";
import {
  DEMO_FACTORY_DATA,
  EMPTY_FACTORY_DATA,
  EmissionFactorsState,
  FactoryData,
  cloneDefaultFactors,
} from "./data/emissionFactors";
import { calculateFootprint, calculateRoi } from "./utils/calculations";
import { Header } from "./components/Header";
import { DataInputSection } from "./components/DataInputSection";
import { DashboardSection } from "./components/DashboardSection";
import { RoiEngineSection } from "./components/RoiEngineSection";
import { SupplierReportModal } from "./components/SupplierReportModal";

export default function App() {
  const [factoryData, setFactoryData] = useState<FactoryData>(() => ({
    ...DEMO_FACTORY_DATA,
    electricity: {
      ...DEMO_FACTORY_DATA.electricity,
      monthlyKwh: [...DEMO_FACTORY_DATA.electricity.monthlyKwh],
    },
    fuel: {
      diesel: { ...DEMO_FACTORY_DATA.fuel.diesel, litres: [...DEMO_FACTORY_DATA.fuel.diesel.litres] },
      petrol: { ...DEMO_FACTORY_DATA.fuel.petrol, litres: [...DEMO_FACTORY_DATA.fuel.petrol.litres] },
      lpg: { ...DEMO_FACTORY_DATA.fuel.lpg, litres: [...DEMO_FACTORY_DATA.fuel.lpg.litres] },
    },
    purchases: DEMO_FACTORY_DATA.purchases.map((row) => ({ ...row })),
  }));
  const [factors, setFactors] = useState<EmissionFactorsState>(() => cloneDefaultFactors());
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isDemoLoaded, setIsDemoLoaded] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  const footprint = useMemo(
    () => calculateFootprint(factoryData, factors),
    [factoryData, factors]
  );

  const roi = useMemo(
    () => calculateRoi(factoryData, factors, footprint),
    [factoryData, factors, footprint]
  );

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const handleLoadDemo = () => {
    setFactoryData({
      ...DEMO_FACTORY_DATA,
      electricity: {
        ...DEMO_FACTORY_DATA.electricity,
        monthlyKwh: [...DEMO_FACTORY_DATA.electricity.monthlyKwh],
      },
      fuel: {
        diesel: { ...DEMO_FACTORY_DATA.fuel.diesel, litres: [...DEMO_FACTORY_DATA.fuel.diesel.litres] },
        petrol: { ...DEMO_FACTORY_DATA.fuel.petrol, litres: [...DEMO_FACTORY_DATA.fuel.petrol.litres] },
        lpg: { ...DEMO_FACTORY_DATA.fuel.lpg, litres: [...DEMO_FACTORY_DATA.fuel.lpg.litres] },
      },
      purchases: DEMO_FACTORY_DATA.purchases.map((row) => ({ ...row })),
    });
    setIsDemoLoaded(true);
    showNotice("Demo factory loaded: Kaveri Precision Fabricators (120,000 kWh, ₹40 lakh spend).");
  };

  const handleReset = () => {
    setFactoryData({
      ...EMPTY_FACTORY_DATA,
      electricity: {
        ...EMPTY_FACTORY_DATA.electricity,
        monthlyKwh: Array(12).fill(0),
      },
      fuel: {
        diesel: { ...EMPTY_FACTORY_DATA.fuel.diesel, litres: Array(12).fill(0) },
        petrol: { ...EMPTY_FACTORY_DATA.fuel.petrol, litres: Array(12).fill(0) },
        lpg: { ...EMPTY_FACTORY_DATA.fuel.lpg, litres: Array(12).fill(0) },
      },
      purchases: [{ id: "row-1", category: "steel", description: "", spendInr: 0 }],
    });
    setIsDemoLoaded(false);
    showNotice("All inputs cleared. Enter your factory bills to calculate live.");
  };

  const handleDataChange = (next: FactoryData) => {
    setFactoryData(next);
    setIsDemoLoaded(false);
  };

  const handleUpdateMeta = (patch: { companyName?: string; reportingPeriod?: string }) => {
    setFactoryData((prev) => ({
      ...prev,
      ...(patch.companyName !== undefined ? { companyName: patch.companyName } : {}),
      ...(patch.reportingPeriod !== undefined ? { reportingPeriod: patch.reportingPeriod } : {}),
    }));
  };

  return (
    <div id="top" className="min-h-screen bg-[#08120D] text-[#EAF5EE]">
      <Header onOpenReport={() => setIsReportOpen(true)} />

      {/* Main Content */}
      <main className="no-print mx-auto max-w-6xl space-y-12 px-4 pb-16 pt-10 sm:px-6 sm:pt-12">
        {/* Compact Hero Intro */}
        <section className="flex flex-col justify-between gap-6 border-b border-[#193024] pb-10 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#EAF5EE] [text-wrap:balance] sm:text-5xl">
              Buyer-ready carbon reporting for Indian factories.
            </h1>
            <p className="mt-3 text-base leading-relaxed text-[#9ABBA8]">
              Turn monthly electricity bills, fuel logs, and purchase records into a GHG Protocol supplier report and rank the energy upgrades that pay back fastest.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleLoadDemo}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl bg-[#4ADE80] px-5 py-2.5 text-sm font-semibold text-[#052113] shadow-sm shadow-[#4ADE80]/20 transition-all hover:bg-[#65E897]"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Load Demo Factory</span>
            </button>
            <a
              href="#dashboard"
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl border border-[#244434] bg-[#0F1F18] px-4 py-2.5 text-sm font-medium text-[#C8EBD4] transition-colors hover:border-[#4ADE80] hover:text-[#4ADE80]"
            >
              <span>View Dashboard</span>
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </section>

        {/* Quiet inline confirmation notice when demo loaded / cleared */}
        {notice ? (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl border border-[#4ADE80]/30 bg-[#122D1F] px-4 py-2.5 text-sm text-[#C8EBD4]"
          >
            {notice}
          </div>
        ) : null}

        {/* Feature 1: Data Input */}
        <DataInputSection
          data={factoryData}
          footprint={footprint}
          onChange={handleDataChange}
          onLoadDemo={handleLoadDemo}
          onReset={handleReset}
          isDemoLoaded={isDemoLoaded}
        />

        {/* Feature 2: Footprint Dashboard */}
        <DashboardSection
          footprint={footprint}
          factors={factors}
          onUpdateFactors={setFactors}
          onOpenReport={() => setIsReportOpen(true)}
        />

        {/* Feature 3: ROI Engine */}
        <RoiEngineSection roi={roi} hasData={footprint.totalTonnes > 0} />

        {/* Bottom Callout for Supplier Report */}
        <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#1E3A2C] bg-[#0F1F18] p-6 sm:flex-row sm:items-center sm:p-7">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#EAF5EE]">
              Ready to send this to your buyer?
            </h2>
            <p className="mt-1 text-sm text-[#96B8A4]">
              Open the print-friendly disclosure sheet with your Scope 1, 2, and 3 totals and emission factor notes.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsReportOpen(true)}
            className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl bg-[#4ADE80] px-5 py-2.5 text-sm font-semibold text-[#052113] transition-colors hover:bg-[#65E897]"
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            <span>Generate Supplier Report</span>
          </button>
        </section>
      </main>

      {/* Footer */}
      <footer className="no-print border-t border-[#182E22] bg-[#060E0A]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 py-6 text-xs text-[#739882] sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-2 text-[#A3C4B0]">
            <Leaf className="h-3.5 w-3.5 text-[#4ADE80]" aria-hidden="true" />
            <span className="font-display font-semibold">CarbonLite</span>
            <span aria-hidden="true" className="text-[#2E5440]">·</span>
            <span>Know your carbon. Keep your buyers.</span>
          </div>
          <p>Estimates based on average emission factors and stated assumptions.</p>
        </div>
      </footer>

      {/* Print-Friendly Supplier Report Modal */}
      <SupplierReportModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        data={factoryData}
        factors={factors}
        footprint={footprint}
        onUpdateMeta={handleUpdateMeta}
      />
    </div>
  );
}
