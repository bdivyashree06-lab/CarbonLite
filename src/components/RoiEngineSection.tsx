import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { IndianRupee, TrendingDown } from "lucide-react";
import {
  PaybackTier,
  RoiSummary,
  formatInr,
  formatLakhs,
  formatNumber,
} from "../utils/calculations";

interface RoiEngineSectionProps {
  roi: RoiSummary;
  hasData: boolean;
}

const BADGE_STYLES: Record<PaybackTier, string> = {
  fast: "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30",
  good: "bg-lime-500/15 text-lime-300 ring-1 ring-lime-500/30",
  medium: "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30",
  long: "bg-orange-500/15 text-orange-300 ring-1 ring-orange-500/30",
  na: "bg-[#1A3327] text-[#8EB39D] ring-1 ring-[#264737]",
};

const BAR_COLORS: Record<PaybackTier, string> = {
  fast: "#4ADE80",
  good: "#84CC16",
  medium: "#F59E0B",
  long: "#FB923C",
  na: "#335443",
};

interface SavingsTooltipProps {
  active?: boolean;
  payload?: Array<{
    value: number;
    payload: { title: string; paybackLabel: string; co2: number };
  }>;
}

function SavingsTooltip({ active, payload }: SavingsTooltipProps) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  return (
    <div className="rounded-xl border border-[#244434] bg-[#0B1912] px-3.5 py-2.5 shadow-xl">
      <p className="text-xs font-semibold text-[#EAF5EE]">{item.payload.title}</p>
      <p className="mt-1 font-mono text-sm font-semibold text-[#4ADE80] tabular-nums">
        {formatInr(item.value)} / yr
      </p>
      <p className="mt-0.5 font-mono text-xs text-[#96B8A4] tabular-nums">
        {formatNumber(item.payload.co2, 2)} tCO2e · {item.payload.paybackLabel}
      </p>
    </div>
  );
}

