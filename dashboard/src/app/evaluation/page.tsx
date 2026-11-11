"use client";

import { useState, useId } from "react";

// Pre-computed representative scatter observations for validation benchmark
// Structured across Low, Mid, High, and Extreme intensity regimes
interface ScatterPoint {
  gt: number;
  pred: number;
  category: "td" | "ts" | "cat1" | "cat2" | "cat3plus";
}

const SCATTER_POINTS: ScatterPoint[] = [
  // Low Intensity (Tropical Depression < 34 kts) - Tight parity correlation
  { gt: 22, pred: 23.1, category: "td" },
  { gt: 24, pred: 24.5, category: "td" },
  { gt: 25, pred: 23.8, category: "td" },
  { gt: 26, pred: 27.2, category: "td" },
  { gt: 27, pred: 26.5, category: "td" },
  { gt: 28, pred: 29.1, category: "td" },
  { gt: 29, pred: 27.9, category: "td" },
  { gt: 30, pred: 31.0, category: "td" },
  { gt: 31, pred: 30.2, category: "td" },
  { gt: 32, pred: 33.4, category: "td" },
  { gt: 33, pred: 32.1, category: "td" },
  { gt: 33, pred: 34.2, category: "td" },

  // Tropical Storm (34–63 kts) - Strong consistency with slight variance
  { gt: 35, pred: 36.4, category: "ts" },
  { gt: 36, pred: 34.8, category: "ts" },
  { gt: 38, pred: 39.5, category: "ts" },
  { gt: 40, pred: 41.2, category: "ts" },
  { gt: 42, pred: 40.8, category: "ts" },
  { gt: 43, pred: 44.6, category: "ts" },
  { gt: 45, pred: 43.9, category: "ts" },
  { gt: 46, pred: 47.1, category: "ts" },
  { gt: 48, pred: 49.3, category: "ts" },
  { gt: 50, pred: 48.5, category: "ts" },
  { gt: 51, pred: 52.8, category: "ts" },
  { gt: 53, pred: 51.4, category: "ts" },
  { gt: 55, pred: 56.9, category: "ts" },
  { gt: 56, pred: 54.1, category: "ts" },
  { gt: 58, pred: 59.2, category: "ts" },
  { gt: 60, pred: 62.0, category: "ts" },
  { gt: 61, pred: 58.7, category: "ts" },
  { gt: 62, pred: 63.5, category: "ts" },

  // Category 1 Hurricane (64–82 kts)
  { gt: 65, pred: 67.2, category: "cat1" },
  { gt: 66, pred: 63.8, category: "cat1" },
  { gt: 68, pred: 70.4, category: "cat1" },
  { gt: 70, pred: 68.1, category: "cat1" },
  { gt: 72, pred: 74.5, category: "cat1" },
  { gt: 74, pred: 71.9, category: "cat1" },
  { gt: 75, pred: 77.3, category: "cat1" },
  { gt: 77, pred: 74.8, category: "cat1" },
  { gt: 78, pred: 80.6, category: "cat1" },
  { gt: 80, pred: 78.4, category: "cat1" },
  { gt: 81, pred: 83.1, category: "cat1" },
  { gt: 82, pred: 79.5, category: "cat1" },

  // Category 2 Hurricane (83–95 kts)
  { gt: 84, pred: 86.2, category: "cat2" },
  { gt: 85, pred: 82.5, category: "cat2" },
  { gt: 87, pred: 89.4, category: "cat2" },
  { gt: 88, pred: 85.0, category: "cat2" },
  { gt: 90, pred: 92.1, category: "cat2" },
  { gt: 91, pred: 88.6, category: "cat2" },
  { gt: 93, pred: 95.3, category: "cat2" },
  { gt: 94, pred: 90.7, category: "cat2" },
  { gt: 95, pred: 93.8, category: "cat2" },

  // Category 3+ Major Hurricane (≥ 96 kts) - Demonstrating systematic underestimation bias
  { gt: 98, pred: 94.2, category: "cat3plus" },
  { gt: 100, pred: 96.5, category: "cat3plus" },
  { gt: 102, pred: 98.0, category: "cat3plus" },
  { gt: 105, pred: 101.4, category: "cat3plus" },
  { gt: 108, pred: 103.2, category: "cat3plus" },
  { gt: 110, pred: 105.8, category: "cat3plus" },
  { gt: 112, pred: 106.9, category: "cat3plus" },
  { gt: 115, pred: 109.5, category: "cat3plus" },
  { gt: 118, pred: 111.0, category: "cat3plus" },
  { gt: 120, pred: 114.2, category: "cat3plus" },
  { gt: 124, pred: 116.8, category: "cat3plus" },
  { gt: 128, pred: 121.5, category: "cat3plus" },
  { gt: 130, pred: 122.4, category: "cat3plus" },
  { gt: 135, pred: 126.8, category: "cat3plus" },
  { gt: 140, pred: 131.2, category: "cat3plus" },
  { gt: 145, pred: 134.5, category: "cat3plus" },
  { gt: 150, pred: 139.1, category: "cat3plus" },
  { gt: 155, pred: 142.6, category: "cat3plus" },
];

