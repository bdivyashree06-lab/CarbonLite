import { useState } from "react";
import {
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { ChevronDown, ChevronUp, FileText, RotateCcw, SlidersHorizontal } from "lucide-react";
import {
  EmissionFactorsState,
  FuelKey,
  PurchaseCategoryKey,
  cloneDefaultFactors,
} from "../data/emissionFactors";
import { FootprintResults, formatNumber } from "../utils/calculations";
import { AnimatedNumber } from "./AnimatedNumber";

interface DashboardSectionProps {
  footprint: FootprintResults;
  factors: EmissionFactorsState;
  onUpdateFactors: (next: EmissionFactorsState) => void;
  onOpenReport: () => void;
}

const SCOPE_COLORS = {
  scope1: "#F59E0B",
  scope2: "#4ADE80",
  scope3: "#38BDF8",
};

interface DonutTooltipProps {
  active?: boolean;
  payload?: Array<{
    name: string;
    value: number;
    payload: { share: number; color: string };
  }>;
}

function DonutTooltip({ active, payload }: DonutTooltipProps) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  return (
    <div className="rounded-xl border border-[#244434] bg-[#0B1912] px-3.5 py-2.5 shadow-xl">
      <p className="text-xs font-medium text-[#A3C4B0]">{item.name}</p>
      <p className="mt-0.5 font-mono text-sm font-semibold text-[#EAF5EE] tabular-nums">
        {formatNumber(item.value, 2)} tCO2e
      </p>
      <p className="font-mono text-xs text-[#7DA18B] tabular-nums">
        {formatNumber(item.payload.share, 1)}% of total
      </p>
    </div>
  );
}

interface TrendTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{
    name: string;
    value: number;
    color: string;
  }>;
}

