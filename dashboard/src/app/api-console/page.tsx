"use client";

import { useState } from "react";

interface Endpoint {
  method: "GET" | "POST";
  path: string;
  description: string;
  responseStatus: string;
}

const ENDPOINTS: Endpoint[] = [
  {
    method: "GET",
    path: "/health",
    description: "System heartbeat, Torch CUDA driver & active model state",
    responseStatus: "200 OK",
  },
  {
    method: "GET",
    path: "/api/v1/samples",
    description: "Query and filter verified GOES-16 IR satellite tensor samples",
    responseStatus: "200 OK",
  },
  {
    method: "GET",
    path: "/api/v1/samples/{id}/image",
    description: "Retrieve raw single-channel infrared matrix with calibration",
    responseStatus: "200 OK",
  },
  {
    method: "GET",
    path: "/api/v1/storms",
    description: "Full catalog of tracked North Atlantic & Pacific storms",
    responseStatus: "200 OK",
  },
  {
    method: "GET",
    path: "/api/v1/storms/{id}/timeline",
    description: "Chronological intensity timeline with best-track validation",
    responseStatus: "200 OK",
  },
  {
    method: "GET",
    path: "/api/v1/models/active",
    description: "Active model weights, architecture metadata & hyperparameters",
    responseStatus: "200 OK",
  },
  {
    method: "POST",
    path: "/api/v1/predictions",
    description: "Deep neural regression inference for storm wind speed",
    responseStatus: "200 OK",
  },
];

type CodeTab = "python" | "curl" | "typescript";

