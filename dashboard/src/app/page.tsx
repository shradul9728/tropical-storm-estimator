"use client";

import { useState } from "react";

type PaletteMode = "bd-curve" | "grayscale" | "rainbow";

interface StormPreset {
  id: string;
  name: string;
  code: string;
  basin: string;
  acquisition: string;
  coordinates: string;
  windSpeed: number;
  ci: string;
  mph: number;
  kmh: number;
  category: string;
  categoryBand: string;
  pressure: number;
  pressureNote: string;
  eyeDiameter: string;
  eyeDiameterNote: string;
  cdoSymmetry: string;
  cdoSymmetryNote: string;
  dvorak: string;
  dvorakNote: string;
  sst: string;
  sstDelta: string;
  shear: string;
  shearStatus: string;
  translation: string;
  heading: string;
  ohc: string;
  ohcStatus: string;
  eyeTemp: string;
  minCloudTop: string;
  baselineSpeed: number;
  baselineRmse: number;
  baselineLatency: string;
  temporalSpeed: number;
  temporalRmse: number;
  temporalLatency: string;
}

const STORM_PRESETS: Record<string, StormPreset> = {
  ida: {
    id: "ida",
    name: "Hurricane Ida",
    code: "AL092021",
    basin: "North Atlantic (AL)",
    acquisition: "2021-08-29 18:00 UTC",
    coordinates: "28.4° N, 89.8° W",
    windSpeed: 115,
    ci: "±6.2 kts",
    mph: 132,
    kmh: 213,
    category: "Category 4 Hurricane",
    categoryBand: "(113–136 kts)",
    pressure: 948,
    pressureNote: "▼ Extreme Low",
    eyeDiameter: "28 NM",
    eyeDiameterNote: "Pin-hole Concentric",
    cdoSymmetry: "0.91 / 1.0",
    cdoSymmetryNote: "Highly Axially Symmetric",
    dvorak: "T6.0 CI 6.0",
    dvorakNote: "Embedded Center + Band",
    sst: "30.8° C",
    sstDelta: "▲ +1.4° vs avg",
    shear: "6.2 kts",
    shearStatus: "Favorable (Low)",
    translation: "13.5 kts NW",
    heading: "Heading 315°",
    ohc: "84 kJ/cm²",
    ohcStatus: "Rapid Int. Index",
    eyeTemp: "+14.2°C (WARM CORE)",
    minCloudTop: "-78.6°C (CDO)",
    baselineSpeed: 112.4,
    baselineRmse: 7.8,
    baselineLatency: "12ms",
    temporalSpeed: 115.0,
    temporalRmse: 5.4,
    temporalLatency: "38ms",
  },
  florence: {
    id: "florence",
    name: "Hurricane Florence",
    code: "AL062018",
    basin: "North Atlantic (AL)",
    acquisition: "2018-09-11 12:00 UTC",
    coordinates: "26.5° N, 65.2° W",
    windSpeed: 120,
    ci: "±5.8 kts",
    mph: 138,
    kmh: 222,
    category: "Category 4 Hurricane",
    categoryBand: "(113–136 kts)",
    pressure: 942,
    pressureNote: "▼ Extreme Low",
    eyeDiameter: "32 NM",
    eyeDiameterNote: "Symmetric Elliptical",
    cdoSymmetry: "0.88 / 1.0",
    cdoSymmetryNote: "Axially Symmetric",
    dvorak: "T6.2 CI 6.0",
    dvorakNote: "Banded Eye Pattern",
    sst: "29.5° C",
    sstDelta: "▲ +0.9° vs avg",
    shear: "8.1 kts",
    shearStatus: "Favorable (Moderate)",
    translation: "15.0 kts WNW",
    heading: "Heading 290°",
    ohc: "76 kJ/cm²",
    ohcStatus: "High Heat Reservoir",
    eyeTemp: "+12.8°C (WARM CORE)",
    minCloudTop: "-76.2°C (CDO)",
    baselineSpeed: 118.2,
    baselineRmse: 7.5,
    baselineLatency: "12ms",
    temporalSpeed: 120.0,
    temporalRmse: 5.2,
    temporalLatency: "37ms",
  },
  dorian: {
    id: "dorian",
    name: "Hurricane Dorian",
    code: "AL052019",
    basin: "North Atlantic (AL)",
    acquisition: "2019-09-01 16:00 UTC",
    coordinates: "26.5° N, 77.0° W",
    windSpeed: 160,
    ci: "±6.5 kts",
    mph: 185,
    kmh: 295,
    category: "Category 5 Hurricane",
    categoryBand: "(≥137 kts)",
    pressure: 910,
    pressureNote: "▼ Catastrophic Low",
    eyeDiameter: "18 NM",
    eyeDiameterNote: "Tight Stadium Effect",
    cdoSymmetry: "0.97 / 1.0",
    cdoSymmetryNote: "Near-Perfect Circularity",
    dvorak: "T7.5 CI 7.5",
    dvorakNote: "Clear Eye / CDO Maximum",
    sst: "31.2° C",
    sstDelta: "▲ +1.8° vs avg",
    shear: "4.8 kts",
    shearStatus: "Very Favorable",
    translation: "6.0 kts W",
    heading: "Heading 275°",
    ohc: "98 kJ/cm²",
    ohcStatus: "Extreme RI Trigger",
    eyeTemp: "+18.5°C (WARM CORE)",
    minCloudTop: "-82.4°C (CDO)",
    baselineSpeed: 154.6,
    baselineRmse: 8.2,
    baselineLatency: "13ms",
    temporalSpeed: 160.0,
    temporalRmse: 5.6,
    temporalLatency: "39ms",
  },
  ian: {
    id: "ian",
    name: "Hurricane Ian",
    code: "AL092022",
    basin: "North Atlantic (AL)",
    acquisition: "2022-09-28 14:00 UTC",
    coordinates: "26.3° N, 82.6° W",
    windSpeed: 135,
    ci: "±6.0 kts",
    mph: 155,
    kmh: 250,
    category: "Category 4 Hurricane",
    categoryBand: "(113–136 kts)",
    pressure: 937,
    pressureNote: "▼ Extreme Low",
    eyeDiameter: "24 NM",
    eyeDiameterNote: "Contracting Eyewall",
    cdoSymmetry: "0.93 / 1.0",
    cdoSymmetryNote: "Intense Convective CDO",
    dvorak: "T6.5 CI 6.5",
    dvorakNote: "Embedded Center Eye",
    sst: "30.2° C",
    sstDelta: "▲ +1.2° vs avg",
    shear: "7.4 kts",
    shearStatus: "Favorable (Low)",
    translation: "9.2 kts NNE",
    heading: "Heading 015°",
    ohc: "88 kJ/cm²",
    ohcStatus: "High RI Sustained",
    eyeTemp: "+15.1°C (WARM CORE)",
    minCloudTop: "-79.8°C (CDO)",
    baselineSpeed: 131.0,
    baselineRmse: 7.9,
    baselineLatency: "12ms",
    temporalSpeed: 135.0,
    temporalRmse: 5.3,
    temporalLatency: "38ms",
  },
};