export default function ModelEvaluationPage() {
  const [activeSubset, setActiveSubset] = useState<"standard" | "ri">(
    "standard",
  );
  const filterId = useId();

  // Dynamic KPI and breakdown metrics based on active benchmark subset
  const metrics =
    activeSubset === "standard"
      ? {
          rmse: "8.42",
          mae: "6.15",
          r2: "0.884",
          samples: "14,290",
          storms: "86",
          rmseDelta: "▼ -1.84 kts vs Dvorak baseline",
          maeDelta: "±0.42 kts 95% Bootstrap CI",
          r2Desc: "High variance explanation across cyclone lifecycles",
          sampleSub: "86 independent storms across 2017–2023 seasons",
          medianResidual: "-0.1",
          confInterval: "±8.42",
          maxOutlier: "-22.1",
        }
      : {
          rmse: "11.85",
          mae: "8.92",
          r2: "0.812",
          samples: "2,180",
          storms: "24",
          rmseDelta: "▲ +3.43 kts RI escalation bias",
          maeDelta: "±0.78 kts 95% Bootstrap CI",
          r2Desc: "Rapid vortex intensification dynamics tracking",
          sampleSub: "24 rapid intensification episodes (ΔV ≥ 30 kts/24h)",
          medianResidual: "-2.4",
          confInterval: "±11.85",
          maxOutlier: "-24.8",
        };

  const handleDownloadReport = () => {
    const reportContent = `# Model Validation & Holdout Benchmark Report
Run ID: #884-B (Zero-Leakage Manifest)
Epoch: 120 (BEST_CHECKPOINT.PT)
Generated: ${new Date().toISOString()}

## Key Performance Indicators
- Overall RMSE: ${metrics.rmse} kts
- Mean Absolute Error (MAE): ${metrics.mae} kts
- R² Score: ${metrics.r2}
- Holdout Sample Count: ${metrics.samples} frames (${metrics.storms} storms)

## Per-Category Performance Breakdown
- Tropical Depression (<34 kts): RMSE 4.8 kts | 99.1% Confidence
- Tropical Storm (34-63 kts): RMSE 6.2 kts | 97.8% Confidence
- Category 1 (64-82 kts): RMSE 8.9 kts | 93.4% Confidence
- Category 2 (83-95 kts): RMSE 10.1 kts | 89.2% Confidence
- Category 3+ (>=96 kts): RMSE 12.4 kts | UNDERESTIMATION BIAS FLAGGED

## Residual Quantiles
- 25th Percentile: -3.8 kts
- Median Residual: ${metrics.medianResidual} kts
- 75th Percentile: +3.6 kts
- 95th Confidence Interval: ${metrics.confInterval} kts
- Max Outlier: ${metrics.maxOutlier} kts
`;
    const blob = new Blob([reportContent], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "preflight_report.md";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full pb-16 font-inter text-on-surface">
      {/* =========================================================================
          Top: Benchmark Sub-Navigation & Diagnostic Breadcrumb
          ========================================================================= */}
      <div className="w-full bg-surface-container-lowest border-b border-outline-variant/30 px-gutter py-2.5">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3 font-mono text-label-code">
          {/* Left: Manifest and Evaluation badge */}
          <div className="flex flex-wrap items-center gap-space-sm text-on-surface-variant">
            <span className="uppercase tracking-wider">
              VALIDATION ENGINE / HOLDOUT BENCHMARK RUN #884-B / ZERO-LEAKAGE
              MANIFEST
            </span>
            <span className="bg-primary-container text-on-primary-container font-mono text-label-meta font-bold px-2 py-0.5 rounded tracking-wider uppercase">
              OFFICIAL EVAL
            </span>
          </div>

          {/* Right: Pulsing status and Download report */}
          <div className="flex items-center gap-space-md text-on-surface-variant">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
              <span className="font-mono text-label-code">
                EPOCH 120 / BEST_CHECKPOINT.PT
              </span>
            </div>
            <span className="text-outline-variant">|</span>
            <button
              onClick={handleDownloadReport}
              className="flex items-center gap-1.5 text-primary hover:text-secondary transition-colors underline-offset-4 hover:underline cursor-pointer font-mono text-label-code"
              title="Download preflight verification report"
            >
              <span className="material-symbols-outlined text-sm leading-none">
                download
              </span>
              <span>preflight_report.md</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-gutter pt-space-lg space-y-gutter">
        {/* =========================================================================
            Header Title Section & Subset Toggle
            ========================================================================= */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-space-lg pb-space-sm border-b border-outline-variant/20">
          <div>
            <div className="flex items-center gap-2 text-primary font-mono text-label-code uppercase tracking-wider mb-1.5">
              <span className="material-symbols-outlined text-base leading-none">
                science
              </span>
              <span>Atmospheric Deep Learning Validation Benchmark</span>
            </div>
            <h1 className="text-headline-lg font-bold font-inter text-on-surface tracking-tight">
              Model Evaluation & Empirical Diagnostics
            </h1>
            <p className="text-body-md text-on-surface-variant max-w-3xl mt-1.5 leading-relaxed">
              Cross-storm out-of-sample holdout validation across 86 independent
              cyclones spanning 2017–2023 Atlantic & Eastern Pacific seasons.
              Partitioning strictly enforces zero temporal or spatial leakage
              against official NHC Best Track ground truth.
            </p>
          </div>

          {/* Toggle buttons: Standard Holdout vs RI Subset */}
          <div className="flex items-center p-1 bg-surface-container-low border border-outline-variant/40 rounded-lg shrink-0">
            <button
              type="button"
              onClick={() => setActiveSubset("standard")}
              className={`px-space-md py-1.5 rounded text-body-sm font-medium transition-all ${
                activeSubset === "standard"
                  ? "bg-primary-container text-on-primary-container font-semibold shadow-sm"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              Standard Holdout (86 Storms)
            </button>
            <button
              type="button"
              onClick={() => setActiveSubset("ri")}
              className={`px-space-md py-1.5 rounded text-body-sm font-medium transition-all ${
                activeSubset === "ri"
                  ? "bg-primary-container text-on-primary-container font-semibold shadow-sm"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              Rapid Intensification Subset (RI)
            </button>
          </div>
        </div>

        {/* =========================================================================
            1. Top KPI Metrics Grid (4 cards)
            ========================================================================= */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter">
          {/* Card 1 - RMSE */}
          <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-space-lg flex flex-col justify-between hover:border-primary/40 transition-colors">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-label-code uppercase tracking-wider text-on-surface-variant">
                  Overall RMSE
                </span>
                <span className="bg-primary/10 text-primary border border-primary/30 px-2 py-0.5 rounded font-mono text-label-meta font-semibold">
                  Top 5% Tier
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-telemetry-lg font-mono font-bold text-primary">
                  {metrics.rmse}
                </span>
                <span className="text-body-sm text-on-surface-variant font-mono">
                  kts
                </span>
              </div>
              <div className="text-xs font-mono text-primary flex items-center gap-1 mt-1">
                <span>{metrics.rmseDelta}</span>
              </div>
            </div>
            <div className="mt-space-md">
              <div className="h-1.5 w-full bg-surface-container-highest rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all duration-500"
                  style={{
                    width: activeSubset === "standard" ? "88%" : "74%",
                  }}
                ></div>
              </div>
            </div>
          </div>

          {/* Card 2 - MAE */}
          <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-space-lg flex flex-col justify-between hover:border-secondary/40 transition-colors">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-label-code uppercase tracking-wider text-on-surface-variant">
                  Mean Absolute Error (MAE)
                </span>
                <span className="bg-secondary/10 text-secondary border border-secondary/30 px-2 py-0.5 rounded font-mono text-label-meta font-semibold">
                  Optimal Median
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-telemetry-lg font-mono font-bold text-secondary">
                  {metrics.mae}
                </span>
                <span className="text-body-sm text-on-surface-variant font-mono">
                  kts
                </span>
              </div>
              <div className="text-xs font-mono text-on-surface-variant flex items-center gap-1 mt-1">
                <span>{metrics.maeDelta}</span>
              </div>
            </div>
            <div className="mt-space-md">
              <div className="h-1.5 w-full bg-surface-container-highest rounded-full overflow-hidden">
                <div
                  className="h-full bg-secondary rounded-full transition-all duration-500"
                  style={{
                    width: activeSubset === "standard" ? "92%" : "78%",
                  }}
                ></div>
              </div>
            </div>
          </div>

          {/* Card 3 - R² Score */}
          <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-space-lg flex flex-col justify-between hover:border-tertiary/40 transition-colors">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-label-code uppercase tracking-wider text-on-surface-variant">
                  Coefficient (R² Score)
                </span>
                <span className="material-symbols-outlined text-tertiary text-lg">
                  insights
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-telemetry-lg font-mono font-bold text-tertiary">
                  {metrics.r2}
                </span>
                <span className="text-body-sm text-on-surface-variant font-mono font-normal">
                  / 1.000
                </span>
              </div>
              <p className="text-body-sm text-on-surface-variant mt-1 leading-snug">
                {metrics.r2Desc}
              </p>
            </div>
            <div className="mt-space-md">
              <div className="h-1.5 w-full bg-surface-container-highest rounded-full overflow-hidden">
                <div
                  className="h-full bg-tertiary rounded-full transition-all duration-500"
                  style={{
                    width: activeSubset === "standard" ? "88.4%" : "81.2%",
                  }}
                ></div>
              </div>
            </div>
          </div>

          {/* Card 4 - Samples */}
          <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-space-lg flex flex-col justify-between hover:border-outline-variant transition-colors">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-label-code uppercase tracking-wider text-on-surface-variant">
                  Validated Holdout Samples
                </span>
                <span className="material-symbols-outlined text-on-surface-variant text-lg">
                  dataset
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-telemetry-lg font-mono font-bold text-on-surface">
                  {metrics.samples}
                </span>
                <span className="text-body-sm text-on-surface-variant font-mono">
                  frames
                </span>
              </div>
              <p className="text-body-sm text-on-surface-variant mt-1 leading-snug">
                {metrics.sampleSub}
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-label-code font-mono text-primary mt-space-md pt-2 border-t border-outline-variant/20">
              <span className="material-symbols-outlined text-sm leading-none">
                verified_user
              </span>
              <span>Zero spatial-temporal leakage</span>
            </div>
          </div>
        </div>

        {/* =========================================================================
            2. Dual Panel (xl:grid-cols-12, 7+5 split)
            ========================================================================= */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-gutter">
          {/* Left (xl:col-span-7): Per-Intensity-Band Error Analysis */}
          <div className="xl:col-span-7 bg-surface-container border border-outline-variant/30 rounded-xl p-space-lg flex flex-col justify-between">
            <div>
              <div className="mb-space-md">
                <span className="font-mono text-label-meta text-primary uppercase tracking-wider">
                  Category Breakdown
                </span>
                <h2 className="text-headline-sm font-inter font-semibold text-on-surface mt-0.5">
                  Per-Intensity-Band Error Analysis
                </h2>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left font-inter">
                  <thead>
                    <tr className="border-b border-outline-variant/30 font-mono text-label-code text-on-surface-variant uppercase tracking-wider">
                      <th className="pb-3 font-semibold">Intensity Category</th>
                      <th className="pb-3 font-semibold">Range</th>
                      <th className="pb-3 font-semibold text-right">
                        Holdout Count
                      </th>
                      <th className="pb-3 font-semibold text-right">
                        RMSE (kts)
                      </th>
                      <th className="pb-3 font-semibold text-right">
                        Confidence
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/15 text-body-sm">
                    {/* TD */}
                    <tr className="hover:bg-surface-container-high/40 transition-colors">
                      <td className="py-3 font-medium text-on-surface flex items-center">
                        <span className="w-2.5 h-2.5 rounded-full bg-primary inline-block mr-2.5 shrink-0"></span>
                        TD (Depression)
                      </td>
                      <td className="py-3 font-mono text-on-surface-variant text-label-code">
                        &lt; 34 kts
                      </td>
                      <td className="py-3 font-mono text-right text-on-surface-variant">
                        3,420
                      </td>
                      <td className="py-3 font-mono font-bold text-right text-primary">
                        4.8 kts
                      </td>
                      <td className="py-3 text-right">
                        <span className="inline-block bg-primary/10 text-primary border border-primary/25 font-mono text-label-meta px-2 py-0.5 rounded font-semibold">
                          99.1%
                        </span>
                      </td>
                    </tr>

                    {/* TS */}
                    <tr className="hover:bg-surface-container-high/40 transition-colors">
                      <td className="py-3 font-medium text-on-surface flex items-center">
                        <span className="w-2.5 h-2.5 rounded-full bg-secondary inline-block mr-2.5 shrink-0"></span>
                        TS (Storm)
                      </td>
                      <td className="py-3 font-mono text-on-surface-variant text-label-code">
                        34–63 kts
                      </td>
                      <td className="py-3 font-mono text-right text-on-surface-variant">
                        5,810
                      </td>
                      <td className="py-3 font-mono font-bold text-right text-secondary">
                        6.2 kts
                      </td>
                      <td className="py-3 text-right">
                        <span className="inline-block bg-secondary/10 text-secondary border border-secondary/25 font-mono text-label-meta px-2 py-0.5 rounded font-semibold">
                          97.8%
                        </span>
                      </td>
                    </tr>

                    {/* Cat 1 */}
                    <tr className="hover:bg-surface-container-high/40 transition-colors">
                      <td className="py-3 font-medium text-on-surface flex items-center">
                        <span className="w-2.5 h-2.5 rounded-full bg-tertiary inline-block mr-2.5 shrink-0"></span>
                        Cat 1 Hurricane
                      </td>
                      <td className="py-3 font-mono text-on-surface-variant text-label-code">
                        64–82 kts
                      </td>
                      <td className="py-3 font-mono text-right text-on-surface-variant">
                        2,140
                      </td>
                      <td className="py-3 font-mono font-bold text-right text-tertiary">
                        8.9 kts
                      </td>
                      <td className="py-3 text-right">
                        <span className="inline-block bg-tertiary/10 text-tertiary border border-tertiary/25 font-mono text-label-meta px-2 py-0.5 rounded font-semibold">
                          93.4%
                        </span>
                      </td>
                    </tr>

                    {/* Cat 2 */}
                    <tr className="hover:bg-surface-container-high/40 transition-colors">
                      <td className="py-3 font-medium text-on-surface flex items-center">
                        <span className="w-2.5 h-2.5 rounded-full bg-tertiary-container inline-block mr-2.5 shrink-0"></span>
                        Cat 2 Hurricane
                      </td>
                      <td className="py-3 font-mono text-on-surface-variant text-label-code">
                        83–95 kts
                      </td>
                      <td className="py-3 font-mono text-right text-on-surface-variant">
                        1,380
                      </td>
                      <td className="py-3 font-mono font-bold text-right text-tertiary">
                        10.1 kts
                      </td>
                      <td className="py-3 text-right">
                        <span className="inline-block bg-tertiary/10 text-tertiary border border-tertiary/25 font-mono text-label-meta px-2 py-0.5 rounded font-semibold">
                          89.2%
                        </span>
                      </td>
                    </tr>

                    {/* Cat 3+ */}
                    <tr className="hover:bg-surface-container-high/40 transition-colors">
                      <td className="py-3 font-medium text-on-surface flex items-center">
                        <span className="w-2.5 h-2.5 rounded-full bg-error animate-pulse inline-block mr-2.5 shrink-0"></span>
                        Cat 3+ Major Hurricane
                      </td>
                      <td className="py-3 font-mono text-on-surface-variant text-label-code">
                        ≥ 96 kts
                      </td>
                      <td className="py-3 font-mono text-right text-on-surface-variant">
                        1,540
                      </td>
                      <td className="py-3 font-mono font-bold text-right text-error">
                        12.4 kts
                      </td>
                      <td className="py-3 text-right">
                        <span className="inline-block bg-error/15 text-error border border-error/30 font-mono text-label-code px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                          BIAS FLAGGED
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Warning callout */}
            <div className="bg-error/10 border border-error/30 rounded-lg p-space-md mt-space-md">
              <div className="flex items-center gap-2 text-error font-mono text-label-code font-bold uppercase tracking-wider mb-1">
                <span className="material-symbols-outlined text-base leading-none">
                  crisis_alert
                </span>
                <span>UNDERESTIMATION BIAS ADVISORY (CAT 3+ / &gt;96 KTS)</span>
              </div>
              <p className="text-body-sm text-on-surface leading-relaxed">
                Systematic underestimation bias (-3.2 kts mean residual)
                identified for major hurricane eyewalls (&gt;96 kts). Thermal
                saturation of central dense overcast (CDO) below 190K limits
                IR-based peak wind resolution. Operational forecasts should
                apply calibrated empirical offsets or inspect temporal sequence
                trends.
              </p>
            </div>
          </div>

          {/* Right (xl:col-span-5): Bar Chart */}
          <div className="xl:col-span-5 bg-surface-container border border-outline-variant/30 rounded-xl p-space-lg flex flex-col justify-between">
            <div>
              <h2 className="text-headline-sm font-inter font-semibold text-on-surface">
                Error Escalation by Storm Strength
              </h2>
              <p className="text-body-sm text-on-surface-variant mt-1 leading-relaxed">
                RMSE error gradient across Saffir-Simpson categories. Dotted line
                marks the standard NHC operational forecast tolerance threshold.
              </p>

              {/* SVG Bar Chart */}
              <div className="mt-space-lg w-full">
                <svg
                  viewBox="0 0 380 160"
                  className="w-full h-auto overflow-visible"
                  role="img"
                  aria-label="Error escalation bar chart by category"
                >
                  <defs>
                    <linearGradient
                      id={`bar-grad-error-${filterId}`}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="0%" stopColor="#ffb4ab" stopOpacity="1" />
                      <stop
                        offset="100%"
                        stopColor="#ffb4ab"
                        stopOpacity="0.75"
                      />
                    </linearGradient>
                  </defs>

                  {/* Horizontal Grid lines (0k, 5k, 10k, 15k) */}
                  {/* Y = 130 (0k), Y = 93.3 (5k), Y = 56.7 (10k), Y = 20 (15k) */}
                  <g opacity="0.25" stroke="#3d494c" strokeWidth="1">
                    <line x1="40" y1="20" x2="365" y2="20" strokeDasharray="2 2" />
                    <line
                      x1="40"
                      y1="56.7"
                      x2="365"
                      y2="56.7"
                      strokeDasharray="2 2"
                    />
                    <line
                      x1="40"
                      y1="93.3"
                      x2="365"
                      y2="93.3"
                      strokeDasharray="2 2"
                    />
                    <line x1="40" y1="130" x2="365" y2="130" />
                  </g>

                  {/* Y Axis Labels */}
                  <g
                    fill="#bcc9cd"
                    fontSize="10"
                    fontFamily="var(--font-mono)"
                    textAnchor="end"
                  >
                    <text x="34" y="23">
                      15k
                    </text>
                    <text x="34" y="60">
                      10k
                    </text>
                    <text x="34" y="96">
                      5k
                    </text>
                    <text x="34" y="133">
                      0k
                    </text>
                  </g>

                  {/* Operational Tolerance Line (12.0 kts => Y = 42) */}
                  <line
                    x1="40"
                    y1="42"
                    x2="365"
                    y2="42"
                    stroke="#ffb4ab"
                    strokeWidth="1.2"
                    strokeDasharray="3 3"
                    opacity="0.85"
                  />
                  <text
                    x="365"
                    y="37"
                    textAnchor="end"
                    fill="#ffb4ab"
                    fontSize="8.5"
                    fontFamily="var(--font-mono)"
                    fontWeight="600"
                    letterSpacing="0.05em"
                  >
                    TOLERANCE SPEC (12.0 kts)
                  </text>

                  {/* 5 Bars */}
                  {/* TD: 4.8 kts (height = 35.2, y = 94.8, x = 54) */}
                  <g>
                    <rect
                      x="54"
                      y="94.8"
                      width="36"
                      height="35.2"
                      rx="3"
                      fill="#4cd7f6"
                    />
                    <text
                      x="72"
                      y="88"
                      textAnchor="middle"
                      fill="#4cd7f6"
                      fontSize="10"
                      fontFamily="var(--font-mono)"
                      fontWeight="700"
                    >
                      4.8
                    </text>
                    <text
                      x="72"
                      y="146"
                      textAnchor="middle"
                      fill="#dee2f6"
                      fontSize="11"
                      fontFamily="var(--font-mono)"
                      fontWeight="500"
                    >
                      TD
                    </text>
                  </g>

                  {/* TS: 6.2 kts (height = 45.5, y = 84.5, x = 118) */}
                  <g>
                    <rect
                      x="118"
                      y="84.5"
                      width="36"
                      height="45.5"
                      rx="3"
                      fill="#5de6ff"
                    />
                    <text
                      x="136"
                      y="78"
                      textAnchor="middle"
                      fill="#5de6ff"
                      fontSize="10"
                      fontFamily="var(--font-mono)"
                      fontWeight="700"
                    >
                      6.2
                    </text>
                    <text
                      x="136"
                      y="146"
                      textAnchor="middle"
                      fill="#dee2f6"
                      fontSize="11"
                      fontFamily="var(--font-mono)"
                      fontWeight="500"
                    >
                      TS
                    </text>
                  </g>

                  {/* Cat 1: 8.9 kts (height = 65.3, y = 64.7, x = 182) */}
                  <g>
                    <rect
                      x="182"
                      y="64.7"
                      width="36"
                      height="65.3"
                      rx="3"
                      fill="#ffb95f"
                    />
                    <text
                      x="200"
                      y="58"
                      textAnchor="middle"
                      fill="#ffb95f"
                      fontSize="10"
                      fontFamily="var(--font-mono)"
                      fontWeight="700"
                    >
                      8.9
                    </text>
                    <text
                      x="200"
                      y="146"
                      textAnchor="middle"
                      fill="#dee2f6"
                      fontSize="11"
                      fontFamily="var(--font-mono)"
                      fontWeight="500"
                    >
                      Cat 1
                    </text>
                  </g>

                  {/* Cat 2: 10.1 kts (height = 74.1, y = 55.9, x = 246) */}
                  <g>
                    <rect
                      x="246"
                      y="55.9"
                      width="36"
                      height="74.1"
                      rx="3"
                      fill="#e79400"
                    />
                    <text
                      x="264"
                      y="49"
                      textAnchor="middle"
                      fill="#ffb95f"
                      fontSize="10"
                      fontFamily="var(--font-mono)"
                      fontWeight="700"
                    >
                      10.1
                    </text>
                    <text
                      x="264"
                      y="146"
                      textAnchor="middle"
                      fill="#dee2f6"
                      fontSize="11"
                      fontFamily="var(--font-mono)"
                      fontWeight="500"
                    >
                      Cat 2
                    </text>
                  </g>

                  {/* Cat 3+: 12.4 kts (height = 90.9, y = 39.1, x = 310) */}
                  <g>
                    <rect
                      x="310"
                      y="39.1"
                      width="36"
                      height="90.9"
                      rx="3"
                      fill={`url(#bar-grad-error-${filterId})`}
                    />
                    <text
                      x="328"
                      y="32"
                      textAnchor="middle"
                      fill="#ffb4ab"
                      fontSize="10"
                      fontFamily="var(--font-mono)"
                      fontWeight="700"
                    >
                      12.4
                    </text>
                    <text
                      x="328"
                      y="146"
                      textAnchor="middle"
                      fill="#dee2f6"
                      fontSize="11"
                      fontFamily="var(--font-mono)"
                      fontWeight="500"
                    >
                      Cat 3+
                    </text>
                  </g>
                </svg>
              </div>
            </div>

            {/* Footer */}
            <div className="border-t border-outline-variant/20 pt-3 mt-4 flex items-center justify-between">
              <span className="font-mono text-label-code text-on-surface-variant flex items-center gap-1.5">
                <span className="material-symbols-outlined text-sm leading-none text-secondary">
                  check_circle
                </span>
                NHC Operational Tolerance: ≤12.0 kts
              </span>
              <span className="bg-primary/10 text-primary border border-primary/30 font-mono text-label-code px-2 py-0.5 rounded font-semibold">
                TD through Cat 2 WITHIN SPEC
              </span>
            </div>
          </div>
        </div>

        {/* =========================================================================
            3. Residual Analysis Panel (Predicted vs Ground Truth)
            ========================================================================= */}
        <div className="bg-surface-container border border-outline-variant/30 rounded-xl p-space-lg">
          {/* Header & Legend */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-outline-variant/20 pb-space-md">
            <div>
              <span className="font-mono text-label-meta text-primary uppercase tracking-wider">
                Error Distribution &amp; Residuals
              </span>
              <h2 className="text-headline-sm font-inter font-semibold text-on-surface mt-0.5">
                Residual Diagnostics: Predicted vs. Ground Truth
              </h2>
            </div>

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-space-lg font-mono text-label-code text-on-surface-variant">
              <div className="flex items-center gap-1.5">
                <span className="w-5 h-0.5 border-t border-dashed border-primary inline-block"></span>
                <span>Parity Line (1:1 Target)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 bg-primary/15 border border-primary/30 rounded inline-block"></span>
                <span>±8.42 kts Confidence Band</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-secondary inline-block"></span>
                <span>Holdout Observation</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-error inline-block"></span>
                <span>High-Intensity Bias</span>
              </div>
            </div>
          </div>

          {/* Grid: Scatter Plot (8 cols) + Histogram & Quantiles (4 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter mt-space-md">
            {/* Left (lg:col-span-8): Scatter Plot */}
            <div className="lg:col-span-8 bg-surface-container-low border border-outline-variant/30 rounded-xl p-space-md flex flex-col justify-between">
              <div className="flex items-center justify-between font-mono text-label-code mb-2">
                <span className="text-on-surface-variant tracking-wider uppercase">
                  PREDICTED WIND SPEED (KTS)
                </span>
                <span className="bg-primary/10 text-primary border border-primary/20 text-label-meta font-mono px-2 py-0.5 rounded font-semibold">
                  N = {metrics.samples} EVAL POINTS
                </span>
              </div>

              {/* SVG Scatter Plot */}
              <div className="w-full">
                <svg
                  viewBox="0 0 600 280"
                  className="w-full h-auto overflow-visible"
                  role="img"
                  aria-label="Scatter plot showing predicted vs ground truth wind speeds"
                >
                  <defs>
                    <clipPath id={`scatter-clip-${filterId}`}>
                      <rect x="50" y="20" width="530" height="215" rx="2" />
                    </clipPath>
                  </defs>

                  {/* Grid Lines & Ticks (Values: 20, 50, 80, 120, 160) */}
                  {/* scaleX(gt) = 50 + (gt - 20) * 3.7857 */}
                  {/* scaleY(pred) = 235 - (pred - 20) * 1.5357 */}
                  <g
                    opacity="0.3"
                    stroke="#3d494c"
                    strokeWidth="1"
                    strokeDasharray="2 2"
                  >
                    {/* Vertical X lines */}
                    <line x1="50" y1="20" x2="50" y2="235" />
                    <line x1="163.6" y1="20" x2="163.6" y2="235" />
                    <line x1="277.1" y1="20" x2="277.1" y2="235" />
                    <line x1="428.6" y1="20" x2="428.6" y2="235" />
                    <line x1="580" y1="20" x2="580" y2="235" />

                    {/* Horizontal Y lines */}
                    <line x1="50" y1="235" x2="580" y2="235" />
                    <line x1="50" y1="188.9" x2="580" y2="188.9" />
                    <line x1="50" y1="142.9" x2="580" y2="142.9" />
                    <line x1="50" y1="81.4" x2="580" y2="81.4" />
                    <line x1="50" y1="20" x2="580" y2="20" />
                  </g>

                  {/* Axis numerical tick labels */}
                  <g
                    fill="#bcc9cd"
                    fontSize="10"
                    fontFamily="var(--font-mono)"
                    textAnchor="middle"
                  >
                    <text x="50" y="250">
                      20
                    </text>
                    <text x="163.6" y="250">
                      50
                    </text>
                    <text x="277.1" y="250">
                      80
                    </text>
                    <text x="428.6" y="250">
                      120
                    </text>
                    <text x="580" y="250">
                      160
                    </text>
                  </g>
                  <g
                    fill="#bcc9cd"
                    fontSize="10"
                    fontFamily="var(--font-mono)"
                    textAnchor="end"
                  >
                    <text x="42" y="238">
                      20
                    </text>
                    <text x="42" y="192">
                      50
                    </text>
                    <text x="42" y="146">
                      80
                    </text>
                    <text x="42" y="85">
                      120
                    </text>
                    <text x="42" y="24">
                      160
                    </text>
                  </g>

                  {/* Main plotting area with clipping */}
                  <g clipPath={`url(#scatter-clip-${filterId})`}>
                    {/* Shaded 95% Confidence Band: ±8.42 kts polygon */}
                    {/* Upper line: pred = gt + 8.42; Lower line: pred = gt - 8.42 */}
                    <polygon
                      points="
                        50,222.1
                        580,7.1
                        580,32.9
                        50,235
                      "
                      fill="#4cd7f6"
                      fillOpacity="0.09"
                    />

                    {/* Parity Line (1:1 Target) - Dashed primary line */}
                    <line
                      x1="50"
                      y1="235"
                      x2="580"
                      y2="20"
                      stroke="#4cd7f6"
                      strokeWidth="1.8"
                      strokeDasharray="4 4"
                      opacity="0.8"
                    />

                    {/* Scatter observations */}
                    {SCATTER_POINTS.map((pt, idx) => {
                      // scale coordinates
                      const cx = 50 + (pt.gt - 20) * 3.7857;
                      const cy = 235 - (pt.pred - 20) * 1.5357;

                      let color = "#5de6ff";
                      let radius = 2.4;
                      let opacity = 0.75;

                      if (pt.category === "ts") {
                        color = "#4cd7f6";
                        radius = 2.6;
                        opacity = 0.8;
                      } else if (
                        pt.category === "cat1" ||
                        pt.category === "cat2"
                      ) {
                        color = "#ffb95f";
                        radius = 2.8;
                        opacity = 0.85;
                      } else if (pt.category === "cat3plus") {
                        color = "#ffb4ab";
                        radius = 3.2;
                        opacity = 0.95;
                      }

                      return (
                        <circle
                          key={idx}
                          cx={cx}
                          cy={cy}
                          r={radius}
                          fill={color}
                          opacity={opacity}
                        >
                          <title>
                            Ground Truth: {pt.gt} kts, Pred: {pt.pred} kts
                          </title>
                        </circle>
                      );
                    })}
                  </g>
                </svg>
              </div>

              {/* Bottom label */}
              <div className="font-mono text-label-code text-center tracking-wider text-on-surface-variant mt-2 pt-1">
                GROUND TRUTH BEST TRACK INTENSITY (KTS)
              </div>
            </div>

            {/* Right (lg:col-span-4): Error Distribution Histogram & Quantiles */}
            <div className="lg:col-span-4 bg-surface-container-low border border-outline-variant/30 rounded-xl p-space-md flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-headline-sm font-inter font-semibold text-on-surface">
                    Error Density
                  </h3>
                  <span className="font-mono text-label-code text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded font-semibold">
                    Normal μ=-0.32 kts
                  </span>
                </div>
                <p className="text-body-sm text-on-surface-variant mt-1 leading-snug">
                  Residual distribution showing symmetrical Gaussian core with
                  extended negative tail skew.
                </p>

                {/* Histogram Bars (11 bars with heights: 6%, 12%, 25%, 52%, 84%, 100%, 78%, 48%, 22%, 10%, 4%) */}
                <div className="mt-4">
                  <div className="flex items-end h-28 gap-1.5 px-1 pb-1 pt-2 border-b border-outline-variant/30">
                    {/* -25 kt */}
                    <div
                      className="flex-1 bg-error/70 rounded-t transition-all hover:bg-error"
                      style={{ height: "6%" }}
                      title="Residual: -25 kts (Density: 6%)"
                    ></div>
                    {/* -20 kt */}
                    <div
                      className="flex-1 bg-error/85 rounded-t transition-all hover:bg-error"
                      style={{ height: "12%" }}
                      title="Residual: -20 kts (Density: 12%)"
                    ></div>
                    {/* -15 kt */}
                    <div
                      className="flex-1 bg-tertiary/75 rounded-t transition-all hover:bg-tertiary"
                      style={{ height: "25%" }}
                      title="Residual: -15 kts (Density: 25%)"
                    ></div>
                    {/* -10 kt */}
                    <div
                      className="flex-1 bg-primary/70 rounded-t transition-all hover:bg-primary"
                      style={{ height: "52%" }}
                      title="Residual: -10 kts (Density: 52%)"
                    ></div>
                    {/* -5 kt */}
                    <div
                      className="flex-1 bg-primary/85 rounded-t transition-all hover:bg-primary"
                      style={{ height: "84%" }}
                      title="Residual: -5 kts (Density: 84%)"
                    ></div>
                    {/* 0 kt (Center Peak) */}
                    <div
                      className="flex-1 bg-primary rounded-t shadow-[0_0_8px_rgba(76,215,246,0.35)] transition-all hover:brightness-110"
                      style={{ height: "100%" }}
                      title="Residual: 0 kts (Peak Mode: 100%)"
                    ></div>
                    {/* +5 kt */}
                    <div
                      className="flex-1 bg-primary/85 rounded-t transition-all hover:bg-primary"
                      style={{ height: "78%" }}
                      title="Residual: +5 kts (Density: 78%)"
                    ></div>
                    {/* +10 kt */}
                    <div
                      className="flex-1 bg-primary/70 rounded-t transition-all hover:bg-primary"
                      style={{ height: "48%" }}
                      title="Residual: +10 kts (Density: 48%)"
                    ></div>
                    {/* +15 kt */}
                    <div
                      className="flex-1 bg-secondary/75 rounded-t transition-all hover:bg-secondary"
                      style={{ height: "22%" }}
                      title="Residual: +15 kts (Density: 22%)"
                    ></div>
                    {/* +20 kt */}
                    <div
                      className="flex-1 bg-secondary/60 rounded-t transition-all hover:bg-secondary"
                      style={{ height: "10%" }}
                      title="Residual: +20 kts (Density: 10%)"
                    ></div>
                    {/* +25 kt */}
                    <div
                      className="flex-1 bg-secondary/40 rounded-t transition-all hover:bg-secondary"
                      style={{ height: "4%" }}
                      title="Residual: +25 kts (Density: 4%)"
                    ></div>
                  </div>

                  {/* Histogram X Axis labels */}
                  <div className="flex justify-between font-mono text-label-code text-on-surface-variant mt-1.5 px-0.5">
                    <span>-25 kts</span>
                    <span>0 kts</span>
                    <span>+25 kts</span>
                  </div>
                </div>
              </div>

              {/* Statistical Quantile Table */}
              <div className="mt-4 pt-3 border-t border-outline-variant/25 space-y-1.5 font-mono text-label-code">
                <div className="flex justify-between items-center text-on-surface-variant">
                  <span>25th Percentile:</span>
                  <span className="text-on-surface font-semibold">-3.8 kts</span>
                </div>
                <div className="flex justify-between items-center text-on-surface-variant">
                  <span>Median Residual:</span>
                  <span className="text-secondary font-bold">
                    {metrics.medianResidual} kts
                  </span>
                </div>
                <div className="flex justify-between items-center text-on-surface-variant">
                  <span>75th Percentile:</span>
                  <span className="text-on-surface font-semibold">+3.6 kts</span>
                </div>
                <div className="flex justify-between items-center text-on-surface-variant">
                  <span>95th Confidence:</span>
                  <span className="text-primary font-bold">
                    {metrics.confInterval} kts
                  </span>
                </div>
                <div className="flex justify-between items-center text-on-surface-variant">
                  <span>Max Outlier:</span>
                  <span className="text-error font-bold">
                    {metrics.maxOutlier} kts
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
