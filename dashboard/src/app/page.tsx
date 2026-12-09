"use client";

import { useState, useRef, useCallback } from "react";

interface AnalysisDetail {
  category_name: string;
  category_description: string;
  wind_effects: string;
  confidence: string;
  inference_device: string;
  gpu_name: string;
  gpu_vram_mib: number;
  inference_time_ms: number;
  tta_passes: number;
  input_preprocessing: string;
}

interface PredictionResult {
  predicted_wind_speed: number;
  predicted_band: string;
  analysis: AnalysisDetail;
  model_version: string;
  disclaimer: string;
  image_info: { width: number; height: number; mode: string };
}

interface ErrorResult {
  detail: string;
}

const BAND_CONFIG: Record<string, { color: string; glow: string; label: string }> = {
  TD:     { color: "#67e8f9", glow: "rgba(103,232,249,0.15)", label: "Tropical Depression" },
  TS:     { color: "#22d3ee", glow: "rgba(34,211,238,0.15)",  label: "Tropical Storm" },
  Cat1:   { color: "#fbbf24", glow: "rgba(251,191,36,0.15)",  label: "Category 1" },
  Cat2:   { color: "#fb923c", glow: "rgba(251,146,60,0.15)",  label: "Category 2" },
  "Cat3+": { color: "#f87171", glow: "rgba(248,113,113,0.15)", label: "Category 3+" },
  Cat3:   { color: "#f87171", glow: "rgba(248,113,113,0.15)", label: "Category 3" },
  Cat4:   { color: "#ef4444", glow: "rgba(239,68,68,0.15)",   label: "Category 4" },
  Cat5:   { color: "#dc2626", glow: "rgba(220,38,38,0.15)",   label: "Category 5" },
};

