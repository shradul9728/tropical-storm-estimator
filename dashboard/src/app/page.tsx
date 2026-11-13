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

const BAND_COLORS: Record<string, string> = {
  TD: "#5de6ff",
  TS: "#4cd7f6",
  Cat1: "#ffb95f",
  Cat2: "#ffa726",
  Cat3: "#ff7043",
  "Cat3+": "#ef5350",
  Cat4: "#ef5350",
  Cat5: "#e53935",
};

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

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }, [handleFile]);

  const handleSubmit = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/v1/predict/upload", { method: "POST", body: formData });
      const data = await res.json();

      if (!res.ok) {
        const err = data as ErrorResult;
        setError(err.detail || "Prediction failed. Please try again.");
      } else {
        setResult(data as PredictionResult);
      }
    } catch {
      setError("Could not connect to the API server. Make sure the backend is running on port 8000.");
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

  const bandColor = result ? (BAND_COLORS[result.predicted_band] || "#4cd7f6") : "#4cd7f6";

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-[28px] font-bold text-on-surface tracking-tight font-[Inter]">
          Storm Intensity Analyzer
        </h1>
        <p className="text-on-surface-variant text-[14px] mt-1 font-[Inter]">
          Upload a satellite infrared image to estimate tropical storm wind speed using our trained ResNet-18 deep learning model on GPU.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left: Upload Panel (2 cols) */}
        <div className="lg:col-span-2 rounded-2xl border border-outline-variant/30 bg-surface-container/50 overflow-hidden">
          <div className="px-5 py-4 border-b border-outline-variant/20 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary" style={{ fontSize: 20 }}>cloud_upload</span>
            <h2 className="text-[15px] font-semibold text-on-surface font-[Inter]">Image Upload</h2>
          </div>

          <div className="p-5">
            {!preview ? (
              <div
                className={`relative border-2 border-dashed rounded-xl p-10 text-center transition-all duration-200 cursor-pointer ${
                  dragActive
                    ? "border-primary bg-primary/5"
                    : "border-outline-variant/40 hover:border-primary/50 hover:bg-surface-container"
                }`}
                onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                onClick={() => inputRef.current?.click()}
              >
                <input
                  ref={inputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/tiff,.nc"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFile(f);
                  }}
                />
                <div className="flex flex-col items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-surface-container-high/50 flex items-center justify-center">
                    <span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 32 }}>
                      add_photo_alternate
                    </span>
                  </div>
                  <div>
                    <p className="text-on-surface font-medium text-[14px] font-[Inter]">
                      Drop satellite image here or click to browse
                    </p>
                    <p className="text-on-surface-variant text-[12px] mt-1 font-[Inter]">
                      Supports PNG, JPEG, TIFF • Grayscale IR imagery only
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="relative rounded-xl overflow-hidden bg-black aspect-square flex items-center justify-center">
                  <img
                    src={preview}
                    alt="Uploaded satellite image"
                    className="max-w-full max-h-full object-contain"
                  />
                  <button
                    onClick={reset}
                    className="absolute top-3 right-3 w-8 h-8 rounded-lg bg-black/60 hover:bg-black/80 flex items-center justify-center transition-colors"
                  >
                    <span className="material-symbols-outlined text-white" style={{ fontSize: 18 }}>close</span>
                  </button>
                </div>

                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 16 }}>image</span>
                    <span className="text-[12px] text-on-surface-variant font-mono truncate max-w-[180px]">
                      {file?.name}
                    </span>
                    <span className="text-[11px] text-outline font-mono">
                      {file ? (file.size / 1024).toFixed(1) + " KB" : ""}
                    </span>
                  </div>
                  <button
                    onClick={reset}
                    className="text-[12px] text-primary hover:text-secondary transition-colors font-medium font-[Inter]"
                  >
                    Change image
                  </button>
                </div>

                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="w-full py-3.5 rounded-xl font-semibold text-[14px] transition-all duration-200 flex items-center justify-center gap-2 font-[Inter] disabled:opacity-50"
                  style={{
                    background: loading ? "#1a1f2e" : "linear-gradient(135deg, #06b6d4, #4cd7f6)",
                    color: loading ? "#bcc9cd" : "#003640",
                    boxShadow: loading ? "none" : "0 4px 20px rgba(6,182,212,0.3)",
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
                      <span className="material-symbols-outlined" style={{ fontSize: 18 }}>neurology</span>
                      Analyze Storm Intensity
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Results Panel (3 cols) */}
        <div className="lg:col-span-3 rounded-2xl border border-outline-variant/30 bg-surface-container/50 overflow-hidden">
          <div className="px-5 py-4 border-b border-outline-variant/20 flex items-center gap-2">
            <span className="material-symbols-outlined text-secondary" style={{ fontSize: 20 }}>analytics</span>
            <h2 className="text-[15px] font-semibold text-on-surface font-[Inter]">Analysis Results</h2>
          </div>

          <div className="p-5">
            {error ? (
              <div className="rounded-xl bg-error-container/15 border border-error/30 p-5">
                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-error mt-0.5" style={{ fontSize: 22 }}>error</span>
                  <div>
                    <p className="text-error font-semibold text-[14px] font-[Inter]">Invalid Image</p>
                    <p className="text-on-error-container text-[13px] mt-1 font-[Inter] leading-relaxed">{error}</p>
                    <button
                      onClick={reset}
                      className="mt-3 text-[12px] text-primary hover:text-secondary font-medium transition-colors font-[Inter]"
                    >
                      ← Try another image
                    </button>
                  </div>
                </div>
              </div>
            ) : result ? (
              <div className="space-y-5">
                {/* Top: Wind Speed + Category */}
                <div className="flex items-center gap-6">
                  <div className="text-center">
                    <p className="text-on-surface-variant text-[10px] uppercase tracking-[0.12em] font-mono font-semibold mb-1">
                      Estimated Wind Speed
                    </p>
                    <div className="flex items-baseline justify-center gap-1.5">
                      <span
                        className="text-[48px] font-bold font-mono tracking-tighter leading-none"
                        style={{ color: bandColor }}
                      >
                        {result.predicted_wind_speed.toFixed(1)}
                      </span>
                      <span className="text-on-surface-variant text-[14px] font-mono">kts</span>
                    </div>
                  </div>
                  <div className="flex-1">
                    <div
                      className="px-4 py-2 rounded-xl text-[13px] font-semibold font-[Inter] inline-block"
                      style={{ background: bandColor + "20", color: bandColor, border: `1px solid ${bandColor}40` }}
                    >
                      {result.analysis.category_name}
                    </div>
                    <p className="text-on-surface-variant text-[12px] mt-2 font-[Inter] leading-relaxed">
                      {result.analysis.category_description}
                    </p>
                  </div>
                </div>

                {/* Wind Effects */}
                <div className="rounded-xl bg-surface-container-low border border-outline-variant/20 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="material-symbols-outlined text-tertiary" style={{ fontSize: 16 }}>storm</span>
                    <span className="text-[11px] text-on-surface-variant font-mono uppercase tracking-wider font-semibold">
                      Expected Wind Effects
                    </span>
                  </div>
                  <p className="text-on-surface text-[12px] font-[Inter] leading-relaxed">
                    {result.analysis.wind_effects}
                  </p>
                </div>

                {/* Inference Details Grid */}
                <div className="grid grid-cols-2 gap-3">
                  <DetailCard
                    icon="memory"
                    label="GPU"
                    value={result.analysis.gpu_name}
                  />
                  <DetailCard
                    icon="developer_board"
                    label="VRAM Used"
                    value={`${result.analysis.gpu_vram_mib} MiB`}
                  />
                  <DetailCard
                    icon="timer"
                    label="Inference Time"
                    value={`${result.analysis.inference_time_ms.toFixed(0)} ms`}
                  />
                  <DetailCard
                    icon="auto_awesome"
                    label="TTA Passes"
                    value={`${result.analysis.tta_passes} augmentations`}
                  />
                </div>

                {/* Confidence */}
                <div className="rounded-xl bg-surface-container-low border border-outline-variant/20 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="material-symbols-outlined text-secondary" style={{ fontSize: 16 }}>verified</span>
                    <span className="text-[11px] text-on-surface-variant font-mono uppercase tracking-wider font-semibold">
                      Prediction Confidence
                    </span>
                  </div>
                  <p className="text-on-surface text-[12px] font-[Inter] leading-relaxed">
                    {result.analysis.confidence}
                  </p>
                </div>

                {/* Technical Details (Collapsible) */}
                <details className="rounded-xl bg-surface-container-low border border-outline-variant/20 overflow-hidden">
                  <summary className="px-4 py-3 cursor-pointer hover:bg-surface-container-high/30 transition-colors">
                    <span className="text-[11px] text-on-surface-variant font-mono uppercase tracking-wider font-semibold">
                      Technical Details
                    </span>
                  </summary>
                  <div className="px-4 pb-4 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <DetailCard icon="model_training" label="Model" value={result.model_version} />
                      <DetailCard icon="photo_size_select_actual" label="Input Size" value={`${result.image_info.width} × ${result.image_info.height}`} />
                      <DetailCard icon="palette" label="Color Mode" value={result.image_info.mode} />
                      <DetailCard icon="target" label="Unit" value="Knots (kt)" />
                    </div>
                    <div className="mt-2">
                      <p className="text-[10px] text-on-surface-variant font-mono uppercase tracking-wider font-semibold mb-1">
                        Preprocessing Pipeline
                      </p>
                      <p className="text-on-surface-variant text-[11px] font-[Inter] leading-relaxed">
                        {result.analysis.input_preprocessing}
                      </p>
                    </div>
                  </div>
                </details>

                {/* Disclaimer */}
                <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-tertiary/5 border border-tertiary/20">
                  <span className="material-symbols-outlined text-tertiary mt-0.5" style={{ fontSize: 14 }}>warning</span>
                  <p className="text-[11px] text-on-surface-variant font-[Inter] leading-relaxed">
                    {result.disclaimer}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-20 h-20 rounded-2xl bg-surface-container-high/30 flex items-center justify-center mb-4">
                  <span className="material-symbols-outlined text-outline" style={{ fontSize: 36 }}>satellite_alt</span>
                </div>
                <p className="text-on-surface-variant text-[14px] font-[Inter]">
                  Upload a satellite image to see analysis
                </p>
                <p className="text-outline text-[12px] mt-1 font-[Inter]">
                  GPU-accelerated inference with detailed storm analysis
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* How it Works */}
      <div className="mt-10 mb-8">
        <h3 className="text-[16px] font-semibold text-on-surface mb-4 font-[Inter]">How It Works</h3>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          {[
            { icon: "cloud_upload", title: "1. Upload", desc: "Drop a satellite IR image (grayscale PNG/JPEG)" },
            { icon: "auto_fix_high", title: "2. Validate", desc: "Image verified as legitimate satellite infrared imagery" },
            { icon: "neurology", title: "3. GPU Inference", desc: "ResNet-18 runs 12 augmented passes on your GPU" },
            { icon: "analytics", title: "4. Analysis", desc: "Detailed report with category, effects, and confidence" },
          ].map((step, i) => (
            <div key={i} className="flex items-start gap-3 p-4 rounded-xl bg-surface-container/30 border border-outline-variant/15">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-primary" style={{ fontSize: 20 }}>{step.icon}</span>
              </div>
              <div>
                <p className="text-on-surface text-[13px] font-semibold font-[Inter]">{step.title}</p>
                <p className="text-on-surface-variant text-[12px] mt-0.5 font-[Inter]">{step.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function DetailCard({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="p-3 rounded-lg bg-surface-container-low border border-outline-variant/15">
      <div className="flex items-center gap-1.5 mb-1">
        <span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 14 }}>{icon}</span>
        <span className="text-[10px] text-on-surface-variant font-mono uppercase tracking-wider">{label}</span>
      </div>
      <p className="text-on-surface text-[13px] font-mono font-medium">{value}</p>
    </div>
  );
}
