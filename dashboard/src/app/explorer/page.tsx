"use client";

import { useState, useEffect } from "react";

interface Storm {
  storm_id: string;
  sample_count: number;
  has_labels: boolean;
}

interface TimelinePoint {
  relative_time: number;
  predicted_wind_speed: number | null;
  actual_wind_speed: number | null;
  sample_id: string;
}

export default function ExplorerPage() {
  const [storms, setStorms] = useState<Storm[]>([]);
  const [selectedStorm, setSelectedStorm] = useState<string>("");
  const [timeline, setTimeline] = useState<TimelinePoint[]>([]);
  const [loading, setLoading] = useState(false);
  const [stormsLoading, setStormsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/v1/storms")
      .then((r) => r.json())
      .then((data) => {
        setStorms(data.storms || []);
        setStormsLoading(false);
      })
      .catch(() => {
        setError("Could not connect to API. Make sure the backend is running.");
        setStormsLoading(false);
      });
  }, []);

  const loadTimeline = async (stormId: string) => {
    setSelectedStorm(stormId);
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/storms/${stormId}/timeline`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Failed to load timeline");
      setTimeline(data.points || []);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to load timeline";
      setError(msg);
      setTimeline([]);
    } finally {
      setLoading(false);
    }
  };

  const maxWind = Math.max(
    ...timeline.map((p) => Math.max(p.actual_wind_speed || 0, p.predicted_wind_speed || 0)),
    1
  );

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      <div className="mb-8">
        <h1 className="text-[28px] font-bold text-on-surface tracking-tight font-[Inter]">
          Temporal Storm Explorer
        </h1>
        <p className="text-on-surface-variant text-[14px] mt-1 font-[Inter]">
          Explore storm timelines and compare predicted vs actual wind speeds over time.
        </p>
      </div>

      {/* Storm Selector */}
      <div className="rounded-2xl border border-outline-variant/30 bg-surface-container/50 overflow-hidden mb-6">
        <div className="px-5 py-4 border-b border-outline-variant/20 flex items-center gap-2">
          <span className="material-symbols-outlined text-primary" style={{ fontSize: 20 }}>storm</span>
          <h2 className="text-[15px] font-semibold text-on-surface font-[Inter]">Select Storm</h2>
          <span className="ml-auto text-[11px] text-on-surface-variant font-mono">
            {storms.length} storms available
          </span>
        </div>
        <div className="p-5">
          {stormsLoading ? (
            <div className="flex items-center gap-2 text-on-surface-variant text-[13px]">
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
                <path d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" fill="currentColor" className="opacity-75" />
              </svg>
              Loading storms...
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {storms.slice(0, 50).map((storm) => (
                <button
                  key={storm.storm_id}
                  onClick={() => loadTimeline(storm.storm_id)}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-mono transition-all duration-200 border ${
                    selectedStorm === storm.storm_id
                      ? "bg-primary/15 text-primary border-primary/40"
                      : "bg-surface-container-low text-on-surface-variant border-outline-variant/20 hover:border-primary/30 hover:text-on-surface"
                  }`}
                >
                  {storm.storm_id}
                  <span className="ml-1.5 text-[10px] opacity-60">{storm.sample_count}</span>
                </button>
              ))}
              {storms.length > 50 && (
                <span className="px-3 py-1.5 text-[12px] text-outline font-mono">
                  +{storms.length - 50} more
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-xl bg-error-container/15 border border-error/30 p-4 mb-6 flex items-start gap-3">
          <span className="material-symbols-outlined text-error" style={{ fontSize: 20 }}>error</span>
          <p className="text-on-error-container text-[13px] font-[Inter]">{error}</p>
        </div>
      )}

      {/* Timeline Chart */}
      {selectedStorm && (
        <div className="rounded-2xl border border-outline-variant/30 bg-surface-container/50 overflow-hidden">
          <div className="px-5 py-4 border-b border-outline-variant/20 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary" style={{ fontSize: 20 }}>timeline</span>
              <h2 className="text-[15px] font-semibold text-on-surface font-[Inter]">
                Storm {selectedStorm} Timeline
              </h2>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-mono">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-1 rounded-full bg-primary" />
                Predicted
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-1 rounded-full bg-tertiary" />
                Actual
              </span>
            </div>
          </div>
          <div className="p-5">
            {loading ? (
              <div className="flex items-center justify-center py-20 text-on-surface-variant text-[13px]">
                <svg className="animate-spin h-5 w-5 mr-2" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
                  <path d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" fill="currentColor" className="opacity-75" />
                </svg>
                Loading timeline...
              </div>
            ) : timeline.length === 0 ? (
              <div className="text-center py-20 text-on-surface-variant text-[13px]">
                No data points for this storm
              </div>
            ) : (
              <>
                {/* Simple bar chart */}
                <div className="flex items-end gap-px h-48 mt-2">
                  {timeline.map((point, i) => {
                    const actual = point.actual_wind_speed || 0;
                    const predicted = point.predicted_wind_speed || 0;
                    const actualH = (actual / maxWind) * 100;
                    const predictedH = (predicted / maxWind) * 100;
                    return (
                      <div
                        key={i}
                        className="flex-1 flex items-end gap-px group relative"
                        title={`t=${point.relative_time}: Actual=${actual.toFixed(1)} Predicted=${predicted.toFixed(1)}`}
                      >
                        <div
                          className="flex-1 rounded-t-sm bg-tertiary/60 transition-all group-hover:bg-tertiary"
                          style={{ height: `${actualH}%`, minHeight: actual > 0 ? 2 : 0 }}
                        />
                        <div
                          className="flex-1 rounded-t-sm bg-primary/60 transition-all group-hover:bg-primary"
                          style={{ height: `${predictedH}%`, minHeight: predicted > 0 ? 2 : 0 }}
                        />
                      </div>
                    );
                  })}
                </div>
                {/* Stats */}
                <div className="grid grid-cols-3 gap-3 mt-6">
                  <StatCard
                    label="Data Points"
                    value={timeline.length.toString()}
                    icon="data_array"
                  />
                  <StatCard
                    label="Peak Actual"
                    value={Math.max(...timeline.map((p) => p.actual_wind_speed || 0)).toFixed(1) + " kts"}
                    icon="arrow_upward"
                  />
                  <StatCard
                    label="Peak Predicted"
                    value={Math.max(...timeline.map((p) => p.predicted_wind_speed || 0)).toFixed(1) + " kts"}
                    icon="trending_up"
                  />
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Empty state */}
      {!selectedStorm && !error && (
        <div className="rounded-2xl border border-outline-variant/20 bg-surface-container/30 flex flex-col items-center justify-center py-20">
          <span className="material-symbols-outlined text-outline mb-3" style={{ fontSize: 40 }}>explore</span>
          <p className="text-on-surface-variant text-[14px] font-[Inter]">Select a storm above to view its timeline</p>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, icon }: { label: string; value: string; icon: string }) {
  return (
    <div className="p-3 rounded-lg bg-surface-container-low border border-outline-variant/15">
      <div className="flex items-center gap-1.5 mb-1">
        <span className="material-symbols-outlined text-on-surface-variant" style={{ fontSize: 14 }}>{icon}</span>
        <span className="text-[10px] text-on-surface-variant font-mono uppercase tracking-wider">{label}</span>
      </div>
      <p className="text-on-surface text-[15px] font-mono font-semibold">{value}</p>
    </div>
  );
}
