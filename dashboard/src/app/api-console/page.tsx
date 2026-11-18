"use client";

import { useState, useEffect, useCallback } from "react";

interface HealthData {
  status: string;
  version: string;
  model_loaded: boolean;
  timestamp: string;
}

interface EndpointTest {
  name: string;
  method: string;
  path: string;
  status: "idle" | "loading" | "success" | "error";
  responseTime?: number;
  statusCode?: number;
  response?: string;
}

export default function ApiConsolePage() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [uptime, setUptime] = useState(0);
  const [endpoints, setEndpoints] = useState<EndpointTest[]>([
    { name: "Health Check", method: "GET", path: "/health", status: "idle" },
    { name: "Active Model", method: "GET", path: "/api/v1/models/active", status: "idle" },
    { name: "List Storms", method: "GET", path: "/api/v1/storms", status: "idle" },
    { name: "Sample Data", method: "GET", path: "/api/v1/samples?page=1&page_size=3", status: "idle" },
  ]);

  const refreshHealth = useCallback(() => {
    fetch("/health")
      .then((r) => r.json())
      .then((data) => { setHealth(data); setHealthLoading(false); })
      .catch(() => { setHealth(null); setHealthLoading(false); });
  }, []);

  useEffect(() => {
    refreshHealth();
    const hi = setInterval(refreshHealth, 15000);
    const ti = setInterval(() => setUptime((u) => u + 1), 1000);
    return () => { clearInterval(hi); clearInterval(ti); };
  }, [refreshHealth]);

  const testEndpoint = async (index: number) => {
    const ep = endpoints[index];
    const updated = [...endpoints];
    updated[index] = { ...ep, status: "loading", response: undefined };
    setEndpoints(updated);

    const start = performance.now();
    try {
      const res = await fetch(ep.path);
      const elapsed = Math.round(performance.now() - start);
      const data = await res.json();
      updated[index] = {
        ...ep,
        status: res.ok ? "success" : "error",
        responseTime: elapsed,
        statusCode: res.status,
        response: JSON.stringify(data, null, 2).slice(0, 600),
      };
    } catch {
      const elapsed = Math.round(performance.now() - start);
      updated[index] = {
        ...ep,
        status: "error",
        responseTime: elapsed,
        response: "Connection refused — is the backend running?",
      };
    }
    setEndpoints([...updated]);
  };

  const testAll = () => endpoints.forEach((_, i) => testEndpoint(i));
  const isOnline = health?.status === "ok";

  const formatUptime = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      {/* Header */}
      <div className="mb-8 flex items-start justify-between">
        <div className="flex items-start gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: "linear-gradient(135deg, rgba(34,211,238,0.12), rgba(34,211,238,0.04))" }}
          >
            <span className="material-symbols-outlined text-primary" style={{ fontSize: 24 }}>terminal</span>
          </div>
          <div>
            <h1 className="text-[24px] sm:text-[28px] font-bold text-on-surface tracking-tight font-[Inter]">
              API Health & Console
            </h1>
            <p className="text-on-surface-variant text-[13px] font-[Inter]">
              Monitor system status, test API endpoints, and inspect responses
            </p>
          </div>
        </div>
        <button
          onClick={testAll}
          className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-xl text-[13px] font-semibold font-[Inter] transition-all duration-200 active:scale-95"
          style={{
            background: "linear-gradient(135deg, #0891b2, #06b6d4)",
            color: "#001a20",
            boxShadow: "0 2px 12px rgba(6,182,212,0.2)",
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>play_arrow</span>
          Test All
        </button>
      </div>

      {/* System Status */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <StatusCard
          label="API Server"
          value={healthLoading ? "Checking..." : isOnline ? "Online" : "Offline"}
          icon="dns"
          status={healthLoading ? "loading" : isOnline ? "online" : "offline"}
        />
        <StatusCard
          label="Model"
          value={health?.model_loaded ? "Loaded" : "Not Loaded"}
          icon="neurology"
          status={health?.model_loaded ? "online" : "offline"}
        />
        <StatusCard
          label="Version"
          value={health?.version || "—"}
          icon="tag"
          status="neutral"
        />
        <StatusCard
          label="Session Uptime"
          value={formatUptime(uptime)}
          icon="timer"
          status="neutral"
          mono
        />
      </div>

      {/* Mobile Test All button */}
      <div className="sm:hidden mb-4">
        <button
          onClick={testAll}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-semibold font-[Inter]"
          style={{
            background: "linear-gradient(135deg, #0891b2, #06b6d4)",
            color: "#001a20",
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>play_arrow</span>
          Test All Endpoints
        </button>
      </div>

      {/* Endpoint Tests */}
      <div className="rounded-2xl border border-outline-variant/20 bg-surface-container/40 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-outline-variant/12 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary" style={{ fontSize: 18 }}>api</span>
            <h2 className="text-[14px] font-semibold text-on-surface font-[Inter]">API Endpoints</h2>
          </div>
          <span className="text-[10px] font-mono text-on-surface-variant">
            {endpoints.filter((e) => e.status === "success").length}/{endpoints.length} passing
          </span>
        </div>
        <div className="divide-y divide-outline-variant/10">
          {endpoints.map((ep, i) => (
            <div key={i} className="group">
              <div className="px-5 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  {/* Status dot */}
                  <div className={`w-2 h-2 rounded-full shrink-0 ${
                    ep.status === "success" ? "bg-green-400" :
                    ep.status === "error" ? "bg-error" :
                    ep.status === "loading" ? "bg-tertiary animate-pulse" :
                    "bg-outline/40"
                  }`} />
                  {/* Method badge */}
                  <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold shrink-0 ${
                    ep.method === "GET"
                      ? "bg-primary/10 text-primary"
                      : ep.method === "POST"
                      ? "bg-tertiary/10 text-tertiary"
                      : "bg-secondary/10 text-secondary"
                  }`}>
                    {ep.method}
                  </span>
                  <span className="text-[13px] text-on-surface font-mono truncate">{ep.path}</span>
                  <span className="text-[12px] text-on-surface-variant font-[Inter] hidden sm:inline">
                    — {ep.name}
                  </span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {ep.responseTime !== undefined && (
                    <span className={`text-[11px] font-mono ${
                      ep.responseTime < 100 ? "text-green-400" : ep.responseTime < 500 ? "text-tertiary" : "text-error"
                    }`}>
                      {ep.responseTime}ms
                    </span>
                  )}
                  {ep.statusCode !== undefined && (
                    <span className={`text-[11px] font-mono font-bold ${
                      ep.statusCode < 300 ? "text-green-400" : "text-error"
                    }`}>
                      {ep.statusCode}
                    </span>
                  )}
                  <button
                    onClick={() => testEndpoint(i)}
                    disabled={ep.status === "loading"}
                    className="px-3 py-1 rounded-lg text-[11px] font-mono font-semibold bg-white/[0.04] text-on-surface-variant hover:text-on-surface hover:bg-white/[0.07] transition-all disabled:opacity-40"
                  >
                    {ep.status === "loading" ? "..." : "Test"}
                  </button>
                </div>
              </div>
              {/* Response */}
              {ep.response && (
                <div className="px-5 pb-4">
                  <pre className="text-[11px] font-mono text-on-surface-variant bg-black/20 rounded-lg p-3 overflow-x-auto max-h-36 border border-outline-variant/10">
                    {ep.response}
                  </pre>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Connection Info */}
      <div className="mt-5 rounded-2xl border border-outline-variant/20 bg-surface-container/40 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-outline-variant/12 flex items-center gap-2">
          <span className="material-symbols-outlined text-secondary" style={{ fontSize: 18 }}>link</span>
          <h2 className="text-[14px] font-semibold text-on-surface font-[Inter]">Connection Info</h2>
        </div>
        <div className="p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8">
            <InfoRow label="Backend URL" value="http://localhost:8000" />
            <InfoRow label="Frontend URL" value="http://localhost:3000" />
            <InfoRow label="API Docs" value="/docs (Swagger UI)" />
            <InfoRow label="Proxy" value="Next.js rewrites → :8000" />
            {health && (
              <>
                <InfoRow label="Server Time" value={new Date(health.timestamp).toLocaleString()} />
                <InfoRow label="Status" value={health.status.toUpperCase()} />
              </>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-12 pb-6 border-t border-outline-variant/10 pt-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-on-surface-variant font-mono">
          <span>CYCLONE.AI — System Health Dashboard</span>
          <span>FastAPI • Uvicorn • Next.js • Port 8000 / 3000</span>
        </div>
      </footer>
    </div>
  );
}

function StatusCard({
  label, value, icon, status, mono,
}: {
  label: string; value: string; icon: string;
  status: "online" | "offline" | "loading" | "neutral"; mono?: boolean;
}) {
  const dotColor = {
    online: "bg-green-400",
    offline: "bg-error",
    loading: "bg-tertiary animate-pulse",
    neutral: "bg-outline/50",
  }[status];

  const valueColor = {
    online: "text-green-400",
    offline: "text-error",
    loading: "text-tertiary",
    neutral: "text-on-surface",
  }[status];

  return (
    <div className="rounded-2xl border border-outline-variant/15 bg-surface-container/40 p-4">
      <div className="flex items-center justify-between mb-2.5">
        <span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 18 }}>{icon}</span>
        <span className={`w-2 h-2 rounded-full ${dotColor}`} />
      </div>
      <p className="text-[10px] text-on-surface-variant font-mono uppercase tracking-wider mb-1">{label}</p>
      <p className={`text-[15px] font-semibold ${mono ? "font-mono tabular-nums" : "font-[Inter]"} ${valueColor}`}>
        {value}
      </p>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-outline-variant/8 last:border-0 gap-4">
      <span className="text-[11px] text-on-surface-variant font-mono shrink-0">{label}</span>
      <span className="text-[12px] text-on-surface font-mono font-medium text-right">{value}</span>
    </div>
  );
}