const SAFFIR_SCALE = [
  { band: "TD", range: "0–33", color: "#67e8f9", width: "33" },
  { band: "TS", range: "34–63", color: "#22d3ee", width: "30" },
  { band: "Cat 1", range: "64–82", color: "#fbbf24", width: "19" },
  { band: "Cat 2", range: "83–95", color: "#fb923c", width: "13" },
  { band: "Cat 3", range: "96–112", color: "#f87171", width: "17" },
  { band: "Cat 4", range: "113–136", color: "#ef4444", width: "24" },
  { band: "Cat 5", range: "137+", color: "#dc2626", width: "14" },
];

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((f: File) => {
    setFile(f);
    setResult(null);
    setError(null);
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target?.result as string);
    reader.readAsDataURL(f);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragActive(false);
      const f = e.dataTransfer.files[0];
      if (f) handleFile(f);
    },
    [handleFile]
  );

  const handleSubmit = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/v1/predict/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        const err = data as ErrorResult;
        setError(err.detail || "Prediction failed. Please try again.");
      } else {
        setResult(data as PredictionResult);
      }
    } catch {
      setError(
        "Could not connect to the API server. Make sure the backend is running on port 8000."
      );
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setFile(null);
    setPreview(null);
    setResult(null);
    setError(null);
  };

  const bandCfg = result
    ? BAND_CONFIG[result.predicted_band] || BAND_CONFIG["TD"]
    : BAND_CONFIG["TD"];

  // Calculate position on the wind scale (0-170 kts range)
  const windPos = result ? Math.min((result.predicted_wind_speed / 170) * 100, 100) : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      {/* Hero Section */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{
              background: "linear-gradient(135deg, rgba(34,211,238,0.12), rgba(34,211,238,0.04))",
            }}
          >
            <span className="material-symbols-outlined text-primary" style={{ fontSize: 24 }}>
              satellite_alt
            </span>
          </div>
          <div>
            <h1 className="text-[24px] sm:text-[28px] font-bold text-on-surface tracking-tight font-[Inter]">
              Storm Intensity Analyzer
            </h1>
            <p className="text-on-surface-variant text-[13px] font-[Inter] hidden sm:block">
              Upload satellite infrared imagery to estimate tropical cyclone wind speed with GPU-accelerated deep learning
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Upload Panel */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-outline-variant/25 bg-surface-container/40 overflow-hidden sticky top-28">
            <div className="px-5 py-3.5 border-b border-outline-variant/15 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary" style={{ fontSize: 18 }}>
                cloud_upload
              </span>
              <h2 className="text-[14px] font-semibold text-on-surface font-[Inter]">
                Satellite Image
              </h2>
              {file && (
                <button
                  onClick={reset}
                  className="ml-auto text-[11px] text-on-surface-variant hover:text-primary transition-colors font-mono"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="p-4">
              {!preview ? (
                <div
                  className={`relative border-2 border-dashed rounded-xl p-8 sm:p-12 text-center transition-all duration-300 cursor-pointer ${
                    dragActive
                      ? "border-primary bg-primary/[0.06] scale-[1.01]"
                      : "border-outline-variant/30 hover:border-primary/40 hover:bg-white/[0.02]"
                  }`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={handleDrop}
                  onClick={() => inputRef.current?.click()}
                >
                  <input
                    ref={inputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/tiff"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFile(f);
                    }}
                  />
                  <div className="flex flex-col items-center gap-4">
                    <div
                      className="w-16 h-16 rounded-2xl flex items-center justify-center"
                      style={{
                        background:
                          "linear-gradient(135deg, rgba(34,211,238,0.08), rgba(34,211,238,0.02))",
                      }}
                    >
                      <span
                        className="material-symbols-outlined text-on-surface-variant"
                        style={{ fontSize: 32 }}
                      >
                        add_photo_alternate
                      </span>
                    </div>
                    <div>
                      <p className="text-on-surface font-medium text-[14px] font-[Inter]">
                        Drop satellite image here
                      </p>
                      <p className="text-on-surface-variant text-[12px] mt-1.5 font-[Inter]">
                        or click to browse • PNG, JPEG • Grayscale IR only
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Image preview */}
                  <div className="relative rounded-xl overflow-hidden bg-black/50 aspect-square flex items-center justify-center ring-1 ring-white/[0.06]">
                    <img
                      src={preview}
                      alt="Uploaded satellite image"
                      className="max-w-full max-h-full object-contain"
                    />
                    {result && (
                      <div
                        className="absolute top-3 left-3 px-3 py-1.5 rounded-lg text-[11px] font-bold font-mono backdrop-blur-md"
                        style={{
                          background: bandCfg.glow,
                          color: bandCfg.color,
                          border: `1px solid ${bandCfg.color}30`,
                        }}
                      >
                        {result.predicted_wind_speed.toFixed(0)} kts
                      </div>
                    )}
                  </div>

                  {/* File info */}
                  <div className="flex items-center justify-between px-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="material-symbols-outlined text-on-surface-variant shrink-0"
                        style={{ fontSize: 14 }}
                      >
                        image
                      </span>
                      <span className="text-[11px] text-on-surface-variant font-mono truncate">
                        {file?.name}
                      </span>
                      <span className="text-[10px] text-outline font-mono shrink-0">
                        {file ? (file.size / 1024).toFixed(0) + " KB" : ""}
                      </span>
                    </div>
                  </div>

                  {/* Analyze button */}
                  <button
                    onClick={handleSubmit}
                    disabled={loading}
                    className="w-full py-3 rounded-xl font-semibold text-[14px] transition-all duration-300 flex items-center justify-center gap-2.5 font-[Inter] disabled:opacity-40 active:scale-[0.98]"
                    style={{
                      background: loading
                        ? "rgba(255,255,255,0.04)"
                        : "linear-gradient(135deg, #0891b2, #06b6d4, #22d3ee)",
                      color: loading ? "#bcc9cd" : "#001a20",
                      boxShadow: loading
                        ? "none"
                        : "0 4px 24px rgba(6,182,212,0.25), inset 0 1px 0 rgba(255,255,255,0.15)",
                    }}
                  >
                    {loading ? (
                      <>
                        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
                          <path d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" fill="currentColor" className="opacity-75" />
                        </svg>
                        Running GPU inference...
                      </>
                    ) : (
                      <>
                        <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                          neurology
                        </span>
                        Analyze Storm Intensity
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Results Panel */}
        <div className="lg:col-span-7 space-y-5">
          {error ? (
            <div className="rounded-2xl border border-error/25 overflow-hidden" style={{ background: "rgba(239,68,68,0.04)" }}>
              <div className="p-5">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-error/10 flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-error" style={{ fontSize: 22 }}>
                      block
                    </span>
                  </div>
                  <div>
                    <p className="text-error font-semibold text-[15px] font-[Inter]">
                      Image Rejected
                    </p>
                    <p className="text-on-surface-variant text-[13px] mt-1 font-[Inter] leading-relaxed">
                      {error}
                    </p>
                    <button
                      onClick={reset}
                      className="mt-3 flex items-center gap-1.5 text-[12px] text-primary hover:text-secondary font-medium transition-colors font-[Inter]"
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: 14 }}>
                        arrow_back
                      </span>
                      Try another image
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : result ? (
            <>
              {/* Main Result Card */}
              <div
                className="rounded-2xl border overflow-hidden"
                style={{ borderColor: `${bandCfg.color}20`, background: `${bandCfg.glow}` }}
              >
                <div className="p-5 sm:p-6">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
                    {/* Wind Speed Display */}
                    <div className="text-center sm:text-left">
                      <p className="text-on-surface-variant text-[10px] uppercase tracking-[0.15em] font-mono font-semibold mb-1.5">
                        Estimated Wind Speed
                      </p>
                      <div className="flex items-baseline gap-1">
                        <span
                          className="text-[56px] sm:text-[64px] font-bold font-mono tracking-tighter leading-none"
                          style={{ color: bandCfg.color }}
                        >
                          {result.predicted_wind_speed.toFixed(1)}
                        </span>
                        <span className="text-on-surface-variant text-[16px] font-mono font-medium">
                          kts
                        </span>
                      </div>
                    </div>

                    {/* Category Badge */}
                    <div className="flex-1">
                      <div
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-[14px] font-semibold font-[Inter]"
                        style={{
                          background: `${bandCfg.color}15`,
                          color: bandCfg.color,
                          border: `1px solid ${bandCfg.color}30`,
                        }}
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                          storm
                        </span>
                        {result.analysis.category_name}
                      </div>
                      <p className="text-on-surface-variant text-[12px] mt-2.5 font-[Inter] leading-relaxed max-w-md">
                        {result.analysis.category_description}
                      </p>
                    </div>
                  </div>

                  {/* Wind Scale Indicator */}
                  <div className="mt-5 pt-4 border-t" style={{ borderColor: `${bandCfg.color}10` }}>
                    <div className="flex gap-[2px] rounded-lg overflow-hidden h-2.5">
                      {SAFFIR_SCALE.map((s) => (
                        <div
                          key={s.band}
                          className="h-full transition-opacity"
                          style={{
                            background: s.color,
                            flex: s.width,
                            opacity: s.band.replace(" ", "") === result.predicted_band || s.band === result.predicted_band ? 1 : 0.2,
                          }}
                        />
                      ))}
                    </div>
                    <div className="relative h-4 mt-0.5">
                      <div
                        className="absolute top-0 transition-all duration-500"
                        style={{ left: `${windPos}%`, transform: "translateX(-50%)" }}
                      >
                        <span className="text-[9px] font-mono font-bold" style={{ color: bandCfg.color }}>
                          ▲
                        </span>
                      </div>
                    </div>
                    <div className="flex justify-between text-[9px] font-mono text-on-surface-variant -mt-1">
                      <span>0 kts</span>
                      <span>170 kts</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Wind Effects */}
              <div className="rounded-2xl border border-outline-variant/20 bg-surface-container/40 overflow-hidden">
                <div className="px-5 py-3.5 border-b border-outline-variant/12 flex items-center gap-2">
                  <span className="material-symbols-outlined text-tertiary" style={{ fontSize: 16 }}>
                    wind_power
                  </span>
                  <span className="text-[12px] text-on-surface font-semibold font-[Inter]">
                    Expected Wind Effects
                  </span>
                </div>
                <div className="p-5">
                  <p className="text-on-surface text-[13px] font-[Inter] leading-[1.7]">
                    {result.analysis.wind_effects}
                  </p>
                </div>
              </div>

              {/* Performance Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <MetricPill
                  icon="memory"
                  label="Device"
                  value={result.analysis.gpu_name.replace("NVIDIA GeForce ", "")}
                />
                <MetricPill
                  icon="timer"
                  label="Inference"
                  value={`${result.analysis.inference_time_ms.toFixed(0)}ms`}
                />
                <MetricPill
                  icon="auto_awesome"
                  label="TTA Passes"
                  value={`${result.analysis.tta_passes}×`}
                />
                <MetricPill
                  icon="verified"
                  label="Confidence"
                  value={result.analysis.confidence.split(" ")[0] || result.analysis.confidence}
                />
              </div>

              {/* Technical Details Expandable */}
              <details className="rounded-2xl border border-outline-variant/20 bg-surface-container/40 overflow-hidden group">
                <summary className="px-5 py-3.5 cursor-pointer hover:bg-white/[0.02] transition-colors flex items-center gap-2">
                  <span
                    className="material-symbols-outlined text-on-surface-variant transition-transform group-open:rotate-90"
                    style={{ fontSize: 16 }}
                  >
                    chevron_right
                  </span>
                  <span className="text-[12px] text-on-surface-variant font-semibold font-[Inter]">
                    Technical Details
                  </span>
                </summary>
                <div className="px-5 pb-4 border-t border-outline-variant/10">
                  <div className="grid grid-cols-2 gap-x-8 gap-y-2.5 pt-3">
                    <TechRow label="Model" value={result.model_version} />
                    <TechRow label="Input Size" value={`${result.image_info.width}×${result.image_info.height}`} />
                    <TechRow label="Color Mode" value={result.image_info.mode} />
                    <TechRow label="VRAM" value={`${result.analysis.gpu_vram_mib} MiB`} />
                    <TechRow label="Device" value={result.analysis.inference_device} />
                    <TechRow label="Unit" value="Knots (kt)" />
                  </div>
                  <div className="mt-3 pt-3 border-t border-outline-variant/10">
                    <p className="text-[10px] text-on-surface-variant font-mono uppercase tracking-wider mb-1">
                      Preprocessing
                    </p>
                    <p className="text-on-surface-variant text-[11px] font-mono leading-relaxed">
                      {result.analysis.input_preprocessing}
                    </p>
                  </div>
                </div>
              </details>

              {/* Disclaimer */}
              <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl border border-tertiary/15" style={{ background: "rgba(255,185,95,0.03)" }}>
                <span className="material-symbols-outlined text-tertiary mt-0.5 shrink-0" style={{ fontSize: 14 }}>
                  info
                </span>
                <p className="text-[11px] text-on-surface-variant font-[Inter] leading-relaxed">
                  {result.disclaimer}
                </p>
              </div>
            </>
          ) : (
            /* Empty State */
            <div className="rounded-2xl border border-outline-variant/15 bg-surface-container/30 overflow-hidden">
              <div className="flex flex-col items-center justify-center py-16 sm:py-24 text-center px-6">
                <div
                  className="w-20 h-20 rounded-2xl flex items-center justify-center mb-5"
                  style={{
                    background:
                      "linear-gradient(135deg, rgba(34,211,238,0.06), rgba(34,211,238,0.02))",
                  }}
                >
                  <span
                    className="material-symbols-outlined text-outline"
                    style={{ fontSize: 36 }}
                  >
                    satellite_alt
                  </span>
                </div>
                <p className="text-on-surface text-[16px] font-medium font-[Inter] mb-1.5">
                  Upload a satellite image to begin
                </p>
                <p className="text-on-surface-variant text-[13px] font-[Inter] max-w-sm">
                  Our ResNet-18 model analyzes infrared satellite imagery to estimate tropical cyclone wind speed in knots
                </p>

                {/* How it works inline */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mt-8 w-full max-w-2xl">
                  {[
                    { icon: "cloud_upload", step: "1", title: "Upload", desc: "Satellite IR image" },
                    { icon: "verified_user", step: "2", title: "Validate", desc: "Verify authenticity" },
                    { icon: "neurology", step: "3", title: "Inference", desc: "8× Dihedral TTA" },
                    { icon: "analytics", step: "4", title: "Report", desc: "Category & effects" },
                  ].map((s) => (
                    <div
                      key={s.step}
                      className="flex items-center sm:flex-col gap-3 sm:gap-2 p-3 rounded-xl bg-white/[0.02] border border-outline-variant/10"
                    >
                      <div className="w-9 h-9 rounded-lg bg-primary/[0.08] flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-primary" style={{ fontSize: 18 }}>
                          {s.icon}
                        </span>
                      </div>
                      <div className="sm:text-center">
                        <p className="text-on-surface text-[12px] font-semibold font-[Inter]">
                          {s.title}
                        </p>
                        <p className="text-on-surface-variant text-[11px] font-[Inter]">
                          {s.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-12 pb-6 border-t border-outline-variant/10 pt-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-on-surface-variant font-mono">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined" style={{ fontSize: 14 }}>cyclone</span>
            <span>CYCLONE.AI — Tropical Storm Intensity Estimator</span>
          </div>
          <div className="flex items-center gap-4">
            <span>ResNet-18 • PyTorch • CUDA</span>
            <span className="text-outline">•</span>
            <span>CSE276 Research Project</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

function MetricPill({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="p-3 rounded-xl bg-surface-container/50 border border-outline-variant/15">
      <div className="flex items-center gap-1.5 mb-1.5">
        <span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 13 }}>
          {icon}
        </span>
        <span className="text-[9px] text-on-surface-variant font-mono uppercase tracking-wider">
          {label}
        </span>
      </div>
      <p className="text-on-surface text-[13px] font-mono font-semibold truncate">{value}</p>
    </div>
  );
}

function TechRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <span className="text-[11px] text-on-surface-variant font-mono">{label}</span>
      <span className="text-[11px] text-on-surface font-mono font-medium">{value}</span>
    </div>
  );
}
