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

// Real metrics from the max-accuracy training run
const TRAINING = {
  bestEpoch: 20,
  totalEpochs: 80,
  valRmse: 9.66,
  valMae: 7.18,
  trainSamples: 55027,
  valSamples: 14077,
  totalStorms: 493,
  totalImages: 69104,
  inputSize: "256×256",
  augmentation: "Heavy (rotation, flip, blur, jitter, erasing)",
  optimizer: "AdamW (lr=5e-4, wd=1e-3)",
  scheduler: "Cosine Warm Restarts (T₀=20)",
  loss: "Huber Loss",
  precision: "FP16 Mixed Precision",
  dropout: "0.3",
  batchSize: 64,
  gpu: "NVIDIA RTX 4060 Laptop (8 GB)",
};

const PER_CATEGORY = [
  { band: "TD",    range: "0–33 kts",   color: "#67e8f9", mae: 4.6,  pct10: 90.8, samples: "~35k" },
  { band: "TS",    range: "34–63 kts",  color: "#22d3ee", mae: 7.0,  pct10: 76.1, samples: "~18k" },
  { band: "Cat 1", range: "64–82 kts",  color: "#fbbf24", mae: 13.1, pct10: 48.2, samples: "~6k"  },
  { band: "Cat 2", range: "83–95 kts",  color: "#fb923c", mae: 13.9, pct10: 42.5, samples: "~4k"  },
  { band: "Cat 3+",range: "96+ kts",    color: "#f87171", mae: 10.4, pct10: 52.3, samples: "~6k"  },
];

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
      .then((data) => { setModel(data); setLoading(false); })
      .catch(() => {
        setError("Could not connect to API. Make sure the backend is running.");
        setLoading(false);
      });
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      {/* Header */}
      <div className="mb-8 flex items-start gap-3">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: "linear-gradient(135deg, rgba(34,211,238,0.12), rgba(34,211,238,0.04))" }}
        >
          <span className="material-symbols-outlined text-primary" style={{ fontSize: 24 }}>analytics</span>
        </div>
        <div>
          <h1 className="text-[24px] sm:text-[28px] font-bold text-on-surface tracking-tight font-[Inter]">
            Model Performance
          </h1>
          <p className="text-on-surface-variant text-[13px] font-[Inter]">
            Training results, accuracy metrics, and per-category performance breakdown
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-error/[0.06] border border-error/20 p-4 mb-6 flex items-center gap-3">
          <span className="material-symbols-outlined text-error" style={{ fontSize: 18 }}>error</span>
          <p className="text-on-surface-variant text-[13px] font-[Inter]">{error}</p>
        </div>
      )}

      {/* Hero Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <HeroMetric label="Val RMSE" value={TRAINING.valRmse.toFixed(2)} unit="kts" icon="analytics" color="#22d3ee" />
        <HeroMetric label="Val MAE" value={TRAINING.valMae.toFixed(2)} unit="kts" icon="straighten" color="#67e8f9" />
        <HeroMetric label="Best Epoch" value={TRAINING.bestEpoch.toString()} unit={`/ ${TRAINING.totalEpochs}`} icon="emoji_events" color="#fbbf24" />
        <HeroMetric label="Dataset" value={(TRAINING.totalImages / 1000).toFixed(1) + "k"} unit="images" icon="dataset" color="#a78bfa" />
      </div>

      {/* Per-Category Breakdown */}
      <div className="rounded-2xl border border-outline-variant/20 bg-surface-container/40 overflow-hidden mb-6">
        <div className="px-5 py-3.5 border-b border-outline-variant/12 flex items-center gap-2">
          <span className="material-symbols-outlined text-secondary" style={{ fontSize: 18 }}>leaderboard</span>
          <h2 className="text-[14px] font-semibold text-on-surface font-[Inter]">Per-Category Accuracy</h2>
        </div>
        <div className="p-4">
          {/* Table header */}
          <div className="grid grid-cols-12 gap-2 px-3 py-2 text-[10px] font-mono uppercase tracking-wider text-on-surface-variant">
            <div className="col-span-3">Category</div>
            <div className="col-span-2 text-right">Range</div>
            <div className="col-span-2 text-right">MAE</div>
            <div className="col-span-3">Within 10 kts</div>
            <div className="col-span-2 text-right">Samples</div>
          </div>
          {/* Rows */}
          <div className="space-y-1">
            {PER_CATEGORY.map((cat) => (
              <div
                key={cat.band}
                className="grid grid-cols-12 gap-2 items-center px-3 py-2.5 rounded-lg hover:bg-white/[0.02] transition-colors"
              >
                <div className="col-span-3 flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full shrink-0" style={{ background: cat.color }} />
                  <span className="text-[13px] font-semibold font-mono" style={{ color: cat.color }}>
                    {cat.band}
                  </span>
                </div>
                <div className="col-span-2 text-right text-[12px] font-mono text-on-surface-variant">
                  {cat.range}
                </div>
                <div className="col-span-2 text-right text-[13px] font-mono font-semibold text-on-surface">
                  {cat.mae.toFixed(1)} kts
                </div>
                <div className="col-span-3">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full bg-white/[0.05] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${cat.pct10}%`, background: cat.color, opacity: 0.7 }}
                      />
                    </div>
                    <span className="text-[11px] font-mono font-medium text-on-surface-variant w-10 text-right">
                      {cat.pct10}%
                    </span>
                  </div>
                </div>
                <div className="col-span-2 text-right text-[11px] font-mono text-outline">
                  {cat.samples}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Active Model */}
        <div className="rounded-2xl border border-outline-variant/20 bg-surface-container/40 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-outline-variant/12 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary" style={{ fontSize: 18 }}>model_training</span>
            <h2 className="text-[14px] font-semibold text-on-surface font-[Inter]">Active Model</h2>
            <div className="ml-auto flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400" />
              <span className="text-[10px] font-mono text-green-400">LOADED</span>
            </div>
          </div>
          <div className="p-5">
            {loading ? (
              <div className="flex items-center justify-center py-8 text-on-surface-variant text-[13px] gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
                  <path d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" fill="currentColor" className="opacity-75" />
                </svg>
                Loading...
              </div>
            ) : model ? (
              <div className="space-y-0">
                <InfoRow label="Architecture" value={model.architecture} />
                <InfoRow label="Target" value={model.target_unit} />
                <InfoRow label="Loaded" value={new Date(model.loaded_at).toLocaleString()} />
                <InfoRow label="Checkpoint" value={model.checkpoint_path.split(/[/\\]/).pop() || ""} />
                {model.config_summary && Object.entries(model.config_summary).map(([k, v]) => (
                  <InfoRow key={k} label={k} value={String(v ?? "—")} />
                ))}
              </div>
            ) : (
              <p className="text-on-surface-variant text-[13px] text-center py-8">No model info</p>
            )}
          </div>
        </div>

        {/* Training Config */}
        <div className="rounded-2xl border border-outline-variant/20 bg-surface-container/40 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-outline-variant/12 flex items-center gap-2">
            <span className="material-symbols-outlined text-tertiary" style={{ fontSize: 18 }}>tune</span>
            <h2 className="text-[14px] font-semibold text-on-surface font-[Inter]">Training Configuration</h2>
          </div>
          <div className="p-5 space-y-0">
            <InfoRow label="Train / Val Split" value={`${TRAINING.trainSamples.toLocaleString()} / ${TRAINING.valSamples.toLocaleString()}`} />
            <InfoRow label="Split Strategy" value="Storm-disjoint (no leakage)" />
            <InfoRow label="Input Size" value={`${TRAINING.inputSize} grayscale`} />
            <InfoRow label="Augmentation" value={TRAINING.augmentation} />
            <InfoRow label="Optimizer" value={TRAINING.optimizer} />
            <InfoRow label="Scheduler" value={TRAINING.scheduler} />
            <InfoRow label="Loss" value={TRAINING.loss} />
            <InfoRow label="Precision" value={TRAINING.precision} />
            <InfoRow label="Dropout" value={TRAINING.dropout} />
            <InfoRow label="Batch Size" value={TRAINING.batchSize.toString()} />
            <InfoRow label="GPU" value={TRAINING.gpu} />
          </div>
        </div>
      </div>

      {/* Saffir-Simpson Scale */}
      <div className="mt-6 rounded-2xl border border-outline-variant/20 bg-surface-container/40 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-outline-variant/12 flex items-center gap-2">
          <span className="material-symbols-outlined text-tertiary" style={{ fontSize: 18 }}>wind_power</span>
          <h2 className="text-[14px] font-semibold text-on-surface font-[Inter]">Saffir-Simpson Hurricane Wind Scale</h2>
        </div>
        <div className="p-4">
          <div className="flex gap-[3px] rounded-xl overflow-hidden">
            {[
              { band: "TD", range: "0–33 kts", color: "#67e8f9", flex: 33, desc: "Tropical Depression" },
              { band: "TS", range: "34–63 kts", color: "#22d3ee", flex: 30, desc: "Tropical Storm" },
              { band: "Cat 1", range: "64–82 kts", color: "#fbbf24", flex: 19, desc: "Category 1" },
              { band: "Cat 2", range: "83–95 kts", color: "#fb923c", flex: 13, desc: "Category 2" },
              { band: "Cat 3", range: "96–112 kts", color: "#f87171", flex: 17, desc: "Category 3" },
              { band: "Cat 4", range: "113–136 kts", color: "#ef4444", flex: 24, desc: "Category 4" },
              { band: "Cat 5", range: "137+ kts", color: "#dc2626", flex: 14, desc: "Category 5" },
            ].map((s) => (
              <div
                key={s.band}
                className="py-3 px-2 text-center group cursor-default relative"
                style={{ background: s.color + "12", flex: s.flex }}
              >
                <p className="text-[12px] font-bold font-mono" style={{ color: s.color }}>
                  {s.band}
                </p>
                <p className="text-[9px] text-on-surface-variant font-mono mt-0.5 hidden sm:block">
                  {s.range}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-12 pb-6 border-t border-outline-variant/10 pt-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-on-surface-variant font-mono">
          <span>CYCLONE.AI — Model Evaluation Dashboard</span>
          <span>ResNet-18 • PyTorch • CUDA • {TRAINING.totalStorms} Storms</span>
        </div>
      </footer>
    </div>
  );
}

function HeroMetric({
  label, value, unit, icon, color,
}: {
  label: string; value: string; unit: string; icon: string; color: string;
}) {
  return (
    <div
      className="rounded-2xl border p-4 sm:p-5"
      style={{ borderColor: `${color}15`, background: `${color}06` }}
    >
      <div className="flex items-center gap-1.5 mb-2.5">
        <span className="material-symbols-outlined" style={{ fontSize: 15, color }}>{icon}</span>
        <span className="text-[10px] text-on-surface-variant font-mono uppercase tracking-wider">{label}</span>
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className="text-[26px] sm:text-[30px] font-bold font-mono tracking-tight" style={{ color }}>{value}</span>
        <span className="text-[11px] text-on-surface-variant font-mono">{unit}</span>
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-outline-variant/8 last:border-0 gap-4">
      <span className="text-[11px] text-on-surface-variant font-mono shrink-0">{label}</span>
      <span className="text-[12px] text-on-surface font-mono font-medium text-right truncate">{value}</span>
    </div>
  );
}