export default function ApiConsolePage() {
  const [selectedEndpointPath, setSelectedEndpointPath] = useState<string>(
    "/api/v1/predictions"
  );
  const [returnSaliency, setReturnSaliency] = useState<boolean>(true);
  const [confidenceLevel, setConfidenceLevel] = useState<number>(95);
  const [activeCodeTab, setActiveCodeTab] = useState<CodeTab>("python");
  const [copied, setCopied] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [requestTimestamp, setRequestTimestamp] = useState<string>("14.8ms");

  const selectedEndpoint =
    ENDPOINTS.find((ep) => ep.path === selectedEndpointPath) || ENDPOINTS[6];

  const handleReset = () => {
    setReturnSaliency(true);
    setConfidenceLevel(95);
    setSelectedEndpointPath("/api/v1/predictions");
    setRequestTimestamp("14.8ms");
  };

  const handleSendRequest = () => {
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      const randomizedLatency = (13.5 + Math.random() * 2.5).toFixed(1);
      setRequestTimestamp(`${randomizedLatency}ms`);
    }, 320);
  };

  const getCurlCode = () => {
    if (selectedEndpoint.method === "GET") {
      return `curl -X GET "http://localhost:8000${selectedEndpoint.path}" \\
  -H "Accept: application/json"`;
    }
    return `curl -X POST "http://localhost:8000/api/v1/predictions" \\
  -H "Content-Type: application/json" \\
  -d '{
    "sample_id": "AL092021_0481",
    "model": "resnet18_baseline",
    "features": ["ir_enhanced"],
    "return_saliency": ${returnSaliency},
    "confidence_level": ${(confidenceLevel / 100).toFixed(2)}
  }'`;
  };

  const getPythonCode = () => {
    if (selectedEndpoint.method === "GET") {
      return `import requests

url = "http://localhost:8000${selectedEndpoint.path}"
headers = {"Accept": "application/json"}

response = requests.get(url, headers=headers)
payload = response.json()
print("Response:", payload)`;
    }
    return `import requests

url = "http://localhost:8000/api/v1/predictions"
payload = {
    "sample_id": "AL092021_0481",
    "model": "resnet18_baseline",
    "features": ["ir_enhanced"],
    "return_saliency": ${returnSaliency ? "True" : "False"},
    "confidence_level": ${(confidenceLevel / 100).toFixed(2)},
}
headers = {"Content-Type": "application/json"}

response = requests.post(url, json=payload, headers=headers)
inference = response.json()
print(f"Predicted: {inference['predicted_knots']} kts ({inference['category']})")`;
  };

  const getTypeScriptCode = () => {
    if (selectedEndpoint.method === "GET") {
      return `const response = await fetch("http://localhost:8000${selectedEndpoint.path}", {
  method: "GET",
  headers: { "Accept": "application/json" },
});

const data = await response.json();
console.log("Telemetry Payload:", data);`;
    }
    return `interface PredictionRequest {
  sample_id: string;
  model: string;
  features: string[];
  return_saliency: boolean;
  confidence_level: number;
}

interface PredictionResponse {
  predicted_knots: number;
  category: string;
  error_margin: number;
  inference_time_ms: number;
  storm_name: string;
  confidence_interval: [number, number];
  gradcam_token: string | null;
}

const response = await fetch("http://localhost:8000/api/v1/predictions", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    sample_id: "AL092021_0481",
    model: "resnet18_baseline",
    features: ["ir_enhanced"],
    return_saliency: ${returnSaliency},
    confidence_level: ${(confidenceLevel / 100).toFixed(2)},
  }),
});

const data: PredictionResponse = await response.json();
console.log(\`Estimated: \${data.predicted_knots} kts [\${data.category}]\`);`;
  };

  const handleCopyCode = () => {
    let textToCopy = "";
    if (activeCodeTab === "python") textToCopy = getPythonCode();
    else if (activeCodeTab === "curl") textToCopy = getCurlCode();
    else textToCopy = getTypeScriptCode();

    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full flex flex-col bg-background text-on-surface">
      {/* Top: System Diagnostic Header Strip */}
      <section className="w-full bg-surface-container-lowest border-b border-outline-variant/30 px-gutter py-2 flex flex-wrap items-center justify-between gap-space-sm font-mono text-label-code text-on-surface-variant">
        {/* Left Side */}
        <div className="flex items-center gap-space-sm flex-wrap">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
          </span>
          <span className="text-on-surface font-inter font-semibold text-body-sm tracking-tight">
            Inference Host Cluster
          </span>
          <span className="text-outline-variant">|</span>
          <span className="text-on-surface-variant font-mono">
            NODE-US-EAST-TORCH-01
          </span>
          <span className="text-outline-variant">|</span>
          <span className="text-tertiary font-mono font-semibold flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-tertiary"></span>
            ENV: PRODUCTION-METEOROLOGY
          </span>
        </div>

        {/* Right Side */}
        <div className="flex items-center gap-space-md flex-wrap text-on-surface-variant">
          <span className="flex items-center gap-1">
            <span className="material-symbols-outlined text-[15px] text-primary">
              memory
            </span>
            <span className="font-mono">CUDA SM: 128 CORES</span>
          </span>
          <span className="text-outline-variant">•</span>
          <span className="flex items-center gap-1">
            <span className="material-symbols-outlined text-[15px] text-primary">
              hub
            </span>
            <span className="font-mono">PORT: 8000 (HTTP/2.0)</span>
          </span>
          <span className="text-outline-variant">•</span>
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>
            <span className="font-mono">UPTIME: 14d 06h 41m</span>
          </span>
        </div>
      </section>

      {/* Main Workspace Body */}
      <div className="p-gutter lg:p-margin space-y-space-lg max-w-[1720px] w-full mx-auto">
        {/* Telemetry HUD Grid (5 cards) */}
        <section className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-space-md">
          {/* Card 1 - FastAPI Core */}
          <div className="bg-surface-container-low border border-outline-variant/30 rounded-xl p-space-md flex flex-col justify-between hover:border-outline-variant/60 transition-colors shadow-sm">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="font-inter text-body-sm font-semibold text-on-surface">
                  FastAPI Core
                </span>
                <span className="px-2 py-0.5 rounded font-mono text-label-meta bg-primary-container/20 text-primary border border-primary/30">
                  v0.4.1
                </span>
              </div>
              <div className="my-2 flex items-baseline gap-2">
                <span className="font-mono text-telemetry-lg font-bold text-primary tracking-wider">
                  ONLINE
                </span>
                <span className="font-mono text-label-code text-on-surface-variant">
                  99.98%
                </span>
              </div>
              <div className="w-full bg-surface-container rounded-full h-1.5 overflow-hidden mb-2">
                <div className="bg-primary h-full rounded-full w-[99%]"></div>
              </div>
            </div>
            <div className="pt-2 border-t border-outline-variant/20 font-mono text-label-code text-on-surface-variant flex items-center justify-between">
              <span>Uvicorn ASGI 4 workers</span>
              <span className="material-symbols-outlined text-xs text-primary">
                check_circle
              </span>
            </div>
          </div>

          {/* Card 2 - Compute Engine */}
          <div className="bg-surface-container-low border border-outline-variant/30 rounded-xl p-space-md flex flex-col justify-between hover:border-outline-variant/60 transition-colors shadow-sm">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="font-inter text-body-sm font-semibold text-on-surface">
                  Compute Engine
                </span>
                <span className="px-2 py-0.5 rounded font-mono text-label-meta bg-secondary/15 text-secondary border border-secondary/30">
                  TORCH 2.2.0
                </span>
              </div>
              <div className="my-2">
                <span className="font-mono text-telemetry-lg font-bold text-on-surface">
                  RTX 4090
                </span>
              </div>
              <div className="font-mono text-label-code text-on-surface-variant mb-2">
                CUDA 12.1 • cuDNN 8.9.2
              </div>
            </div>
            <div className="pt-2 border-t border-outline-variant/20 flex items-center justify-between font-mono text-label-code">
              <span className="text-on-surface-variant">ARCH: Ada Lovelace</span>
              <span className="text-primary font-semibold">FP16 AMP</span>
            </div>
          </div>

          {/* Card 3 - Inference Speed */}
          <div className="bg-surface-container-low border border-outline-variant/30 rounded-xl p-space-md flex flex-col justify-between hover:border-outline-variant/60 transition-colors shadow-sm">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="font-inter text-body-sm font-semibold text-on-surface">
                  Inference Speed
                </span>
                <span className="flex items-center gap-0.5 px-2 py-0.5 rounded font-mono text-label-meta bg-primary/10 text-primary border border-primary/30">
                  <span className="material-symbols-outlined text-[13px]">
                    trending_down
                  </span>
                  -0.4ms
                </span>
              </div>
              <div className="my-2 flex items-baseline gap-1.5">
                <span className="font-mono text-telemetry-lg font-bold text-secondary">
                  14.2
                </span>
                <span className="font-mono text-body-sm text-on-surface-variant">
                  ms / req
                </span>
              </div>
              <div className="w-full bg-surface-container rounded-full h-1.5 overflow-hidden mb-2">
                <div className="bg-secondary h-full rounded-full w-[24%]"></div>
              </div>
            </div>
            <div className="pt-2 border-t border-outline-variant/20 font-mono text-label-code text-on-surface-variant">
              p99: 18.1ms • p50: 12.9ms
            </div>
          </div>

          {/* Card 4 - Memory Banks */}
          <div className="bg-surface-container-low border border-outline-variant/30 rounded-xl p-space-md flex flex-col justify-between hover:border-outline-variant/60 transition-colors shadow-sm">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-inter text-body-sm font-semibold text-on-surface">
                  Memory Banks
                </span>
                <span className="px-2 py-0.5 rounded font-mono text-label-meta bg-surface-container-high text-on-surface-variant border border-outline-variant/30">
                  14.1% ALLOC
                </span>
              </div>
              {/* VRAM */}
              <div className="flex items-center justify-between font-mono text-label-code mb-1">
                <span className="text-on-surface-variant">VRAM</span>
                <span className="text-secondary font-semibold">3.4 / 24 GB</span>
              </div>
              <div className="w-full bg-surface-container rounded-full h-1 mb-2 overflow-hidden">
                <div className="bg-secondary h-full rounded-full w-[14%]"></div>
              </div>
              {/* HOST RAM */}
              <div className="flex items-center justify-between font-mono text-label-code mb-1">
                <span className="text-on-surface-variant">HOST RAM</span>
                <span className="text-primary font-semibold">4.8 / 32 GB</span>
              </div>
              <div className="w-full bg-surface-container rounded-full h-1 mb-2 overflow-hidden">
                <div className="bg-primary h-full rounded-full w-[15%]"></div>
              </div>
            </div>
            <div className="pt-1.5 border-t border-outline-variant/20 font-mono text-label-code text-on-surface-variant truncate">
              Zero copy mapped tensor buffers
            </div>
          </div>

          {/* Card 5 - Active Manifest */}
          <div className="bg-surface-container-low border border-outline-variant/30 rounded-xl p-space-md flex flex-col justify-between hover:border-outline-variant/60 transition-colors shadow-sm">
            <div>
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-sm text-tertiary">
                    database
                  </span>
                  <span className="font-inter text-body-sm font-semibold text-on-surface">
                    Active Manifest
                  </span>
                </div>
                <span
                  className="font-mono text-label-code text-primary truncate max-w-[105px]"
                  title="val_storms_2023.csv"
                >
                  val_storms_2023.csv
                </span>
              </div>
              <div className="my-2 flex items-baseline gap-2">
                <span className="font-mono text-telemetry-lg font-bold text-on-surface">
                  3,840
                </span>
              </div>
              <div className="font-inter text-label-code text-on-surface-variant mb-2">
                verified IR satellite tensors
              </div>
            </div>
            <div className="pt-2 border-t border-outline-variant/20 flex items-center justify-between font-mono text-label-code">
              <span className="text-on-surface-variant">NOAA-NHC BEST TRACK</span>
              <span className="text-tertiary font-semibold flex items-center gap-1">
                <span className="material-symbols-outlined text-[13px]">
                  verified
                </span>
                VALIDATED
              </span>
            </div>
          </div>
        </section>

        {/* Primary Interactive Split Workspace (12-col grid, 4 + 8) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg items-start">
          {/* Left Column (lg:col-span-4) */}
          <div className="lg:col-span-4 space-y-space-lg">
            {/* API Endpoints List Card */}
            <div className="bg-surface-container-low border border-outline-variant/30 rounded-xl p-space-md shadow-sm">
              <div className="flex items-center justify-between pb-space-sm border-b border-outline-variant/20 mb-space-sm">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-surface-container flex items-center justify-center text-primary">
                    <span className="material-symbols-outlined text-base">
                      api
                    </span>
                  </div>
                  <h3 className="font-inter text-headline-sm font-semibold text-on-surface">
                    API Endpoints
                  </h3>
                </div>
                <span className="px-2 py-0.5 rounded font-mono text-label-meta bg-surface-container text-on-surface-variant border border-outline-variant/30">
                  7 registered
                </span>
              </div>

              {/* Endpoints List */}
              <div className="space-y-1.5">
                {ENDPOINTS.map((ep) => {
                  const isSelected = selectedEndpointPath === ep.path;
                  return (
                    <button
                      key={ep.path}
                      onClick={() => setSelectedEndpointPath(ep.path)}
                      className={`w-full text-left p-space-sm rounded-lg border transition-all flex items-center justify-between group cursor-pointer ${
                        isSelected
                          ? "bg-primary/10 border-primary/50 shadow-[0_0_14px_rgba(76,215,246,0.14)] text-on-surface"
                          : "bg-surface-container-lowest/60 border-outline-variant/20 hover:border-outline-variant/40 hover:bg-surface-container"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`px-2 py-0.5 rounded font-mono text-label-code font-bold ${
                            ep.method === "POST"
                              ? isSelected
                                ? "bg-primary text-on-primary shadow-sm"
                                : "bg-primary/20 text-primary border border-primary/40"
                              : "bg-secondary/15 text-secondary border border-secondary/30"
                          }`}
                        >
                          {ep.method}
                        </span>
                        <div className="min-w-0">
                          <div
                            className={`font-mono text-label-code truncate ${
                              isSelected
                                ? "text-primary font-semibold"
                                : "text-on-surface"
                            }`}
                          >
                            {ep.path}
                          </div>
                          <div className="text-[11px] text-on-surface-variant truncate font-inter">
                            {ep.description}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`material-symbols-outlined text-sm transition-transform shrink-0 ml-1.5 ${
                          isSelected
                            ? "text-primary translate-x-0.5"
                            : "text-on-surface-variant group-hover:text-primary group-hover:translate-x-0.5"
                        }`}
                      >
                        arrow_forward
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* OpenAPI Reference Footer */}
              <div className="mt-space-md pt-space-sm border-t border-outline-variant/20 flex items-center justify-between text-label-code">
                <div className="flex items-center gap-1.5 text-on-surface-variant min-w-0">
                  <span className="material-symbols-outlined text-sm text-tertiary">
                    description
                  </span>
                  <span className="truncate">OpenAPI 3.1 & Swagger schema</span>
                </div>
                <a
                  href="#docs"
                  onClick={(e) => {
                    e.preventDefault();
                    window.open("/docs", "_blank");
                  }}
                  className="text-primary font-mono text-label-code hover:underline flex items-center gap-1 shrink-0 ml-2"
                >
                  <span>/docs.json</span>
                  <span className="material-symbols-outlined text-xs">
                    open_in_new
                  </span>
                </a>
              </div>
            </div>

            {/* Pipeline Ingestion Status Card */}
            <div className="bg-surface-container-low border border-outline-variant/30 rounded-xl p-space-md shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-base text-primary">
                    satellite_alt
                  </span>
                  <h3 className="font-inter text-headline-sm font-semibold text-on-surface">
                    GOES-16 Full Disk Stream
                  </h3>
                </div>
                <span className="flex items-center gap-1 text-label-meta font-mono text-primary bg-primary/10 px-2 py-0.5 rounded border border-primary/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>
                  LIVE FEED
                </span>
              </div>

              {/* Satellite Image with Overlays */}
              <div className="relative rounded-lg overflow-hidden border border-outline-variant/30 my-3 group">
                <img
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuCQEI_IstjKMTFhX3mwmez11e1nB8sJZyPPYHOP8aCTfR-KEtA5csA7opQsL9khlr841WxdlAsBjp_BzyNokZrTKUWKXZEH4q9x4UkpTG38Kyne0P2nbsOivgxM7gy4byHQtB_O_Y6Eme77yxCStRU1whK7TsR9ZfUq5vhVpD3UVZp_27qJAMmE5WTjqvFvRG5YeK8RIOhL-Zq7OR-BlY1-6004KDc7dSK3TsygKAF2"
                  alt="GOES-16 Full Disk Stream"
                  className="w-full h-44 object-cover object-center group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-surface-container-lowest/90 via-surface-container-lowest/25 to-transparent"></div>

                {/* Top Badges */}
                <div className="absolute top-2 left-2 flex items-center gap-1.5 flex-wrap">
                  <span className="px-2 py-0.5 rounded font-mono text-label-meta bg-primary/25 backdrop-blur-md text-primary border border-primary/50 font-bold shadow-sm">
                    AL092021_0481
                  </span>
                  <span className="px-2 py-0.5 rounded font-mono text-label-meta bg-tertiary/25 backdrop-blur-md text-tertiary border border-tertiary/50 font-bold shadow-sm flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-tertiary animate-ping"></span>
                    CAT 4 INTENSIFYING
                  </span>
                </div>

                {/* Bottom Metadata */}
                <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between font-mono text-label-meta text-on-surface-variant">
                  <span className="bg-surface-container-lowest/80 px-2 py-0.5 rounded backdrop-blur-sm">
                    HURRICANE IDA (2021)
                  </span>
                  <span className="bg-surface-container-lowest/80 px-2 py-0.5 rounded backdrop-blur-sm text-secondary">
                    T-0 SYNOPTIC
                  </span>
                </div>
              </div>

              {/* 2x2 Info Grid */}
              <div className="grid grid-cols-2 gap-space-sm bg-surface-container-lowest/60 p-space-sm rounded-lg border border-outline-variant/20 font-mono">
                <div>
                  <div className="text-label-meta text-on-surface-variant uppercase tracking-wider">
                    FOV CHANNELS
                  </div>
                  <div className="text-label-code text-on-surface font-semibold mt-0.5 truncate">
                    Ch13 Clean IR (10.3µm)
                  </div>
                </div>
                <div>
                  <div className="text-label-meta text-on-surface-variant uppercase tracking-wider">
                    SUBSAMPLED GRID
                  </div>
                  <div className="text-label-code text-on-surface font-semibold mt-0.5">
                    512 x 512 Tensor
                  </div>
                </div>
                <div>
                  <div className="text-label-meta text-on-surface-variant uppercase tracking-wider">
                    CALIBRATION
                  </div>
                  <div className="text-label-code text-on-surface font-semibold mt-0.5 truncate">
                    Radiance → Temp (K)
                  </div>
                </div>
                <div>
                  <div className="text-label-meta text-on-surface-variant uppercase tracking-wider">
                    STREAM STATUS
                  </div>
                  <div className="text-label-code text-secondary font-semibold mt-0.5 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-secondary"></span>
                    <span>1.2s Real-time</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column (lg:col-span-8) */}
          <div className="lg:col-span-8 space-y-space-lg">
            {/* Active Runner HUD Container */}
            <div className="bg-surface-container-low border border-outline-variant/30 rounded-xl p-space-md shadow-sm space-y-space-md">
              {/* Header Bar */}
              <div className="flex flex-wrap items-center justify-between gap-space-sm pb-space-sm border-b border-outline-variant/20">
                <div className="flex flex-wrap items-center gap-space-sm">
                  <span
                    className={`px-2.5 py-1 rounded font-mono text-label-code font-bold shadow-sm ${
                      selectedEndpoint.method === "POST"
                        ? "bg-primary text-on-primary"
                        : "bg-secondary text-on-secondary"
                    }`}
                  >
                    {selectedEndpoint.method}
                  </span>
                  <span className="font-mono text-headline-sm font-bold text-on-surface">
                    {selectedEndpoint.path}
                  </span>
                  <span className="px-2 py-0.5 rounded font-mono text-label-meta bg-surface-container-high text-on-surface-variant border border-outline-variant/30">
                    INFERENCE REQ
                  </span>
                </div>

                <div className="flex items-center gap-space-sm">
                  <button
                    onClick={handleReset}
                    className="px-space-md py-1.5 rounded-lg border border-outline-variant/40 bg-surface-container hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface font-inter text-body-sm transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-sm">
                      restart_alt
                    </span>
                    <span>Reset</span>
                  </button>
                  <button
                    onClick={handleSendRequest}
                    disabled={isSubmitting}
                    className="px-space-lg py-1.5 rounded-lg bg-primary hover:bg-primary/90 text-on-primary font-inter font-semibold text-body-sm shadow-[0_0_16px_rgba(76,215,246,0.3)] transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <>
                        <span className="material-symbols-outlined text-sm animate-spin">
                          refresh
                        </span>
                        <span>Running...</span>
                      </>
                    ) : (
                      <>
                        <span className="material-symbols-outlined text-sm">
                          send
                        </span>
                        <span>Send Request</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Parameter Controls (2-col grid) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md bg-surface-container-lowest/60 p-space-md rounded-lg border border-outline-variant/20">
                {/* Control 1: return_saliency */}
                <div className="flex items-center justify-between p-space-sm bg-surface-container rounded-lg border border-outline-variant/20">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-label-code font-bold text-primary">
                        return_saliency
                      </span>
                      <span className="font-mono text-label-meta text-on-surface-variant">
                        : bool
                      </span>
                    </div>
                    <div className="text-body-sm text-on-surface-variant text-xs font-inter">
                      Compute Grad-CAM activation overlay
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={returnSaliency}
                    onClick={() => setReturnSaliency(!returnSaliency)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer shrink-0 ${
                      returnSaliency ? "bg-primary" : "bg-surface-container-highest"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-on-primary transition-transform shadow-sm ${
                        returnSaliency ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>

                {/* Control 2: confidence_level */}
                <div className="p-space-sm bg-surface-container rounded-lg border border-outline-variant/20 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-label-code font-bold text-primary">
                        confidence_level
                      </span>
                      <span className="font-mono text-label-meta text-on-surface-variant">
                        : float
                      </span>
                    </div>
                    <span className="font-mono text-label-code font-bold text-on-surface bg-surface-container-high px-2 py-0.5 rounded border border-outline-variant/30">
                      {(confidenceLevel / 100).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-label-meta text-on-surface-variant">
                      0.80
                    </span>
                    <input
                      type="range"
                      min={80}
                      max={99}
                      step={1}
                      value={confidenceLevel}
                      onChange={(e) => setConfidenceLevel(Number(e.target.value))}
                      className="w-full h-1.5 bg-surface-container-highest rounded-lg appearance-none cursor-pointer accent-primary"
                    />
                    <span className="font-mono text-label-meta text-on-surface-variant">
                      0.99
                    </span>
                  </div>
                </div>
              </div>

              {/* Split Payload / Response (2-col grid) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
                {/* Left: Payload [JSON] */}
                <div className="flex flex-col rounded-lg border border-outline-variant/20 overflow-hidden bg-surface-container-lowest">
                  <div className="flex items-center justify-between px-space-sm py-2 bg-surface-container border-b border-outline-variant/20">
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-sm text-primary">
                        data_object
                      </span>
                      <span className="font-inter text-body-sm font-semibold text-on-surface">
                        Payload [JSON]
                      </span>
                    </div>
                    <span className="font-mono text-label-meta text-on-surface-variant">
                      application/json
                    </span>
                  </div>

                  <div className="p-space-sm font-mono text-label-code leading-relaxed overflow-x-auto min-h-[195px] flex-1">
                    <pre className="text-on-surface">
                      <code>
                        <span className="text-on-surface-variant">{"{"}</span>
                        {"\n  "}
                        <span className="text-secondary">"sample_id"</span>
                        <span className="text-on-surface-variant">: </span>
                        <span className="text-tertiary">"AL092021_0481"</span>
                        <span className="text-on-surface-variant">,</span>
                        {"\n  "}
                        <span className="text-secondary">"model"</span>
                        <span className="text-on-surface-variant">: </span>
                        <span className="text-tertiary">"resnet18_baseline"</span>
                        <span className="text-on-surface-variant">,</span>
                        {"\n  "}
                        <span className="text-secondary">"features"</span>
                        <span className="text-on-surface-variant">: [</span>
                        <span className="text-tertiary">"ir_enhanced"</span>
                        <span className="text-on-surface-variant">],</span>
                        {"\n  "}
                        <span className="text-secondary">"return_saliency"</span>
                        <span className="text-on-surface-variant">: </span>
                        <span className="text-primary font-semibold">
                          {returnSaliency ? "true" : "false"}
                        </span>
                        <span className="text-on-surface-variant">,</span>
                        {"\n  "}
                        <span className="text-secondary">"confidence_level"</span>
                        <span className="text-on-surface-variant">: </span>
                        <span className="text-tertiary font-semibold">
                          {(confidenceLevel / 100).toFixed(2)}
                        </span>
                        {"\n"}
                        <span className="text-on-surface-variant">{"}"}</span>
                      </code>
                    </pre>
                  </div>

                  <div className="flex items-center justify-between px-space-sm py-1.5 bg-surface-container border-t border-outline-variant/20 font-mono text-label-meta">
                    <span className="text-on-surface-variant">
                      Payload Size: 132 bytes
                    </span>
                    <span className="text-primary flex items-center gap-1">
                      <span className="material-symbols-outlined text-xs">
                        check_circle
                      </span>
                      Validated Schema
                    </span>
                  </div>
                </div>

                {/* Right: Response Payload */}
                <div className="flex flex-col rounded-lg border border-outline-variant/20 overflow-hidden bg-surface-container-lowest">
                  <div className="flex items-center justify-between px-space-sm py-2 bg-surface-container border-b border-outline-variant/20">
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-sm text-secondary">
                        output
                      </span>
                      <span className="font-inter text-body-sm font-semibold text-on-surface">
                        Response Payload
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded font-mono text-label-meta bg-primary/20 text-primary border border-primary/40 font-bold">
                        200 OK
                      </span>
                      <span className="font-mono text-label-meta text-secondary flex items-center gap-0.5">
                        <span className="material-symbols-outlined text-xs">
                          timer
                        </span>
                        {requestTimestamp}
                      </span>
                    </div>
                  </div>

                  <div className="p-space-sm font-mono text-label-code leading-relaxed overflow-x-auto min-h-[195px] flex-1">
                    <pre className="text-on-surface">
                      <code>
                        <span className="text-on-surface-variant">{"{"}</span>
                        {"\n  "}
                        <span className="text-secondary">"predicted_knots"</span>
                        <span className="text-on-surface-variant">: </span>
                        <span className="text-primary font-bold">115.2</span>
                        <span className="text-on-surface-variant">,</span>
                        {"\n  "}
                        <span className="text-secondary">"category"</span>
                        <span className="text-on-surface-variant">: </span>
                        <span className="text-tertiary font-bold">"Cat 4"</span>
                        <span className="text-on-surface-variant">,</span>
                        {"\n  "}
                        <span className="text-secondary">"error_margin"</span>
                        <span className="text-on-surface-variant">: </span>
                        <span className="text-on-surface">6.2</span>
                        <span className="text-on-surface-variant">,</span>
                        {"\n  "}
                        <span className="text-secondary">"inference_time_ms"</span>
                        <span className="text-on-surface-variant">: </span>
                        <span className="text-secondary">14.8</span>
                        <span className="text-on-surface-variant">,</span>
                        {"\n  "}
                        <span className="text-secondary">"storm_name"</span>
                        <span className="text-on-surface-variant">: </span>
                        <span className="text-tertiary">"IDA"</span>
                        <span className="text-on-surface-variant">,</span>
                        {"\n  "}
                        <span className="text-secondary">
                          "confidence_interval"
                        </span>
                        <span className="text-on-surface-variant">: [</span>
                        <span className="text-on-surface">109.0</span>
                        <span className="text-on-surface-variant">, </span>
                        <span className="text-on-surface">121.4</span>
                        <span className="text-on-surface-variant">],</span>
                        {"\n  "}
                        <span className="text-secondary">"gradcam_token"</span>
                        <span className="text-on-surface-variant">: </span>
                        {returnSaliency ? (
                          <span className="text-tertiary truncate">
                            "s3://cyclone-heatmaps/al092021_0481_cam.npz"
                          </span>
                        ) : (
                          <span className="text-on-surface-variant">null</span>
                        )}
                        {"\n"}
                        <span className="text-on-surface-variant">{"}"}</span>
                      </code>
                    </pre>
                  </div>

                  <div className="flex items-center justify-between px-space-sm py-1.5 bg-surface-container border-t border-outline-variant/20 font-mono text-label-meta">
                    <span className="text-on-surface-variant">
                      Model Confidence: 94.6%
                    </span>
                    <span className="text-secondary flex items-center gap-1">
                      <span className="material-symbols-outlined text-xs">
                        bolt
                      </span>
                      GPU Cache Hit
                    </span>
                  </div>
                </div>
              </div>

              {/* Response Quick Metric Indicators (4 cards) */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-space-sm pt-space-xs">
                {/* Metric 1 */}
                <div className="bg-surface-container-lowest/80 border border-outline-variant/25 rounded-lg p-space-sm">
                  <div className="font-inter text-label-meta text-on-surface-variant uppercase tracking-wider">
                    Estimated Speed
                  </div>
                  <div className="font-mono text-telemetry-lg font-bold text-primary mt-1">
                    115.2 KTS
                  </div>
                  <div className="font-mono text-label-meta text-on-surface-variant mt-0.5">
                    Peak 1-min sustained
                  </div>
                </div>

                {/* Metric 2 */}
                <div className="bg-surface-container-lowest/80 border border-outline-variant/25 rounded-lg p-space-sm">
                  <div className="font-inter text-label-meta text-on-surface-variant uppercase tracking-wider">
                    Saffir-Simpson
                  </div>
                  <div className="font-mono text-telemetry-lg font-bold text-tertiary mt-1">
                    CAT 4 MAJOR
                  </div>
                  <div className="font-mono text-label-meta text-on-surface-variant mt-0.5">
                    Hurr. Force Winds
                  </div>
                </div>

                {/* Metric 3 */}
                <div className="bg-surface-container-lowest/80 border border-outline-variant/25 rounded-lg p-space-sm">
                  <div className="font-inter text-label-meta text-on-surface-variant uppercase tracking-wider">
                    RMSE Margin
                  </div>
                  <div className="font-mono text-telemetry-lg font-bold text-on-surface mt-1">
                    ±6.2 KTS
                  </div>
                  <div className="font-mono text-label-meta text-on-surface-variant mt-0.5">
                    {confidenceLevel}% confidence
                  </div>
                </div>

                {/* Metric 4 */}
                <div className="bg-surface-container-lowest/80 border border-outline-variant/25 rounded-lg p-space-sm">
                  <div className="font-inter text-label-meta text-on-surface-variant uppercase tracking-wider">
                    Execution Pass
                  </div>
                  <div className="font-mono text-telemetry-lg font-bold text-secondary mt-1">
                    14.8 MS
                  </div>
                  <div className="font-mono text-label-meta text-on-surface-variant mt-0.5">
                    TorchScript CUDA
                  </div>
                </div>
              </div>
            </div>

            {/* Client Integration Snippets */}
            <div className="bg-surface-container-low border border-outline-variant/30 rounded-xl p-space-md shadow-sm space-y-space-md">
              <div className="flex flex-wrap items-center justify-between gap-space-sm pb-space-sm border-b border-outline-variant/20">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary text-base">
                      terminal
                    </span>
                    <h3 className="font-inter text-headline-sm font-semibold text-on-surface">
                      Client Integration Snippets
                    </h3>
                  </div>
                  <p className="font-inter text-body-sm text-on-surface-variant mt-0.5">
                    Automate satellite batch processing using native API connectors
                  </p>
                </div>

                {/* Controls (Tabs + Copy) */}
                <div className="flex items-center gap-space-sm">
                  <div className="flex items-center bg-surface-container-lowest p-1 rounded-lg border border-outline-variant/30 font-mono text-label-code">
                    <button
                      onClick={() => setActiveCodeTab("python")}
                      className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${
                        activeCodeTab === "python"
                          ? "bg-primary text-on-primary font-bold shadow-sm"
                          : "text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      Python
                    </button>
                    <button
                      onClick={() => setActiveCodeTab("curl")}
                      className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${
                        activeCodeTab === "curl"
                          ? "bg-primary text-on-primary font-bold shadow-sm"
                          : "text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      cURL
                    </button>
                    <button
                      onClick={() => setActiveCodeTab("typescript")}
                      className={`px-3 py-1 rounded-md transition-colors cursor-pointer ${
                        activeCodeTab === "typescript"
                          ? "bg-primary text-on-primary font-bold shadow-sm"
                          : "text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      TypeScript
                    </button>
                  </div>

                  <button
                    onClick={handleCopyCode}
                    className="px-3 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high border border-outline-variant/30 text-on-surface font-mono text-label-code flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-sm">
                      {copied ? "check" : "content_copy"}
                    </span>
                    <span>{copied ? "COPIED" : "COPY CODE"}</span>
                  </button>
                </div>
              </div>

              {/* Code Display Area */}
              <div className="rounded-lg border border-outline-variant/20 overflow-hidden bg-surface-container-lowest">
                <div className="flex items-center justify-between px-space-sm py-1.5 bg-surface-container border-b border-outline-variant/20 font-mono text-label-meta text-on-surface-variant">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-primary/70"></span>
                    <span>
                      {activeCodeTab === "python"
                        ? "storm_inference_batch.py"
                        : activeCodeTab === "curl"
                        ? "curl_request.sh"
                        : "stormInference.ts"}
                    </span>
                  </div>
                  <span>
                    {activeCodeTab === "python"
                      ? "Python 3.10+ • requests"
                      : activeCodeTab === "curl"
                      ? "Bash / zsh • HTTP/1.1"
                      : "Node 18+ / Browser • fetch"}
                  </span>
                </div>

                <div className="p-space-md font-mono text-label-code leading-relaxed overflow-x-auto max-h-[300px]">
                  {activeCodeTab === "python" && (
                    <pre className="text-on-surface">
                      <code>
                        <span className="text-secondary">import</span> requests
                        {"\n\n"}
                        <span className="text-on-surface-variant">url = </span>
                        <span className="text-tertiary">
                          "http://localhost:8000/api/v1/predictions"
                        </span>
                        {"\n"}
                        <span className="text-on-surface-variant">
                          payload = {"{"}
                        </span>
                        {"\n    "}
                        <span className="text-secondary">"sample_id"</span>:{" "}
                        <span className="text-tertiary">"AL092021_0481"</span>,
                        {"\n    "}
                        <span className="text-secondary">"model"</span>:{" "}
                        <span className="text-tertiary">"resnet18_baseline"</span>,
                        {"\n    "}
                        <span className="text-secondary">"features"</span>: [
                        <span className="text-tertiary">"ir_enhanced"</span>],
                        {"\n    "}
                        <span className="text-secondary">
                          "return_saliency"
                        </span>
                        :{" "}
                        <span className="text-primary font-semibold">
                          {returnSaliency ? "True" : "False"}
                        </span>
                        ,{"\n    "}
                        <span className="text-secondary">
                          "confidence_level"
                        </span>
                        :{" "}
                        <span className="text-tertiary font-semibold">
                          {(confidenceLevel / 100).toFixed(2)}
                        </span>
                        ,{"\n"}
                        <span className="text-on-surface-variant">{"}"}</span>
                        {"\n"}
                        <span className="text-on-surface-variant">
                          headers = {"{"}
                        </span>
                        <span className="text-secondary">"Content-Type"</span>:{" "}
                        <span className="text-tertiary">
                          "application/json"
                        </span>
                        <span className="text-on-surface-variant">{"}"}</span>
                        {"\n\n"}
                        <span className="text-on-surface-variant">
                          response = requests.post(url, json=payload,
                          headers=headers)
                        </span>
                        {"\n"}
                        <span className="text-on-surface-variant">
                          inference = response.json()
                        </span>
                        {"\n"}
                        <span className="text-secondary">print</span>
                        <span className="text-on-surface-variant">(</span>
                        <span className="text-tertiary">
                          f"Predicted: {"{inference['predicted_knots']}"} kts (
                          {"{inference['category']}"})"
                        </span>
                        <span className="text-on-surface-variant">)</span>
                      </code>
                    </pre>
                  )}

                  {activeCodeTab === "curl" && (
                    <pre className="text-on-surface">
                      <code>
                        <span className="text-secondary">curl</span> -X POST{" "}
                        <span className="text-tertiary">
                          "http://localhost:8000/api/v1/predictions"
                        </span>{" "}
                        \
                        {"\n  "}-H{" "}
                        <span className="text-tertiary">
                          "Content-Type: application/json"
                        </span>{" "}
                        \
                        {"\n  "}-d{" "}
                        <span className="text-tertiary">
                          '{`{
    "sample_id": "AL092021_0481",
    "model": "resnet18_baseline",
    "features": ["ir_enhanced"],
    "return_saliency": ${returnSaliency},
    "confidence_level": ${(confidenceLevel / 100).toFixed(2)}
  }`}
                          '
                        </span>
                      </code>
                    </pre>
                  )}

                  {activeCodeTab === "typescript" && (
                    <pre className="text-on-surface">
                      <code>
                        <span className="text-secondary">interface</span>{" "}
                        <span className="text-primary">PredictionRequest</span>{" "}
                        {"{"}
                        {"\n  "}sample_id: <span className="text-secondary">string</span>;
                        {"\n  "}model: <span className="text-secondary">string</span>;
                        {"\n  "}features: <span className="text-secondary">string[]</span>;
                        {"\n  "}return_saliency: <span className="text-secondary">boolean</span>;
                        {"\n  "}confidence_level: <span className="text-secondary">number</span>;
                        {"\n"}{"}"}
                        {"\n\n"}
                        <span className="text-secondary">interface</span>{" "}
                        <span className="text-primary">PredictionResponse</span>{" "}
                        {"{"}
                        {"\n  "}predicted_knots: <span className="text-secondary">number</span>;
                        {"\n  "}category: <span className="text-secondary">string</span>;
                        {"\n  "}error_margin: <span className="text-secondary">number</span>;
                        {"\n  "}inference_time_ms: <span className="text-secondary">number</span>;
                        {"\n  "}storm_name: <span className="text-secondary">string</span>;
                        {"\n  "}confidence_interval: [<span className="text-secondary">number</span>, <span className="text-secondary">number</span>];
                        {"\n  "}gradcam_token: <span className="text-secondary">string | null</span>;
                        {"\n"}{"}"}
                        {"\n\n"}
                        <span className="text-secondary">const</span> response = <span className="text-secondary">await</span> fetch(
                        <span className="text-tertiary">"http://localhost:8000/api/v1/predictions"</span>, {"{"}
                        {"\n  "}method: <span className="text-tertiary">"POST"</span>,
                        {"\n  "}headers: {"{"} <span className="text-tertiary">"Content-Type"</span>: <span className="text-tertiary">"application/json"</span> {"}"},
                        {"\n  "}body: JSON.stringify({"{"}
                        {"\n    "}sample_id: <span className="text-tertiary">"AL092021_0481"</span>,
                        {"\n    "}model: <span className="text-tertiary">"resnet18_baseline"</span>,
                        {"\n    "}features: [<span className="text-tertiary">"ir_enhanced"</span>],
                        {"\n    "}return_saliency: <span className="text-primary font-semibold">{returnSaliency ? "true" : "false"}</span>,
                        {"\n    "}confidence_level: <span className="text-tertiary font-semibold">{(confidenceLevel / 100).toFixed(2)}</span>,
                        {"\n  "}{"}"}),
                        {"\n"}{"}"});
                        {"\n\n"}
                        <span className="text-secondary">const</span> data: <span className="text-primary">PredictionResponse</span> = <span className="text-secondary">await</span> response.json();
                        {"\n"}console.log(<span className="text-tertiary">{"`Estimated: ${data.predicted_knots} kts [${data.category}]`"}</span>);
                      </code>
                    </pre>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
