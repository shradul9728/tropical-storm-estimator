"use client";

import { useState, useEffect } from "react";

interface ModelInfo {
  model_name: string;
  architecture: string;
  checkpoint_path: string;
  config_summary: Record<string, unknown>;
  loaded_at: string;
  target_unit: string;
}

export default function EvaluationPage() {
  const [model, setModel] = useState<ModelInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/v1/models/active")
      .then((r) => {
        if (!r.ok) throw new Error("API unavailable");
        return r.json();
      })
      .then((data) => {
        setModel(data);
        setLoading(false);
      })
      .catch(() => {
        setError("Could not connect to API. Make sure the backend is running.");
        setLoading(false);
      });
  }, []);

  // Training metrics from the actual training run
  const trainingMetrics = {
    bestEpoch: 36,
    totalEpochs: 46,
    valRmse: 10.01,
    valMae: 7.37,
    trainSamples: 55027,
    valSamples: 14077,
    totalStorms: 493,
    earlyStop: "Epoch 46 (patience 10)",
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <div className="mb-8">
        <h1 className="text-[28px] font-bold text-on-surface tracking-tight font-[Inter]">
          Model Evaluation & Metrics
        </h1>
        <p className="text-on-surface-variant text-[14px] mt-1 font-[Inter]">
          Training results and performance metrics for the deployed storm intensity model.
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-error-container/15 border border-error/30 p-4 mb-6 flex items-start gap-3">
          <span className="material-symbols-outlined text-error" style={{ fontSize: 20 }}>error</span>
          <p className="text-on-error-container text-[13px] font-[Inter]">{error}</p>
        </div>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <MetricCard
          label="Validation RMSE"
          value={trainingMetrics.valRmse.toFixed(2)}
          unit="kts"
          icon="analytics"
          color="#4cd7f6"
        />
        <MetricCard
          label="Validation MAE"
          value={trainingMetrics.valMae.toFixed(2)}
          unit="kts"
          icon="straighten"
          color="#5de6ff"
        />
        <MetricCard
          label="Best Epoch"
          value={trainingMetrics.bestEpoch.toString()}
          unit={`/ ${trainingMetrics.totalEpochs}`}
          icon="flag"
          color="#ffb95f"
        />
        <MetricCard
          label="Total Storms"
          value={trainingMetrics.totalStorms.toString()}
          unit="storm-disjoint"
          icon="storm"
          color="#4cd7f6"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Model Info */}
        <div className="rounded-2xl border border-outline-variant/30 bg-surface-container/50 overflow-hidden">
          <div className="px-5 py-4 border-b border-outline-variant/20 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary" style={{ fontSize: 20 }}>model_training</span>
            <h2 className="text-[15px] font-semibold text-on-surface font-[Inter]">Active Model</h2>
          </div>
          <div className="p-5">
            {loading ? (
              <div className="flex items-center gap-2 text-on-surface-variant text-[13px] py-8 justify-center">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
                  <path d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" fill="currentColor" className="opacity-75" />
                </svg>
                Loading model info...
              </div>
            ) : model ? (
              <div className="space-y-3">
                <InfoRow label="Name" value={model.model_name} />
                <InfoRow label="Architecture" value={model.architecture} />
                <InfoRow label="Target Unit" value={model.target_unit} />
                <InfoRow label="Loaded At" value={model.loaded_at || "N/A"} />
                <InfoRow label="Checkpoint" value={model.checkpoint_path.split(/[/\\]/).pop() || model.checkpoint_path} />
                {model.config_summary && Object.entries(model.config_summary).map(([k, v]) => (
                  <InfoRow key={k} label={k} value={String(v ?? "N/A")} />
                ))}
              </div>
            ) : (
              <p className="text-on-surface-variant text-[13px] text-center py-8">No model info available</p>
            )}
          </div>
        </div>

        {/* Training Details */}
        <div className="rounded-2xl border border-outline-variant/30 bg-surface-container/50 overflow-hidden">
          <div className="px-5 py-4 border-b border-outline-variant/20 flex items-center gap-2">
            <span className="material-symbols-outlined text-secondary" style={{ fontSize: 20 }}>school</span>
            <h2 className="text-[15px] font-semibold text-on-surface font-[Inter]">Training Summary</h2>
          </div>
          <div className="p-5 space-y-3">
            <InfoRow label="Training Samples" value={trainingMetrics.trainSamples.toLocaleString()} />
            <InfoRow label="Validation Samples" value={trainingMetrics.valSamples.toLocaleString()} />
            <InfoRow label="Early Stopping" value={trainingMetrics.earlyStop} />
            <InfoRow label="Split Strategy" value="Storm-disjoint (no data leakage)" />
            <InfoRow label="Loss Function" value="MSE (Mean Squared Error)" />
            <InfoRow label="Optimizer" value="AdamW" />
            <InfoRow label="Input Size" value="224 × 224 grayscale" />
            <InfoRow label="GPU" value="NVIDIA RTX 4060 Laptop (8 GB)" />
          </div>
        </div>
      </div>

      {/* Intensity Scale */}
      <div className="mt-6 rounded-2xl border border-outline-variant/30 bg-surface-container/50 overflow-hidden">
        <div className="px-5 py-4 border-b border-outline-variant/20 flex items-center gap-2">
          <span className="material-symbols-outlined text-tertiary" style={{ fontSize: 20 }}>wind_power</span>
          <h2 className="text-[15px] font-semibold text-on-surface font-[Inter]">Saffir-Simpson Wind Scale</h2>
        </div>
        <div className="p-5">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
            {[
              { band: "TD", range: "0–33 kts", color: "#5de6ff" },
              { band: "TS", range: "34–63 kts", color: "#4cd7f6" },
              { band: "Cat 1", range: "64–82 kts", color: "#ffb95f" },
              { band: "Cat 2", range: "83–95 kts", color: "#ffa726" },
              { band: "Cat 3", range: "96–112 kts", color: "#ff7043" },
              { band: "Cat 4", range: "113–136 kts", color: "#ef5350" },
              { band: "Cat 5", range: "137+ kts", color: "#e53935" },
            ].map((s) => (
              <div
                key={s.band}
                className="p-3 rounded-lg border border-outline-variant/15 text-center"
                style={{ background: s.color + "10" }}
              >
                <p className="text-[13px] font-bold font-mono" style={{ color: s.color }}>{s.band}</p>
                <p className="text-[10px] text-on-surface-variant font-mono mt-0.5">{s.range}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ label, value, unit, icon, color }: {
  label: string; value: string; unit: string; icon: string; color: string;
}) {
  return (
    <div className="rounded-2xl border border-outline-variant/30 bg-surface-container/50 p-5">
      <div className="flex items-center gap-1.5 mb-3">
        <span className="material-symbols-outlined" style={{ fontSize: 16, color }}>{icon}</span>
        <span className="text-[10px] text-on-surface-variant font-mono uppercase tracking-wider">{label}</span>
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className="text-[28px] font-bold font-mono tracking-tight" style={{ color }}>{value}</span>
        <span className="text-[12px] text-on-surface-variant font-mono">{unit}</span>
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-outline-variant/10 last:border-0">
      <span className="text-[12px] text-on-surface-variant font-mono uppercase tracking-wider">{label}</span>
      <span className="text-[13px] text-on-surface font-mono font-medium">{value}</span>
    </div>
  );
}
