"use client";

import { useState, useRef, useCallback } from "react";

interface PredictionResult {
  predicted_wind_speed: number;
  predicted_band: string;
  model_version: string;
  disclaimer: string;
  image_info: { width: number; height: number; mode: string };
}

interface ErrorResult {
  detail: string;
}

const CATEGORY_COLORS: Record<string, string> = {
  "Tropical Depression": "#5de6ff",
  "Tropical Storm": "#4cd7f6",
  "Category 1": "#ffb95f",
  "Category 2": "#ffa726",
  "Category 3": "#ff7043",
  "Category 4": "#ef5350",
  "Category 5": "#e53935",
};

const SAMPLE_STORMS = [
  { name: "Hurricane Ida (2021)", desc: "Category 4 — 130 kts", img: "https://lh3.googleusercontent.com/aida-public/AB6AXuCkMpuCDdC5WLSPa8nqY1CVV8z3djSJnB22NPb-6E_MewCGsf1iJ5Q3cRPCFYiWVh1sWFYLhEjBHE3YdxrOt-SMDwmX2Z2WS2bHk87gfR3LYjL9F5IvLgOdVoq4SZ_I-vgb2c0=s360" },
  { name: "Hurricane Michael (2018)", desc: "Category 5 — 140 kts", img: "https://lh3.googleusercontent.com/aida-public/AB6AXuC3vWdVZR0v02JwWiDN6WXyxu1vQtYQHlU0NvP7y7VLXmqlGHy0hhBgVDgfqhxJXxbZXQP85DK2R-RCe3PGy3kHBz_EVHY7PmM7UZpL3G9f-9lxjhINNJfQHmfYIrjcnfmMdjg=s360" },
  { name: "Typhoon Haiyan (2013)", desc: "Category 5 — 170 kts", img: "https://lh3.googleusercontent.com/aida-public/AB6AXuBnwOtj8VPzXj26D7SuYlXpepVZjXeZ9-BxiSE3qFo_7JGhRKqWb2M3TiOBdj3bx9M_xKOXdBIbhiEbKzfYGHcXZqPPswSKGmWrVhxSA8BOFR0bHH1CG99oFZhAdD6mDclKCQ=s360" },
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

  const categoryColor = result ? (CATEGORY_COLORS[result.predicted_band] || "#4cd7f6") : "#4cd7f6";

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-[28px] font-bold text-on-surface tracking-tight font-[Inter]">
          Storm Intensity Analyzer
        </h1>
        <p className="text-on-surface-variant text-[14px] mt-1 font-[Inter]">
          Upload a satellite infrared image to estimate tropical storm wind speed using our trained ResNet-18 model.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Upload Panel */}
        <div className="rounded-2xl border border-outline-variant/30 bg-surface-container/50 overflow-hidden">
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
                      Supports PNG, JPEG, TIFF • Grayscale IR imagery recommended
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Image Preview */}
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

                {/* File Info */}
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 16 }}>image</span>
                    <span className="text-[12px] text-on-surface-variant font-mono truncate max-w-[200px]">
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

                {/* Analyze Button */}
                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="w-full py-3 rounded-xl font-semibold text-[14px] transition-all duration-200 flex items-center justify-center gap-2 font-[Inter] disabled:opacity-50"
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
                      Analyzing...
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

        {/* Right: Results Panel */}
        <div className="rounded-2xl border border-outline-variant/30 bg-surface-container/50 overflow-hidden">
          <div className="px-5 py-4 border-b border-outline-variant/20 flex items-center gap-2">
            <span className="material-symbols-outlined text-secondary" style={{ fontSize: 20 }}>speed</span>
            <h2 className="text-[15px] font-semibold text-on-surface font-[Inter]">Prediction Results</h2>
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
                {/* Wind Speed */}
                <div className="text-center py-4">
                  <p className="text-on-surface-variant text-[11px] uppercase tracking-[0.1em] font-mono font-semibold mb-2">
                    Estimated Wind Speed
                  </p>
                  <div className="flex items-baseline justify-center gap-2">
                    <span
                      className="text-[52px] font-bold font-mono tracking-tighter leading-none"
                      style={{ color: categoryColor }}
                    >
                      {result.predicted_wind_speed.toFixed(1)}
                    </span>
                    <span className="text-on-surface-variant text-[16px] font-mono">kts</span>
                  </div>
                </div>

                {/* Category Badge */}
                <div className="flex justify-center">
                  <div
                    className="px-4 py-2 rounded-xl text-[13px] font-semibold font-[Inter]"
                    style={{ background: categoryColor + "20", color: categoryColor, border: `1px solid ${categoryColor}40` }}
                  >
                    {result.predicted_band}
                  </div>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-2 gap-3 mt-4">
                  <DetailCard
                    icon="model_training"
                    label="Model"
                    value={result.model_version}
                  />
                  <DetailCard
                    icon="photo_size_select_actual"
                    label="Image Size"
                    value={`${result.image_info.width} × ${result.image_info.height}`}
                  />
                  <DetailCard
                    icon="palette"
                    label="Mode"
                    value={result.image_info.mode}
                  />
                  <DetailCard
                    icon="target"
                    label="Unit"
                    value="Knots (kt)"
                  />
                </div>

                {/* Disclaimer */}
                <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-surface-container-low border border-outline-variant/20">
                  <span className="material-symbols-outlined text-tertiary mt-0.5" style={{ fontSize: 14 }}>info</span>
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
                  Upload a satellite image to see predictions
                </p>
                <p className="text-outline text-[12px] mt-1 font-[Inter]">
                  Results will appear here after analysis
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sample Storms Section */}
      <div className="mt-10">
        <h3 className="text-[16px] font-semibold text-on-surface mb-4 font-[Inter]">
          Sample Storm Imagery
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {SAMPLE_STORMS.map((storm, i) => (
            <div
              key={i}
              className="group rounded-xl border border-outline-variant/20 bg-surface-container/30 overflow-hidden hover:border-primary/30 transition-all duration-200"
            >
              <div className="aspect-[4/3] bg-black relative overflow-hidden">
                <img
                  src={storm.img}
                  alt={storm.name}
                  className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                />
              </div>
              <div className="p-3.5">
                <p className="text-on-surface text-[13px] font-semibold font-[Inter]">{storm.name}</p>
                <p className="text-on-surface-variant text-[11px] font-mono mt-0.5">{storm.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* How it Works */}
      <div className="mt-10 mb-8">
        <h3 className="text-[16px] font-semibold text-on-surface mb-4 font-[Inter]">How It Works</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { icon: "cloud_upload", title: "Upload", desc: "Drop a satellite IR image (grayscale PNG/JPEG)" },
            { icon: "neurology", title: "Analyze", desc: "ResNet-18 model processes the imagery in ~14ms" },
            { icon: "speed", title: "Result", desc: "Get estimated wind speed in knots with storm category" },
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