function TrendTooltip({ active, label, payload }: TrendTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-[#244434] bg-[#0B1912] px-3.5 py-2.5 shadow-xl">
      <p className="mb-1.5 text-xs font-semibold text-[#EAF5EE]">{label}</p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.name} className="flex items-center justify-between gap-4 text-xs">
            <span className="text-[#A3C4B0]">{entry.name}</span>
            <span
              className="font-mono font-semibold tabular-nums"
              style={{ color: entry.color }}
            >
              {formatNumber(entry.value, 2)} t
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DashboardSection({
  footprint,
  factors,
  onUpdateFactors,
  onOpenReport,
}: DashboardSectionProps) {
  const [showFactors, setShowFactors] = useState(false);

  const hasData = footprint.totalTonnes > 0;
  const donutData = [
    {
      name: "Scope 1 · Fuel",
      value: Number(footprint.scope1Tonnes.toFixed(2)),
      share: hasData ? (footprint.scope1Tonnes / footprint.totalTonnes) * 100 : 0,
      color: SCOPE_COLORS.scope1,
    },
    {
      name: "Scope 2 · Electricity",
      value: Number(footprint.scope2Tonnes.toFixed(2)),
      share: hasData ? (footprint.scope2Tonnes / footprint.totalTonnes) * 100 : 0,
      color: SCOPE_COLORS.scope2,
    },
    {
      name: "Scope 3 · Purchases",
      value: Number(footprint.scope3Tonnes.toFixed(2)),
      share: hasData ? (footprint.scope3Tonnes / footprint.totalTonnes) * 100 : 0,
      color: SCOPE_COLORS.scope3,
    },
  ].filter((d) => d.value > 0);

  const updateFuelFactor = (key: FuelKey, raw: string) => {
    const val = Math.max(0, Number(raw) || 0);
    onUpdateFactors({
      ...factors,
      scope1: {
        ...factors.scope1,
        [key]: { ...factors.scope1[key], value: val },
      },
    });
  };

  const updateElecFactor = (raw: string) => {
    const val = Math.max(0, Number(raw) || 0);
    onUpdateFactors({
      ...factors,
      scope2: {
        electricity: { ...factors.scope2.electricity, value: val },
      },
    });
  };

  const updatePurchaseFactor = (key: PurchaseCategoryKey, raw: string) => {
    const val = Math.max(0, Number(raw) || 0);
    onUpdateFactors({
      ...factors,
      scope3: {
        ...factors.scope3,
        [key]: { ...factors.scope3[key], value: val },
      },
    });
  };

  return (
    <section id="dashboard" className="scroll-mt-24 space-y-6">
      {/* Section Heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-[#7AD699]">Step 2 · Live Inventory</p>
          <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#EAF5EE] sm:text-3xl">
            Footprint Dashboard
          </h2>
        </div>

        <button
          type="button"
          onClick={onOpenReport}
          className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 self-start whitespace-nowrap rounded-xl border border-[#2A4D3B] bg-[#13261E] px-4 py-2 text-sm font-medium text-[#C8EBD4] transition-colors hover:border-[#4ADE80] hover:text-[#4ADE80] sm:self-auto"
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          <span>Open Supplier Report</span>
        </button>
      </div>

      {/* Primary Total Hero Strip + 4-Column Breakdown */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-2xl border border-[#1E3A2C] bg-[#0F1F18] p-6 shadow-lg shadow-black/20 lg:col-span-5">
          <div>
            <p className="text-sm font-medium text-[#96B8A4]">
              Total Annual Carbon Footprint
            </p>
            <div className="mt-3 flex items-baseline gap-2.5">
              <AnimatedNumber
                value={footprint.totalTonnes}
                decimals={2}
                className="font-mono text-4xl font-semibold tracking-tight text-[#4ADE80] sm:text-5xl"
              />
              <span className="font-mono text-lg font-medium text-[#A3C4B0]">
                tCO2e
              </span>
            </div>
            <p className="mt-2 text-sm text-[#7DA18B]">
              {hasData
                ? "Calculated live across Scope 1, 2, and 3 activity records."
                : "Enter factory bills above or click Load Demo Factory to see your footprint."}
            </p>
          </div>

          <div className="mt-6 flex items-end justify-between border-t border-[#1A3327] pt-5">
            <div>
              <p className="text-xs font-medium text-[#7DA18B]">
                Carbon Intensity (Purchases)
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#EAF5EE] tabular-nums">
                <AnimatedNumber value={footprint.intensityPerLakh} decimals={2} />{" "}
                <span className="text-xs font-normal text-[#8EB39D]">
                  tCO2e / ₹ lakh
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Scope 1 / 2 / 3 Summary Tiles */}
        <div className="grid gap-4 sm:grid-cols-3 lg:col-span-7">
          <div className="flex flex-col justify-between rounded-2xl border border-[#1E3A2C] bg-[#0F1F18] p-5 shadow-md shadow-black/15">
            <div>
              <p className="text-xs font-medium text-[#F59E0B]">Scope 1 · Direct Fuel</p>
              <p className="mt-3 font-mono text-3xl font-semibold text-[#EAF5EE] tabular-nums">
                <AnimatedNumber value={footprint.scope1Tonnes} decimals={2} />
              </p>
              <p className="mt-0.5 font-mono text-xs text-[#7DA18B]">tCO2e / year</p>
            </div>
            <div className="mt-5 border-t border-[#1A3327] pt-3 text-xs text-[#96B8A4] tabular-nums">
              {hasData
                ? `${formatNumber((footprint.scope1Tonnes / footprint.totalTonnes) * 100, 1)}% of total`
                : "Diesel, Petrol & LPG"}
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-[#1E3A2C] bg-[#0F1F18] p-5 shadow-md shadow-black/15">
            <div>
              <p className="text-xs font-medium text-[#4ADE80]">Scope 2 · Electricity</p>
              <p className="mt-3 font-mono text-3xl font-semibold text-[#EAF5EE] tabular-nums">
                <AnimatedNumber value={footprint.scope2Tonnes} decimals={2} />
              </p>
              <p className="mt-0.5 font-mono text-xs text-[#7DA18B]">tCO2e / year</p>
            </div>
            <div className="mt-5 border-t border-[#1A3327] pt-3 text-xs text-[#96B8A4] tabular-nums">
              {hasData
                ? `${formatNumber((footprint.scope2Tonnes / footprint.totalTonnes) * 100, 1)}% of total`
                : "India grid average"}
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-[#1E3A2C] bg-[#0F1F18] p-5 shadow-md shadow-black/15">
            <div>
              <p className="text-xs font-medium text-[#38BDF8]">Scope 3 · Purchases</p>
              <p className="mt-3 font-mono text-3xl font-semibold text-[#EAF5EE] tabular-nums">
                <AnimatedNumber value={footprint.scope3Tonnes} decimals={2} />
              </p>
              <p className="mt-0.5 font-mono text-xs text-[#7DA18B]">tCO2e / year</p>
            </div>
            <div className="mt-5 border-t border-[#1A3327] pt-3 text-xs text-[#96B8A4] tabular-nums">
              {hasData
                ? `${formatNumber((footprint.scope3Tonnes / footprint.totalTonnes) * 100, 1)}% of total`
                : "Spend-based materials"}
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row: Donut + Monthly Trend */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Donut Chart by Scope */}
        <div className="rounded-2xl border border-[#1E3A2C] bg-[#0F1F18] p-6 shadow-lg shadow-black/20 lg:col-span-5">
          <h3 className="font-display text-lg font-semibold text-[#EAF5EE]">
            Emissions by Scope
          </h3>
          <p className="mt-0.5 text-xs text-[#7DA18B]">
            Share of total tCO2e across GHG Protocol scopes
          </p>

          {hasData ? (
            <>
              <div className="mt-4 h-[230px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={92}
                      paddingAngle={3}
                      stroke="none"
                      animationDuration={600}
                    >
                      {donutData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<DonutTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 space-y-2 border-t border-[#1A3327] pt-3.5 text-sm">
                {donutData.map((item) => (
                  <div key={item.name} className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-[#B8D4C3]">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-sm"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <span>{item.name}</span>
                    </span>
                    <span className="font-mono text-xs text-[#EAF5EE] tabular-nums">
                      {formatNumber(item.value, 2)} t ({formatNumber(item.share, 1)}%)
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex h-[260px] items-center justify-center text-center text-sm text-[#6E947E]">
              Load demo data or enter electricity, fuel, or purchase values to render the scope breakdown.
            </div>
          )}
        </div>

        {/* Monthly Trend Line (Scope 1 + 2) */}
        <div className="rounded-2xl border border-[#1E3A2C] bg-[#0F1F18] p-6 shadow-lg shadow-black/20 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#EAF5EE]">
                Monthly Trend (Scope 1 + 2)
              </h3>
              <p className="mt-0.5 text-xs text-[#7DA18B]">
                Direct fuel combustion and grid electricity emissions (tCO2e)
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#A3C4B0]">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-[#4ADE80]" aria-hidden="true" />
                Combined
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-[#F59E0B]" aria-hidden="true" />
                Scope 1
              </span>
            </div>
          </div>

          <div className="mt-5 h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={footprint.monthlyTrend}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid stroke="#1A3327" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fill: "#7DA18B", fontSize: 12 }}
                  axisLine={{ stroke: "#1F3A2D" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#7DA18B", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<TrendTooltip />} />
                <Line
                  type="monotone"
                  dataKey="totalTonnes"
                  name="Scope 1 + 2"
                  stroke="#4ADE80"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: "#4ADE80", strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: "#86EFAC" }}
                  animationDuration={650}
                />
                <Line
                  type="monotone"
                  dataKey="scope1Tonnes"
                  name="Scope 1 (Fuel)"
                  stroke="#F59E0B"
                  strokeWidth={1.75}
                  strokeDasharray="4 4"
                  dot={false}
                  activeDot={{ r: 4, fill: "#F59E0B" }}
                  animationDuration={650}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top-3 Emission Sources + Editable Emission Factors */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#1E3A2C] bg-[#0F1F18] p-6 shadow-lg shadow-black/20 lg:col-span-7">
          <h3 className="font-display text-lg font-semibold text-[#EAF5EE]">
            Top 3 Emission Sources
          </h3>
          <p className="mt-0.5 text-xs text-[#7DA18B]">
            Biggest contributors to target first for buyer decarbonization goals
          </p>

          {footprint.top3Sources.length > 0 ? (
            <div className="mt-5 divide-y divide-[#1A3327]">
              {footprint.top3Sources.map((src, index) => {
                const barColor =
                  src.scope === 1
                    ? "#F59E0B"
                    : src.scope === 2
                    ? "#4ADE80"
                    : "#38BDF8";
                return (
                  <div key={src.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-mono text-xs font-semibold text-[#7AD699]">
                          0{index + 1}.
                        </span>
                        <span className="font-medium text-[#EAF5EE]">{src.label}</span>
                        <span className="text-xs text-[#7DA18B]">
                          Scope {src.scope} · {src.activitySummary}
                        </span>
                      </div>
                      <span className="font-mono text-sm font-semibold text-[#EAF5EE] tabular-nums">
                        {formatNumber(src.tonnesCo2e, 2)} tCO2e{" "}
                        <span className="text-xs font-normal text-[#7DA18B]">
                          ({formatNumber(src.sharePercent, 1)}%)
                        </span>
                      </span>
                    </div>
                    <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#0A1610]">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(100, Math.max(2, src.sharePercent))}%`,
                          backgroundColor: barColor,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="mt-6 text-sm text-[#6E947E]">
              No emissions recorded yet. Your top three sources will appear automatically once you add data.
            </p>
          )}
        </div>

        {/* Editable Emission Factors Panel */}
        <div className="rounded-2xl border border-[#1E3A2C] bg-[#0F1F18] p-6 shadow-lg shadow-black/20 lg:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-[#EAF5EE]">
                <SlidersHorizontal className="h-4 w-4 text-[#4ADE80]" aria-hidden="true" />
                <span>Emission Factors</span>
              </h3>
              <p className="mt-0.5 text-xs text-[#7DA18B]">
                All Scope 1, 2 & 3 constants in one editable reference table.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowFactors((prev) => !prev)}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#244434] px-2.5 py-1.5 text-xs font-medium text-[#AEE8C0] transition-colors hover:border-[#4ADE80]"
            >
              <span>{showFactors ? "Hide" : "Edit"}</span>
              {showFactors ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          {!showFactors ? (
            <div className="mt-4 divide-y divide-[#1A3327] text-xs">
              <div className="flex justify-between py-2">
                <span className="text-[#96B8A4]">India Grid Electricity (Scope 2)</span>
                <span className="font-mono text-[#EAF5EE] tabular-nums">
                  {factors.scope2.electricity.value} kgCO2e/kWh
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-[#96B8A4]">Diesel / Petrol / LPG (Scope 1)</span>
                <span className="font-mono text-[#EAF5EE] tabular-nums">
                  {factors.scope1.diesel.value} / {factors.scope1.petrol.value} /{" "}
                  {factors.scope1.lpg.value} kg/L
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-[#96B8A4]">Steel / Aluminium (Scope 3)</span>
                <span className="font-mono text-[#EAF5EE] tabular-nums">
                  {factors.scope3.steel.value} / {factors.scope3.aluminium.value} kg/₹
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-[#96B8A4]">Plastics / Paper / Paint / Logistics</span>
                <span className="font-mono text-[#EAF5EE] tabular-nums">
                  {factors.scope3.plastics.value} – {factors.scope3.paper_packaging.value} kg/₹
                </span>
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="mb-1 block text-[#8EB39D]">Electricity (kg/kWh)</span>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={factors.scope2.electricity.value}
                    onChange={(e) => updateElecFactor(e.target.value)}
                    className="w-full rounded-lg border border-[#1F3A2D] bg-[#09150F] px-2.5 py-1.5 font-mono text-[#EAF5EE] tabular-nums outline-none focus:border-[#4ADE80]"
                  />
                </label>
                {(["diesel", "petrol", "lpg"] as FuelKey[]).map((key) => (
                  <label key={key} className="block">
                    <span className="mb-1 block text-[#8EB39D]">
                      {key === "lpg" ? "LPG" : key.charAt(0).toUpperCase() + key.slice(1)} (kg/L)
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min={0}
                      value={factors.scope1[key].value}
                      onChange={(e) => updateFuelFactor(key, e.target.value)}
                      className="w-full rounded-lg border border-[#1F3A2D] bg-[#09150F] px-2.5 py-1.5 font-mono text-[#EAF5EE] tabular-nums outline-none focus:border-[#4ADE80]"
                    />
                  </label>
                ))}
                {(Object.keys(factors.scope3) as PurchaseCategoryKey[]).map((key) => (
                  <label key={key} className="block">
                    <span className="mb-1 block truncate text-[#8EB39D]">
                      {factors.scope3[key].label} (kg/₹)
                    </span>
                    <input
                      type="number"
                      step="0.001"
                      min={0}
                      value={factors.scope3[key].value}
                      onChange={(e) => updatePurchaseFactor(key, e.target.value)}
                      className="w-full rounded-lg border border-[#1F3A2D] bg-[#09150F] px-2.5 py-1.5 font-mono text-[#EAF5EE] tabular-nums outline-none focus:border-[#4ADE80]"
                    />
                  </label>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onUpdateFactors(cloneDefaultFactors())}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#7AD699] hover:text-[#4ADE80]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset to defaults</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