export function RoiEngineSection({ roi, hasData }: RoiEngineSectionProps) {
  const [aiExplanations, setAiExplanations] = useState<Record<string, string>>({});

  // Request one-sentence plain-English explanations from server-side Gemini endpoint
  // with a strict 5-second timeout and silent fallback to deterministic templates.
  const signature = roi.recommendations
    .map(
      (r) =>
        `${r.id}:${Math.round(r.capexInr)}:${Math.round(r.annualSavingsInr)}:${
          r.paybackMonths?.toFixed(1) ?? "na"
        }:${r.co2SavedTonnes.toFixed(2)}`
    )
    .join("|");

  useEffect(() => {
    if (!hasData || roi.totalAnnualSavingsInr <= 0) {
      setAiExplanations({});
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    const debounce = window.setTimeout(async () => {
      try {
        const res = await fetch("/api/explain-roi", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            recommendations: roi.recommendations.map((r) => ({
              id: r.id,
              title: r.title,
              capexInr: r.capexInr,
              annualSavingsInr: r.annualSavingsInr,
              paybackMonths: r.paybackMonths,
              co2SavedTonnes: r.co2SavedTonnes,
              detailMetric: r.detailMetric,
            })),
          }),
        });

        if (!res.ok) return;
        const json = (await res.json()) as { explanations?: Record<string, string> };
        if (json?.explanations && typeof json.explanations === "object") {
          setAiExplanations(json.explanations);
        }
      } catch {
        // Silent fallback to deterministic template explanations so app stays 100% offline-capable
      } finally {
        window.clearTimeout(timer);
      }
    }, 450);

    return () => {
      window.clearTimeout(debounce);
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [signature, hasData, roi.totalAnnualSavingsInr]);

  const chartData = roi.recommendations.map((rec) => ({
    shortName: rec.title
      .replace(" Lighting Retrofit", "")
      .replace(" Plant", "")
      .replace(" Switch", "")
      .replace("Diesel to PNG / LPG", "Diesel → Gas"),
    title: rec.title,
    annualSavings: Math.round(rec.annualSavingsInr),
    co2: rec.co2SavedTonnes,
    tier: rec.paybackTier,
    paybackLabel:
      rec.paybackMonths !== null ? `${rec.paybackMonths.toFixed(1)} mo payback` : "No data",
  }));

  return (
    <section id="roi-engine" className="scroll-mt-24 space-y-6">
      <div>
        <p className="text-xs font-medium text-[#7AD699]">Step 3 · Financial Payback</p>
        <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#EAF5EE] sm:text-3xl">
          ROI Reduction Engine
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-[#96B8A4]">
          Every rupee and emission number is calculated deterministically in code and ranked by fastest payback first.
        </p>
      </div>

      {/* Summary Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#4ADE80]/30 bg-gradient-to-r from-[#122D1F] via-[#10261B] to-[#0F1F18] p-6 shadow-lg shadow-black/20 md:flex-row md:items-center">
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#4ADE80]/15 text-[#4ADE80]">
            <TrendingDown className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-medium text-[#86EFAC]">Combined Decarbonization Impact</p>
            <p className="mt-1 font-display text-lg font-semibold leading-snug text-[#EAF5EE] sm:text-xl">
              Doing all four saves{" "}
              <span className="font-mono text-[#4ADE80] tabular-nums">
                {formatInr(roi.totalAnnualSavingsInr)}
              </span>{" "}
              per year and{" "}
              <span className="font-mono text-[#4ADE80] tabular-nums">
                {formatNumber(roi.totalCo2SavedTonnes, 1)} tCO2e
              </span>{" "}
              <span className="text-[#C8EBD4]">
                ({formatNumber(roi.footprintReductionPercent, 1)}% of your footprint).
              </span>
            </p>
          </div>
        </div>
        <div className="shrink-0 text-left md:text-right">
          <p className="text-xs text-[#8EB39D]">Total Estimated Capex</p>
          <p className="mt-0.5 font-mono text-lg font-semibold text-[#EAF5EE] tabular-nums">
            {formatLakhs(roi.totalCapexInr)}
          </p>
        </div>
      </div>

      {/* Ranked Recommendation Cards */}
      <div className="grid gap-5 md:grid-cols-2">
        {roi.recommendations.map((rec, index) => {
          const explanation = aiExplanations[rec.id] || rec.templateExplanation;
          return (
            <article
              key={rec.id}
              className="flex flex-col justify-between rounded-2xl border border-[#1E3A2C] bg-[#0F1F18] p-6 shadow-md shadow-black/20 transition-colors hover:border-[#2C5641]"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#7DA18B]">
                      Rank #{index + 1} · {rec.categoryLabel}
                    </p>
                    <h3 className="mt-1 font-display text-xl font-semibold text-[#EAF5EE]">
                      {rec.title}
                    </h3>
                  </div>

                  <span
                    className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold tabular-nums ${
                      BADGE_STYLES[rec.paybackTier]
                    }`}
                  >
                    {rec.paybackMonths !== null
                      ? `${rec.paybackMonths.toFixed(1)} mo · ${rec.paybackBadgeLabel}`
                      : rec.paybackBadgeLabel}
                  </span>
                </div>

                {/* Key Numbers Row */}
                <div className="mt-5 grid grid-cols-3 gap-3 border-y border-[#1A3327] py-4">
                  <div>
                    <p className="text-xs text-[#7DA18B]">Capex</p>
                    <p className="mt-1 font-mono text-sm font-semibold text-[#EAF5EE] tabular-nums sm:text-base">
                      {formatLakhs(rec.capexInr)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#7DA18B]">Annual Savings</p>
                    <p className="mt-1 font-mono text-sm font-semibold text-[#4ADE80] tabular-nums sm:text-base">
                      {formatInr(rec.annualSavingsInr)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#7DA18B]">CO2 Saved / Yr</p>
                    <p className="mt-1 font-mono text-sm font-semibold text-[#EAF5EE] tabular-nums sm:text-base">
                      {formatNumber(rec.co2SavedTonnes, 2)} t
                    </p>
                  </div>
                </div>

                {/* Plain-English One-Sentence Explanation */}
                <p className="mt-4 text-sm leading-relaxed text-[#B2D0BE]">
                  {explanation}
                </p>
              </div>

              <div className="mt-4 text-xs text-[#739882] tabular-nums">
                {rec.energyOrFuelSavedLabel}
              </div>
            </article>
          );
        })}
      </div>

      {/* Bar Chart of Annual Savings */}
      <div className="rounded-2xl border border-[#1E3A2C] bg-[#0F1F18] p-6 shadow-lg shadow-black/20">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-[#EAF5EE]">
              <IndianRupee className="h-4 w-4 text-[#4ADE80]" aria-hidden="true" />
              <span>Annual Cost Savings Comparison</span>
            </h3>
            <p className="mt-0.5 text-xs text-[#7DA18B]">
              Estimated yearly ₹ bill savings ordered by fastest payback
            </p>
          </div>
        </div>

        <div className="mt-5 h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 16, left: 10, bottom: 0 }}
            >
              <CartesianGrid stroke="#1A3327" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="shortName"
                tick={{ fill: "#A3C4B0", fontSize: 12 }}
                axisLine={{ stroke: "#1F3A2D" }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) =>
                  v >= 100000 ? `₹${(v / 100000).toFixed(1)}L` : `₹${Math.round(v / 1000)}k`
                }
                tick={{ fill: "#7DA18B", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<SavingsTooltip />} cursor={{ fill: "rgba(74, 222, 128, 0.06)" }} />
              <Bar dataKey="annualSavings" radius={[8, 8, 0, 0]} maxBarSize={68} animationDuration={650}>
                {chartData.map((entry) => (
                  <Cell key={entry.shortName} fill={BAR_COLORS[entry.tier]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