export default function StormInspectorPage() {
  const [selectedStormKey, setSelectedStormKey] = useState<string>("ida");
  const [palette, setPalette] = useState<PaletteMode>("bd-curve");
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [showGradCam, setShowGradCam] = useState<boolean>(true);
  const [gradCamOpacity, setGradCamOpacity] = useState<number>(65);
  const [isInferring, setIsInferring] = useState<boolean>(false);
  const [copiedCurl, setCopiedCurl] = useState<boolean>(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  const storm = STORM_PRESETS[selectedStormKey] || STORM_PRESETS.ida;

  const handleZoomIn = () => {
    setZoomLevel((prev) => Math.min(prev + 25, 200));
  };

  const handleZoomOut = () => {
    setZoomLevel((prev) => Math.max(prev - 25, 75));
  };

  const handleResetZoom = () => {
    setZoomLevel(100);
  };

  const handleReinfer = () => {
    setIsInferring(true);
    setTimeout(() => {
      setIsInferring(false);
    }, 700);
  };

  const handleCopyCurl = () => {
    const curlCommand = `curl -X POST "https://api.cyclone.ai/v1/infer" \\\n  -H "Authorization: Bearer $CYCLONE_TOKEN" \\\n  -H "X-Model-Pipeline: temporal-cnn-gru" \\\n  -F "granule=@${storm.code.toLowerCase()}_ch13.nc"`;
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(curlCommand);
      setCopiedCurl(true);
      setTimeout(() => setCopiedCurl(false), 2000);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setUploadedFileName(e.target.files[0].name);
    }
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-6 max-w-[1720px] mx-auto space-y-6">
      {/* ─────────────────────────────────────────────────────────────
          TOP: INSTRUMENTATION STATUS BAR
      ───────────────────────────────────────────────────────────── */}
      <div className="w-full bg-surface-container-low rounded-xl border border-outline-variant/40 px-4 py-3 sm:px-5 sm:py-3.5 shadow-sm">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          {/* Left: Pipeline Runtime & Execution */}
          <div className="flex items-center gap-3">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400"></span>
            </span>
            <div className="flex items-center gap-2 font-mono text-label-code">
              <span className="text-on-surface-variant uppercase tracking-wider text-label-meta">
                PIPELINE RUNTIME:
              </span>
              <span className="text-primary font-semibold tracking-wide">
                TENSORRT / TORCHSCRIPT EXEC
              </span>
            </div>
          </div>

          {/* Middle: Data Source Channel */}
          <div className="flex items-center gap-2 font-mono text-label-code text-on-surface bg-surface-container-lowest/60 px-3 py-1 rounded-md border border-outline-variant/30">
            <span className="material-symbols-outlined text-sm text-primary">
              satellite_alt
            </span>
            <span className="text-on-surface-variant font-medium">SOURCE:</span>
            <span className="text-on-surface font-semibold">
              GOES-EAST (GOES-16) BAND 13 [10.3µm]
            </span>
          </div>

          {/* Right: Coordinates */}
          <div className="flex items-center gap-2 font-mono text-label-code text-on-surface-variant">
            <span className="material-symbols-outlined text-sm text-secondary">
              explore
            </span>
            <span className="uppercase text-label-meta text-on-surface-variant">
              COORDINATES:
            </span>
            <span className="text-on-surface font-semibold tracking-tight">
              {storm.coordinates}
            </span>
          </div>

          {/* Far Right: Sync Badge & Re-infer Button */}
          <div className="flex items-center gap-3 self-end lg:self-auto">
            <span className="px-2.5 py-1 rounded text-label-meta font-mono font-semibold bg-primary/10 text-primary border border-primary/30 uppercase tracking-widest flex items-center gap-1.5 shadow-[0_0_8px_rgba(76,215,246,0.15)]">
              <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>
              L2-CMIPF SYNCED
            </span>

            <button
              onClick={handleReinfer}
              disabled={isInferring}
              className="px-3.5 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high border border-outline-variant/50 text-on-surface hover:text-primary transition-all text-body-sm font-medium flex items-center gap-1.5 shadow-sm active:scale-95 disabled:opacity-50 cursor-pointer"
              title="Trigger real-time neural inference pipeline"
            >
              <span
                className={`material-symbols-outlined text-sm text-primary ${
                  isInferring ? "animate-spin" : ""
                }`}
              >
                refresh
              </span>
              <span className="font-mono text-label-code font-semibold">
                {isInferring ? "Inferring..." : "Re-infer"}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          12-COLUMN MAIN GRID (7 LEFT + 5 RIGHT)
      ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* =========================================================
            LEFT COLUMN (lg:col-span-7)
        ========================================================= */}
        <div className="lg:col-span-7 space-y-6">
          {/* 1. Sample Imagery Ingest Card */}
          <div className="bg-surface-container rounded-xl border border-outline-variant/30 p-5 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-outline-variant/30">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined text-lg">
                    dataset
                  </span>
                </div>
                <div>
                  <h2 className="text-headline-sm font-inter text-on-surface font-semibold">
                    Sample Imagery Ingest
                  </h2>
                  <p className="text-label-meta font-mono text-on-surface-variant uppercase tracking-wider">
                    NOAA GOES ABI L2 NetCDF4 & Geotiff Granules
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 font-mono text-label-code">
                <span className="bg-surface-container-low px-2.5 py-1 rounded text-on-surface-variant border border-outline-variant/30">
                  Basin:{" "}
                  <strong className="text-on-surface font-semibold">
                    {storm.basin}
                  </strong>
                </span>
                <span className="bg-surface-container-low px-2.5 py-1 rounded text-on-surface-variant border border-outline-variant/30">
                  Acquisition:{" "}
                  <strong className="text-secondary font-semibold">
                    {storm.acquisition}
                  </strong>
                </span>
              </div>
            </div>

            {/* Storm Preset Dropdown & File Upload Zone */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              {/* Storm Select */}
              <div className="space-y-1.5">
                <label className="text-label-meta font-mono text-on-surface-variant uppercase tracking-wider flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-xs text-primary">
                    cyclone
                  </span>
                  Benchmark Storm Target
                </label>
                <div className="relative">
                  <select
                    value={selectedStormKey}
                    onChange={(e) => setSelectedStormKey(e.target.value)}
                    className="w-full bg-surface-container-low border border-outline-variant/50 rounded-lg px-3.5 py-2.5 text-body-sm font-mono text-on-surface focus:outline-none focus:border-primary/80 transition-colors appearance-none cursor-pointer"
                  >
                    <option
                      value="ida"
                      className="bg-surface-container-high text-on-surface"
                    >
                      Hurricane Ida — AL092021 (Peak Cat 4)
                    </option>
                    <option
                      value="florence"
                      className="bg-surface-container-high text-on-surface"
                    >
                      Hurricane Florence — AL062018 (Severe Wave)
                    </option>
                    <option
                      value="dorian"
                      className="bg-surface-container-high text-on-surface"
                    >
                      Hurricane Dorian — AL052019 (Cat 5 Benchmark)
                    </option>
                    <option
                      value="ian"
                      className="bg-surface-container-high text-on-surface"
                    >
                      Hurricane Ian — AL092022 (Rapid Int. Cat 4)
                    </option>
                  </select>
                  <span className="material-symbols-outlined absolute right-3 top-2.5 text-on-surface-variant pointer-events-none text-base">
                    expand_more
                  </span>
                </div>
              </div>

              {/* Upload Dropzone */}
              <div className="space-y-1.5">
                <label className="text-label-meta font-mono text-on-surface-variant uppercase tracking-wider flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-xs text-primary">
                    cloud_upload
                  </span>
                  Custom IR Ingest
                </label>
                <label className="border-2 border-dashed border-outline-variant/50 hover:border-primary/50 transition-colors rounded-lg px-3 py-2 flex items-center justify-between gap-3 bg-surface-container-low/40 cursor-pointer h-[42px]">
                  <input
                    type="file"
                    accept=".png,.nc,.tif,.tiff"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <div className="flex items-center gap-2 truncate">
                    <span className="material-symbols-outlined text-primary text-base shrink-0">
                      upload_file
                    </span>
                    <span className="text-label-code font-mono text-on-surface truncate">
                      {uploadedFileName ? (
                        <span className="text-primary font-semibold">
                          {uploadedFileName}
                        </span>
                      ) : (
                        "Drop custom .png/.nc"
                      )}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 bg-surface-container-high hover:bg-surface-container-highest rounded text-[10px] font-mono text-primary border border-primary/20 shrink-0">
                    Browse
                  </span>
                </label>
              </div>
            </div>
          </div>

          {/* 2. Satellite IR HUD Imagery Canvas */}
          <div className="bg-surface-container rounded-xl border border-outline-variant/30 overflow-hidden shadow-sm">
            {/* HUD Header Bar: Palette switch & Zoom Controls */}
            <div className="px-4 py-3 bg-surface-container-low border-b border-outline-variant/30 flex flex-wrap items-center justify-between gap-3">
              {/* Palette Switcher */}
              <div className="flex items-center gap-1.5 bg-surface-container-lowest p-1 rounded-lg border border-outline-variant/30">
                <button
                  onClick={() => setPalette("bd-curve")}
                  className={`px-2.5 py-1 rounded text-label-code font-mono transition-all cursor-pointer ${
                    palette === "bd-curve"
                      ? "bg-primary text-on-primary font-bold shadow-sm"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  Enhanced IR (BD-Curve)
                </button>
                <button
                  onClick={() => setPalette("grayscale")}
                  className={`px-2.5 py-1 rounded text-label-code font-mono transition-all cursor-pointer ${
                    palette === "grayscale"
                      ? "bg-primary text-on-primary font-bold shadow-sm"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  Raw Grayscale
                </button>
                <button
                  onClick={() => setPalette("rainbow")}
                  className={`px-2.5 py-1 rounded text-label-code font-mono transition-all cursor-pointer ${
                    palette === "rainbow"
                      ? "bg-primary text-on-primary font-bold shadow-sm"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  Rainbow Thermal
                </button>
              </div>

              {/* Zoom Controls */}
              <div className="flex items-center gap-1 bg-surface-container-lowest px-2 py-1 rounded-lg border border-outline-variant/30">
                <button
                  onClick={handleZoomOut}
                  className="p-1 rounded text-on-surface-variant hover:text-primary transition-colors flex items-center justify-center cursor-pointer"
                  title="Zoom Out"
                >
                  <span className="material-symbols-outlined text-base">
                    zoom_out
                  </span>
                </button>
                <button
                  onClick={handleResetZoom}
                  className="px-2 font-mono text-label-code text-on-surface hover:text-primary font-semibold transition-colors cursor-pointer"
                  title="Reset Zoom to 100%"
                >
                  {zoomLevel}%
                </button>
                <button
                  onClick={handleZoomIn}
                  className="p-1 rounded text-on-surface-variant hover:text-primary transition-colors flex items-center justify-center cursor-pointer"
                  title="Zoom In"
                >
                  <span className="material-symbols-outlined text-base">
                    zoom_in
                  </span>
                </button>
              </div>
            </div>

            {/* Canvas Area */}
            <div className="relative aspect-square max-h-[560px] w-full bg-[#070b14] overflow-hidden flex items-center justify-center select-none shadow-[inset_0_0_80px_rgba(0,0,0,0.9)]">
              {/* Radar Coordinate Grid Underlay */}
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(76,215,246,0.04)_1px,transparent_1px)] bg-[length:24px_24px] pointer-events-none opacity-60"></div>

              {/* Scalable Container for Storm Visuals */}
              <div
                className="w-full h-full relative flex items-center justify-center transition-transform duration-300 ease-out"
                style={{ transform: `scale(${zoomLevel / 100})` }}
              >
                {/* SVG Storm & Meteorological Satellite Simulation */}
                <svg
                  viewBox="0 0 500 500"
                  className="w-full h-full absolute inset-0"
                  aria-label="Satellite IR Storm Rendering"
                >
                  <defs>
                    {/* Grayscale IR Gradient */}
                    <radialGradient
                      id="gray-cdo"
                      cx="50%"
                      cy="50%"
                      r="50%"
                      fx="50%"
                      fy="50%"
                    >
                      <stop offset="0%" stopColor="#111827" stopOpacity="0.9" />
                      <stop offset="6%" stopColor="#030712" />
                      <stop offset="14%" stopColor="#f3f4f6" />
                      <stop offset="35%" stopColor="#d1d5db" />
                      <stop offset="60%" stopColor="#6b7280" />
                      <stop offset="85%" stopColor="#374151" />
                      <stop offset="100%" stopColor="#111827" stopOpacity="0" />
                    </radialGradient>

                    {/* BD-Curve Calibration Gradient */}
                    <radialGradient
                      id="bd-cdo"
                      cx="50%"
                      cy="50%"
                      r="50%"
                      fx="50%"
                      fy="50%"
                    >
                      <stop offset="0%" stopColor="#d97706" stopOpacity="0.95" />
                      <stop offset="7%" stopColor="#1e1b4b" stopOpacity="0.95" />
                      <stop offset="13%" stopColor="#ffffff" />
                      <stop offset="22%" stopColor="#db2777" />
                      <stop offset="32%" stopColor="#dc2626" />
                      <stop offset="42%" stopColor="#ea580c" />
                      <stop offset="54%" stopColor="#eab308" />
                      <stop offset="66%" stopColor="#16a34a" />
                      <stop offset="78%" stopColor="#0284c7" />
                      <stop offset="90%" stopColor="#1e293b" />
                      <stop offset="100%" stopColor="#090d16" stopOpacity="0" />
                    </radialGradient>

                    {/* Rainbow Thermal Gradient */}
                    <radialGradient
                      id="rainbow-cdo"
                      cx="50%"
                      cy="50%"
                      r="50%"
                      fx="50%"
                      fy="50%"
                    >
                      <stop offset="0%" stopColor="#312e81" stopOpacity="0.9" />
                      <stop offset="8%" stopColor="#4c1d95" />
                      <stop offset="16%" stopColor="#ffffff" />
                      <stop offset="26%" stopColor="#f43f5e" />
                      <stop offset="40%" stopColor="#f97316" />
                      <stop offset="55%" stopColor="#eab308" />
                      <stop offset="70%" stopColor="#10b981" />
                      <stop offset="85%" stopColor="#06b6d4" />
                      <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
                    </radialGradient>

                    {/* Grad-CAM Saliency Radial Gradient */}
                    <radialGradient
                      id="gradcam-heatmap"
                      cx="48%"
                      cy="52%"
                      r="32%"
                    >
                      <stop offset="0%" stopColor="#ef4444" stopOpacity="1" />
                      <stop offset="28%" stopColor="#f97316" stopOpacity="0.9" />
                      <stop offset="55%" stopColor="#eab308" stopOpacity="0.75" />
                      <stop offset="75%" stopColor="#06b6d4" stopOpacity="0.45" />
                      <stop offset="95%" stopColor="#0891b2" stopOpacity="0.1" />
                      <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                    </radialGradient>

                    {/* Secondary Hotspot Saliency */}
                    <radialGradient
                      id="gradcam-secondary"
                      cx="55%"
                      cy="43%"
                      r="22%"
                    >
                      <stop offset="0%" stopColor="#dc2626" stopOpacity="0.9" />
                      <stop offset="40%" stopColor="#f97316" stopOpacity="0.6" />
                      <stop offset="80%" stopColor="#eab308" stopOpacity="0.2" />
                      <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                    </radialGradient>

                    <filter
                      id="blur-cdo"
                      x="-20%"
                      y="-20%"
                      width="140%"
                      height="140%"
                    >
                      <feGaussianBlur stdDeviation="3" />
                    </filter>
                  </defs>

                  {/* Storm Base Mass (CDO Shield) */}
                  <circle
                    cx="250"
                    cy="250"
                    r="215"
                    fill={
                      palette === "bd-curve"
                        ? "url(#bd-cdo)"
                        : palette === "grayscale"
                        ? "url(#gray-cdo)"
                        : "url(#rainbow-cdo)"
                    }
                    filter="url(#blur-cdo)"
                  />

                  {/* Cyclonic Spiral Band Arms (Counter-Clockwise Flow) */}
                  <g
                    opacity={
                      palette === "bd-curve"
                        ? "0.85"
                        : palette === "grayscale"
                        ? "0.7"
                        : "0.8"
                    }
                    strokeLinecap="round"
                  >
                    {/* Primary Inner Feeder Band */}
                    <path
                      d="M 250 205 C 190 190, 140 230, 110 290 C 85 340, 95 400, 75 440"
                      fill="none"
                      stroke={
                        palette === "bd-curve"
                          ? "#db2777"
                          : palette === "grayscale"
                          ? "#e5e7eb"
                          : "#f43f5e"
                      }
                      strokeWidth="28"
                      strokeOpacity="0.8"
                      filter="url(#blur-cdo)"
                    />
                    {/* Secondary Convective Arm */}
                    <path
                      d="M 295 250 C 330 205, 385 180, 435 210 C 470 230, 485 270, 495 320"
                      fill="none"
                      stroke={
                        palette === "bd-curve"
                          ? "#ea580c"
                          : palette === "grayscale"
                          ? "#9ca3af"
                          : "#f97316"
                      }
                      strokeWidth="24"
                      strokeOpacity="0.75"
                      filter="url(#blur-cdo)"
                    />
                    {/* Outer Southern Spiral Arm */}
                    <path
                      d="M 250 295 C 295 320, 325 380, 290 435 C 265 470, 215 485, 170 490"
                      fill="none"
                      stroke={
                        palette === "bd-curve"
                          ? "#eab308"
                          : palette === "grayscale"
                          ? "#6b7280"
                          : "#eab308"
                      }
                      strokeWidth="20"
                      strokeOpacity="0.7"
                      filter="url(#blur-cdo)"
                    />
                    {/* Northwestern Inflow Feeder Band */}
                    <path
                      d="M 205 250 C 180 300, 125 305, 80 270 C 50 245, 35 195, 25 140"
                      fill="none"
                      stroke={
                        palette === "bd-curve"
                          ? "#0284c7"
                          : palette === "grayscale"
                          ? "#4b5563"
                          : "#06b6d4"
                      }
                      strokeWidth="16"
                      strokeOpacity="0.65"
                      filter="url(#blur-cdo)"
                    />
                  </g>

                  {/* Eyewall Dense Convective Ring */}
                  <circle
                    cx="250"
                    cy="250"
                    r="46"
                    fill="none"
                    stroke={
                      palette === "bd-curve"
                        ? "#ffffff"
                        : palette === "grayscale"
                        ? "#ffffff"
                        : "#ffffff"
                    }
                    strokeWidth="14"
                    strokeOpacity="0.9"
                    filter="url(#blur-cdo)"
                  />
                  <circle
                    cx="250"
                    cy="250"
                    r="34"
                    fill="none"
                    stroke={
                      palette === "bd-curve"
                        ? "#dc2626"
                        : palette === "grayscale"
                        ? "#d1d5db"
                        : "#e11d48"
                    }
                    strokeWidth="8"
                    strokeOpacity="0.85"
                  />

                  {/* Eye Center: Warm Core */}
                  <circle
                    cx="250"
                    cy="250"
                    r="15"
                    fill={
                      palette === "bd-curve"
                        ? "#d97706"
                        : palette === "grayscale"
                        ? "#030712"
                        : "#1e1b4b"
                    }
                    stroke={
                      palette === "bd-curve"
                        ? "#b45309"
                        : palette === "grayscale"
                        ? "#1f2937"
                        : "#312e81"
                    }
                    strokeWidth="2"
                  />
                  <circle
                    cx="250"
                    cy="250"
                    r="6"
                    fill={palette === "bd-curve" ? "#f59e0b" : "#111827"}
                    opacity="0.8"
                  />

                  {/* GRAD-CAM SALIENCY HEATMAP OVERLAY */}
                  {showGradCam && (
                    <g
                      style={{ opacity: gradCamOpacity / 100 }}
                      className="transition-opacity duration-200 pointer-events-none"
                    >
                      <circle
                        cx="246"
                        cy="254"
                        r="140"
                        fill="url(#gradcam-heatmap)"
                        style={{ mixBlendMode: "screen" }}
                      />
                      <circle
                        cx="258"
                        cy="242"
                        r="90"
                        fill="url(#gradcam-secondary)"
                        style={{ mixBlendMode: "screen" }}
                      />
                    </g>
                  )}

                  {/* DISTANCE RANGE RINGS (50 NM, 100 NM, 150 NM) */}
                  <g
                    stroke="#4cd7f6"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                    opacity="0.38"
                    fill="none"
                  >
                    {/* 50 NM Ring (Radius = 60px) */}
                    <circle cx="250" cy="250" r="62" />
                    {/* 100 NM Ring (Radius = 124px) */}
                    <circle cx="250" cy="250" r="124" />
                    {/* 150 NM Ring (Radius = 186px) */}
                    <circle cx="250" cy="250" r="186" />
                  </g>

                  {/* Range Ring Distance Labels */}
                  <g
                    className="font-mono text-[9px] select-none"
                    fill="#4cd7f6"
                    opacity="0.65"
                  >
                    <text x="316" y="246">
                      50 NM
                    </text>
                    <text x="378" y="246">
                      100 NM
                    </text>
                    <text x="440" y="246">
                      150 NM
                    </text>
                  </g>

                  {/* Center Crosshair Reticle */}
                  <g stroke="#4cd7f6" strokeWidth="1" opacity="0.75">
                    {/* Crosshair Horizontal */}
                    <line x1="225" y1="250" x2="242" y2="250" />
                    <line x1="258" y1="250" x2="275" y2="250" />
                    {/* Crosshair Vertical */}
                    <line x1="250" y1="225" x2="250" y2="242" />
                    <line x1="250" y1="258" x2="250" y2="275" />
                    {/* Center Ring */}
                    <circle
                      cx="250"
                      cy="250"
                      r="4"
                      fill="none"
                      stroke="#4cd7f6"
                      strokeWidth="1"
                    />
                  </g>
                </svg>
              </div>

              {/* Floating HUD Badges */}
              {/* Top-Left: Warm Eye Core Temperature */}
              <div className="absolute top-3 left-3 bg-surface-container-lowest/85 backdrop-blur-md px-3 py-1.5 rounded-lg border border-outline-variant/40 font-mono text-label-code text-tertiary flex items-center gap-1.5 shadow-lg pointer-events-none">
                <span className="w-2 h-2 rounded-full bg-tertiary animate-pulse"></span>
                <span>EYE TEMP: {storm.eyeTemp}</span>
              </div>

              {/* Top-Right: Minimum Cloud-Top Temp (CDO) */}
              <div className="absolute top-3 right-3 bg-surface-container-lowest/85 backdrop-blur-md px-3 py-1.5 rounded-lg border border-outline-variant/40 font-mono text-label-code text-secondary flex items-center gap-1.5 shadow-lg pointer-events-none">
                <span className="w-2 h-2 rounded-full bg-secondary"></span>
                <span>MIN CLOUD-TOP: {storm.minCloudTop}</span>
              </div>

              {/* Bottom-Left: FOV Coordinates Tag */}
              <div className="absolute bottom-11 left-3 bg-surface-container-lowest/70 backdrop-blur-sm px-2.5 py-1 rounded font-mono text-[10px] text-on-surface-variant pointer-events-none border border-outline-variant/20">
                FOV: 400×400 KM • RES: 2.0 KM
              </div>

              {/* Bottom-Right: Convective Burst Indicator */}
              <div className="absolute bottom-11 right-3 bg-surface-container-lowest/70 backdrop-blur-sm px-2.5 py-1 rounded font-mono text-[10px] text-primary flex items-center gap-1 pointer-events-none border border-outline-variant/20">
                <span className="w-1.5 h-1.5 rounded-full bg-primary animate-ping"></span>
                <span>CONVECTIVE BURST: ACTIVE</span>
              </div>

              {/* Bottom Thermal Palette Legend Bar with BD-CURVE Calibration Scale */}
              <div className="absolute bottom-0 inset-x-0 bg-surface-container-lowest/90 backdrop-blur-md px-4 py-2 border-t border-outline-variant/30 flex flex-col gap-1 z-10">
                <div className="flex items-center justify-between font-mono text-[9px] text-on-surface-variant font-medium">
                  <span>-85°C</span>
                  <span>-70°C (CDO)</span>
                  <span>-55°C</span>
                  <span>-40°C</span>
                  <span>-20°C</span>
                  <span>0°C</span>
                  <span>+25°C</span>
                </div>
                {/* Calibration Color Scale */}
                <div
                  className="w-full h-2 rounded-sm shadow-inner"
                  style={{
                    background:
                      palette === "bd-curve"
                        ? "linear-gradient(to right, #ffffff 0%, #db2777 15%, #dc2626 30%, #ea580c 45%, #eab308 60%, #16a34a 72%, #0284c7 85%, #d97706 96%, #b45309 100%)"
                        : palette === "grayscale"
                        ? "linear-gradient(to right, #ffffff 0%, #d1d5db 25%, #9ca3af 50%, #4b5563 75%, #030712 100%)"
                        : "linear-gradient(to right, #ffffff 0%, #f43f5e 20%, #f97316 40%, #eab308 60%, #10b981 78%, #06b6d4 90%, #312e81 100%)",
                  }}
                />
              </div>
            </div>

            {/* Grad-CAM Controls Footer */}
            <div className="px-4 py-3 bg-surface-container-low border-t border-outline-variant/30 flex flex-wrap items-center justify-between gap-4">
              {/* Toggle Switch */}
              <div className="flex items-center gap-3">
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showGradCam}
                    onChange={(e) => setShowGradCam(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-10 h-5 bg-surface-container-highest peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-on-surface after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary peer-checked:after:bg-on-primary"></div>
                </label>
                <div className="flex items-center gap-1.5 font-mono text-label-code font-semibold text-on-surface">
                  <span className="material-symbols-outlined text-base text-primary">
                    center_focus_strong
                  </span>
                  <span>EYEWALL & CDO SALIENCY</span>
                </div>
              </div>

              {/* Opacity Slider */}
              <div className="flex items-center gap-3">
                <span className="text-label-meta font-mono text-on-surface-variant uppercase tracking-wider">
                  Saliency Alpha:
                </span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={gradCamOpacity}
                  onChange={(e) => setGradCamOpacity(Number(e.target.value))}
                  disabled={!showGradCam}
                  className="w-28 sm:w-36 h-1.5 bg-surface-container-highest rounded-lg appearance-none cursor-pointer accent-primary disabled:opacity-30"
                />
                <span className="font-mono text-label-code font-semibold text-primary w-9 text-right">
                  {showGradCam ? `${gradCamOpacity}%` : "0%"}
                </span>
              </div>
            </div>
          </div>

          {/* 3. Atmospheric Reanalysis Context Strip (4 cards in grid) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {/* Card 1: SST AT EYE */}
            <div className="bg-surface-container rounded-xl border border-outline-variant/30 p-3.5 flex flex-col justify-between">
              <span className="text-label-meta font-mono text-on-surface-variant uppercase tracking-wider">
                SST AT EYE
              </span>
              <div className="my-1.5">
                <div className="font-mono text-telemetry-lg text-primary font-bold">
                  {storm.sst}
                </div>
                <div className="text-label-code font-mono text-primary flex items-center gap-1">
                  {storm.sstDelta}
                </div>
              </div>
              <span className="text-[10px] font-mono text-on-surface-variant/70">
                Threshold: &gt;26.5°C
              </span>
            </div>

            {/* Card 2: VERTICAL SHEAR */}
            <div className="bg-surface-container rounded-xl border border-outline-variant/30 p-3.5 flex flex-col justify-between">
              <span className="text-label-meta font-mono text-on-surface-variant uppercase tracking-wider">
                VERTICAL SHEAR
              </span>
              <div className="my-1.5">
                <div className="font-mono text-telemetry-lg text-secondary font-bold">
                  {storm.shear}
                </div>
                <div className="text-label-code font-mono text-emerald-400 font-medium">
                  {storm.shearStatus}
                </div>
              </div>
              <span className="text-[10px] font-mono text-on-surface-variant/70">
                200–850 hPa Deep Layer
              </span>
            </div>

            {/* Card 3: TRANSLATION SPD */}
            <div className="bg-surface-container rounded-xl border border-outline-variant/30 p-3.5 flex flex-col justify-between">
              <span className="text-label-meta font-mono text-on-surface-variant uppercase tracking-wider">
                TRANSLATION SPD
              </span>
              <div className="my-1.5">
                <div className="font-mono text-telemetry-lg text-on-surface font-bold">
                  {storm.translation}
                </div>
                <div className="text-label-code font-mono text-on-surface-variant">
                  {storm.heading}
                </div>
              </div>
              <span className="text-[10px] font-mono text-on-surface-variant/70">
                Steering Flow 500 hPa
              </span>
            </div>

            {/* Card 4: OCEAN HEAT CONT */}
            <div className="bg-surface-container rounded-xl border border-outline-variant/30 p-3.5 flex flex-col justify-between">
              <span className="text-label-meta font-mono text-on-surface-variant uppercase tracking-wider">
                OCEAN HEAT CONT
              </span>
              <div className="my-1.5">
                <div className="font-mono text-telemetry-lg text-tertiary font-bold">
                  {storm.ohc}
                </div>
                <div className="text-label-code font-mono text-tertiary font-medium">
                  {storm.ohcStatus}
                </div>
              </div>
              <span className="text-[10px] font-mono text-on-surface-variant/70">
                Loop Current Eddy
              </span>
            </div>
          </div>
        </div>

        {/* =========================================================
            RIGHT COLUMN (lg:col-span-5)
        ========================================================= */}
        <div className="lg:col-span-5 space-y-6">
          {/* 1. Primary Estimation Hero Display */}
          <div className="bg-surface-container-high rounded-xl border border-outline-variant/40 p-6 relative overflow-hidden shadow-[0_4px_28px_rgba(255,180,171,0.08)]">
            {/* Subtle Glow Accents */}
            <div className="absolute -top-12 -right-12 w-48 h-48 bg-error/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-10 -left-10 w-44 h-44 bg-primary/10 rounded-full blur-3xl pointer-events-none" />

            {/* Header: Label & Status Badge */}
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant/30 relative z-10">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-lg">
                  radar
                </span>
                <span className="font-mono text-label-meta tracking-widest text-on-surface-variant uppercase font-semibold">
                  PRIMARY ENSEMBLE ESTIMATION
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 tracking-wider flex items-center gap-1 shadow-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                PASS: CONFIRMED
              </span>
            </div>

            {/* Giant Speed Metric */}
            <div className="mt-4 flex items-baseline gap-2 relative z-10">
              <span className="text-[64px] sm:text-[76px] font-mono font-bold tracking-tight text-primary leading-none">
                {storm.windSpeed}
              </span>
              <span className="text-2xl font-mono text-on-surface-variant font-bold">
                KTS
              </span>
            </div>

            {/* Confidence & Conversions */}
            <div className="mt-2 flex flex-wrap items-center gap-2 font-mono text-body-sm relative z-10">
              <span className="text-secondary font-semibold">
                95% CI: {storm.ci}
              </span>
              <span className="text-outline-variant">•</span>
              <span className="text-on-surface-variant">
                ({storm.mph} mph • {storm.kmh} km/h)
              </span>
            </div>

            {/* Category Banner with pulse icon */}
            <div className="mt-4 bg-error/15 border border-error/40 text-error rounded-lg px-4 py-3 flex items-center justify-between relative z-10">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-2xl text-error animate-pulse">
                  crisis_alert
                </span>
                <span className="font-headline-sm font-bold tracking-wide">
                  {storm.category}
                </span>
              </div>
              <span className="font-mono text-label-code text-error/90 font-semibold">
                {storm.categoryBand}
              </span>
            </div>

            {/* Confidence Meter Bar with colored segments */}
            <div className="mt-5 space-y-2 relative z-10">
              <div className="flex items-center justify-between font-mono text-label-meta text-on-surface-variant uppercase">
                <span>Intensity Scale (Saffir-Simpson)</span>
                <span className="text-primary font-bold">
                  {storm.windSpeed} kts (Cat {storm.windSpeed >= 137 ? "5" : "4"})
                </span>
              </div>

              {/* Segmented Bar */}
              <div className="grid grid-cols-6 gap-1 h-3 rounded-md overflow-hidden bg-surface-container-lowest p-0.5 border border-outline-variant/30">
                <div
                  className="bg-emerald-500 rounded-sm"
                  title="Tropical Depression (<=33 kts)"
                ></div>
                <div
                  className="bg-yellow-500 rounded-sm"
                  title="Tropical Storm (34-63 kts)"
                ></div>
                <div
                  className="bg-orange-500 rounded-sm"
                  title="Category 1 (64-82 kts)"
                ></div>
                <div
                  className="bg-orange-600 rounded-sm"
                  title="Category 2 (83-95 kts)"
                ></div>
                <div
                  className="bg-red-500 rounded-sm"
                  title="Category 3 (96-112 kts)"
                ></div>
                <div
                  className="bg-red-700 rounded-sm relative flex items-center justify-center ring-2 ring-primary ring-offset-1 ring-offset-surface-container-high"
                  title="Category 4/5 (>=113 kts) Active"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping"></span>
                </div>
              </div>
              <div className="flex justify-between font-mono text-[9px] text-on-surface-variant/70">
                <span>TD</span>
                <span>TS</span>
                <span>CAT 1</span>
                <span>CAT 2</span>
                <span>CAT 3</span>
                <span className="text-error font-semibold">CAT 4/5</span>
              </div>
            </div>
          </div>

          {/* 2. Atmospheric Feature Breakdown (2x2 grid) */}
          <div className="grid grid-cols-2 gap-3">
            {/* Box 1: EST. MIN CENTRAL PRESSURE */}
            <div className="bg-surface-container rounded-xl border border-outline-variant/30 p-4">
              <div className="text-label-meta font-mono text-on-surface-variant uppercase tracking-wider">
                EST. MIN CENTRAL PRESSURE
              </div>
              <div className="mt-2 font-mono text-telemetry-lg text-error font-bold">
                {storm.pressure} hPa
              </div>
              <div className="mt-1 text-label-code font-mono text-error flex items-center gap-1">
                {storm.pressureNote}
              </div>
            </div>

            {/* Box 2: EYE DIAMETER */}
            <div className="bg-surface-container rounded-xl border border-outline-variant/30 p-4">
              <div className="text-label-meta font-mono text-on-surface-variant uppercase tracking-wider">
                EYE DIAMETER
              </div>
              <div className="mt-2 font-mono text-telemetry-lg text-secondary font-bold">
                {storm.eyeDiameter}
              </div>
              <div className="mt-1 text-label-code font-mono text-secondary">
                {storm.eyeDiameterNote}
              </div>
            </div>

            {/* Box 3: CDO SYMMETRY SCORE */}
            <div className="bg-surface-container rounded-xl border border-outline-variant/30 p-4">
              <div className="text-label-meta font-mono text-on-surface-variant uppercase tracking-wider">
                CDO SYMMETRY SCORE
              </div>
              <div className="mt-2 font-mono text-telemetry-lg text-primary font-bold">
                {storm.cdoSymmetry}
              </div>
              <div className="mt-1 text-label-code font-mono text-primary">
                {storm.cdoSymmetryNote}
              </div>
            </div>

            {/* Box 4: DVORAK T-NUMBER EQUIV */}
            <div className="bg-surface-container rounded-xl border border-outline-variant/30 p-4">
              <div className="text-label-meta font-mono text-on-surface-variant uppercase tracking-wider">
                DVORAK T-NUMBER EQUIV
              </div>
              <div className="mt-2 font-mono text-telemetry-lg text-tertiary font-bold">
                {storm.dvorak}
              </div>
              <div className="mt-1 text-label-code font-mono text-tertiary">
                {storm.dvorakNote}
              </div>
            </div>
          </div>

          {/* 3. Model Architecture Comparison (2 rows) */}
          <div className="bg-surface-container rounded-xl border border-outline-variant/30 p-4 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-outline-variant/30">
              <span className="font-mono text-label-meta tracking-wider text-on-surface-variant uppercase font-semibold flex items-center gap-1.5">
                <span className="material-symbols-outlined text-sm text-primary">
                  compare_arrows
                </span>
                MODEL ARCHITECTURE COMPARISON
              </span>
              <span className="text-[10px] font-mono text-on-surface-variant">
                TEST SET VALIDATION
              </span>
            </div>

            {/* Row 1: ResNet-18 Baseline */}
            <div className="p-3 bg-surface-container-low rounded-lg border border-outline-variant/30 flex items-center justify-between gap-3">
              <div>
                <div className="font-inter text-body-sm font-semibold text-on-surface">
                  ResNet-18 Baseline
                </div>
                <div className="font-mono text-label-code text-on-surface-variant">
                  Single-frame Static IR • 11.2M Params
                </div>
              </div>
              <div className="text-right">
                <div className="font-mono text-headline-sm font-bold text-on-surface">
                  {storm.baselineSpeed} kts
                </div>
                <div className="font-mono text-label-code text-on-surface-variant">
                  RMSE {storm.baselineRmse} kts • {storm.baselineLatency}
                </div>
              </div>
            </div>

            {/* Row 2: Temporal CNN + GRU (Active highlighted) */}
            <div className="p-3 bg-primary/10 rounded-lg border border-primary/40 flex items-center justify-between gap-3 shadow-[0_0_12px_rgba(76,215,246,0.12)]">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-inter text-body-sm font-bold text-primary">
                    Temporal CNN + GRU
                  </span>
                  <span className="bg-primary/20 text-primary border border-primary/40 text-[9px] px-1.5 py-0.2 rounded font-mono font-bold tracking-wider uppercase">
                    Active Lead
                  </span>
                </div>
                <div className="font-mono text-label-code text-on-surface-variant">
                  6-hour Trajectory Sequence (T-6 to T0)
                </div>
              </div>
              <div className="text-right">
                <div className="font-mono text-headline-sm font-bold text-primary">
                  {storm.temporalSpeed} kts
                </div>
                <div className="font-mono text-label-code text-secondary font-medium">
                  RMSE {storm.temporalRmse} kts • {storm.temporalLatency}
                </div>
              </div>
            </div>
          </div>

          {/* 4. Action Buttons */}
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Primary Download Report Button */}
              <button
                onClick={() => {
                  alert(
                    `Generating report for ${storm.name} (${storm.code}) — 115 kts Cat 4 estimation.`
                  );
                }}
                className="w-full bg-primary text-on-primary font-inter font-semibold rounded-lg py-2.5 px-4 flex items-center justify-center gap-2 text-body-sm hover:bg-secondary transition-all shadow-[0_0_16px_rgba(76,215,246,0.3)] active:scale-95 cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">
                  download
                </span>
                <span>Download Report (JSON/PDF)</span>
              </button>

              {/* Surface Export GeoTIFF Button */}
              <button
                onClick={() => {
                  alert(
                    `Exporting GeoTIFF bundle for ${storm.code} with saliency layers.`
                  );
                }}
                className="w-full bg-surface-container-high hover:bg-surface-container-highest border border-outline-variant/50 text-on-surface font-inter font-medium rounded-lg py-2.5 px-4 flex items-center justify-center gap-2 text-body-sm transition-all active:scale-95 cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg text-primary">
                  grid_on
                </span>
                <span>Export GeoTIFF</span>
              </button>
            </div>

            {/* Curl Command Copy Button */}
            <div className="bg-surface-container-low rounded-lg border border-outline-variant/40 p-2.5 flex items-center justify-between gap-3 font-mono text-label-code">
              <div className="flex items-center gap-2 truncate text-on-surface-variant">
                <span className="text-primary font-bold">$</span>
                <span className="truncate">
                  curl -X POST &quot;https://api.cyclone.ai/v1/infer&quot; -F
                  &quot;image=@{storm.code.toLowerCase()}_ch13.nc&quot;
                </span>
              </div>
              <button
                onClick={handleCopyCurl}
                className="px-2.5 py-1 bg-surface-container-high hover:bg-surface-container-highest rounded text-on-surface hover:text-primary transition-colors flex items-center gap-1 shrink-0 border border-outline-variant/30 cursor-pointer"
                title="Copy curl command"
              >
                <span className="material-symbols-outlined text-sm">
                  {copiedCurl ? "check" : "content_copy"}
                </span>
                <span className="text-[10px] font-semibold">
                  {copiedCurl ? "Copied" : "Copy cURL"}
                </span>
              </button>
            </div>
          </div>

          {/* 5. Research Warning Callout */}
          <div className="bg-surface-container-low rounded-xl border border-tertiary/30 p-4 flex items-start gap-3">
            <span className="material-symbols-outlined text-tertiary text-2xl shrink-0 mt-0.5">
              verified_user
            </span>
            <div className="space-y-1">
              <div className="font-headline-sm text-tertiary font-semibold flex items-center gap-2">
                Research Benchmark Model
              </div>
              <p className="font-inter text-body-sm text-on-surface-variant leading-relaxed">
                Trained on the DrivenData tropical storm satellite dataset
                (GOES-East/West Band 13 Clean IR) with ECMWF ERA5 reanalysis
                atmospheric priors. Strictly intended for academic evaluation
                and machine learning benchmark reproduction. For official
                hurricane warnings and evacuation protocols, refer directly to
                the National Hurricane Center (NHC) or JTWC.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
