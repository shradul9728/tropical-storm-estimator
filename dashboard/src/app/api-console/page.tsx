"use client";

import { useState, useEffect } from "react";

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
  const [endpoints, setEndpoints] = useState<EndpointTest[]>([
    { name: "Health Check", method: "GET", path: "/health", status: "idle" },
    { name: "Active Model", method: "GET", path: "/api/v1/models/active", status: "idle" },
    { name: "List Storms", method: "GET", path: "/api/v1/storms", status: "idle" },
    { name: "List Samples", method: "GET", path: "/api/v1/samples?page=1&page_size=5", status: "idle" },
  ]);

  useEffect(() => {
    fetch("/health")
      .then((r) => r.json())
      .then((data) => {
        setHealth(data);
        setHealthLoading(false);
      })
      .catch(() => setHealthLoading(false));
  }, []);

  const testEndpoint = async (index: number) => {
    const ep = endpoints[index];
    const updated = [...endpoints];
    updated[index] = { ...ep, status: "loading" };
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
        response: JSON.stringify(data, null, 2).slice(0, 500),
      };
    } catch {
      const elapsed = Math.round(performance.now() - start);
      updated[index] = {
        ...ep,
        status: "error",
        responseTime: elapsed,
        response: "Connection failed",
      };
    }
    setEndpoints([...updated]);
  };

  const testAll = () => endpoints.forEach((_, i) => testEndpoint(i));

  const isOnline = health?.status === "ok";

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <div className="mb-8 flex items-start justify-between">
        <div>
          <h1 className="text-[28px] font-bold text-on-surface tracking-tight font-[Inter]">
            API Console & System Health
          </h1>
          <p className="text-on-surface-variant text-[14px] mt-1 font-[Inter]">
            Monitor system status and test API endpoints.
          </p>
        </div>
        <button
          onClick={testAll}
          className="px-4 py-2 rounded-xl text-[13px] font-semibold font-[Inter] transition-all duration-200"
          style={{
            background: "linear-gradient(135deg, #06b6d4, #4cd7f6)",
            color: "#003640",
            boxShadow: "0 2px 12px rgba(6,182,212,0.2)",
          }}
        >
          Test All Endpoints
        </button>
      </div>

      {/* System Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <StatusCard
          label="API Server"
          value={healthLoading ? "Checking..." : isOnline ? "Online" : "Offline"}
          icon="dns"
          status={healthLoading ? "loading" : isOnline ? "online" : "offline"}
        />
        <StatusCard
          label="Model Status"
          value={health?.model_loaded ? "Loaded" : "Not Loaded"}
          icon="model_training"
          status={health?.model_loaded ? "online" : "offline"}
        />
        <StatusCard
          label="API Version"
          value={health?.version || "—"}
          icon="info"
          status="neutral"
        />
      </div>

      {/* Endpoint Tests */}
      <div className="rounded-2xl border border-outline-variant/30 bg-surface-container/50 overflow-hidden">
        <div className="px-5 py-4 border-b border-outline-variant/20 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary" style={{ fontSize: 20 }}>api</span>
          <h2 className="text-[15px] font-semibold text-on-surface font-[Inter]">API Endpoints</h2>
        </div>
        <div className="divide-y divide-outline-variant/15">
          {endpoints.map((ep, i) => (
            <div key={i} className="p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                    ep.method === "GET"
                      ? "bg-primary/15 text-primary"
                      : "bg-tertiary/15 text-tertiary"
                  }`}>
                    {ep.method}
                  </span>
                  <span className="text-[13px] text-on-surface font-mono">{ep.path}</span>
                  <span className="text-[12px] text-on-surface-variant font-[Inter]">— {ep.name}</span>
                </div>
                <div className="flex items-center gap-3">
                  {ep.responseTime !== undefined && (
                    <span className="text-[11px] font-mono text-on-surface-variant">
                      {ep.responseTime}ms
                    </span>
                  )}
                  {ep.statusCode !== undefined && (
                    <span className={`text-[11px] font-mono font-bold ${
                      ep.statusCode < 300 ? "text-primary" : "text-error"
                    }`}>
                      {ep.statusCode}
                    </span>
                  )}
                  <button
                    onClick={() => testEndpoint(i)}
                    disabled={ep.status === "loading"}
                    className="px-3 py-1 rounded-lg text-[11px] font-mono font-semibold bg-surface-container-high text-on-surface-variant hover:text-on-surface transition-colors disabled:opacity-50"
                  >
                    {ep.status === "loading" ? "Testing..." : "Test"}
                  </button>
                </div>
              </div>
              {ep.response && (
                <pre className="text-[11px] font-mono text-on-surface-variant bg-surface-container-lowest rounded-lg p-3 overflow-x-auto max-h-40">
                  {ep.response}
                </pre>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Server Info */}
      {health && (
        <div className="mt-6 rounded-2xl border border-outline-variant/30 bg-surface-container/50 overflow-hidden">
          <div className="px-5 py-4 border-b border-outline-variant/20 flex items-center gap-2">
            <span className="material-symbols-outlined text-secondary" style={{ fontSize: 20 }}>info</span>
            <h2 className="text-[15px] font-semibold text-on-surface font-[Inter]">Server Details</h2>
          </div>
          <div className="p-5">
            <pre className="text-[12px] font-mono text-on-surface-variant">
              {JSON.stringify(health, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}

function StatusCard({ label, value, icon, status }: {
  label: string; value: string; icon: string; status: "online" | "offline" | "loading" | "neutral";
}) {
  const dotColor = {
    online: "bg-primary",
    offline: "bg-error",
    loading: "bg-tertiary animate-pulse",
    neutral: "bg-outline",
  }[status];

  const valueColor = {
    online: "text-primary",
    offline: "text-error",
    loading: "text-tertiary",
    neutral: "text-on-surface",
  }[status];

  return (
    <div className="rounded-2xl border border-outline-variant/30 bg-surface-container/50 p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 20 }}>{icon}</span>
        <span className={`w-2 h-2 rounded-full ${dotColor}`} />
      </div>
      <p className="text-[10px] text-on-surface-variant font-mono uppercase tracking-wider mb-1">{label}</p>
      <p className={`text-[16px] font-semibold font-[Inter] ${valueColor}`}>{value}</p>
    </div>
  );
}
