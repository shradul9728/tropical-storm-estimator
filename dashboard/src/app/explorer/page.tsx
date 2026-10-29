"use client";

import { useState, useCallback } from "react";
import { useStorms, useTimeline, useSamples } from "@/hooks/useApi";
import StormPicker from "@/components/StormPicker";
import ImagePanel from "@/components/ImagePanel";
import IntensityChart from "@/components/IntensityChart";
import Disclaimer from "@/components/Disclaimer";
import LoadingSpinner from "@/components/LoadingSpinner";
import ErrorState from "@/components/ErrorState";
import type { SampleInfo } from "@/lib/api";

export default function ExplorerPage() {
  const [selectedStormId, setSelectedStormId] = useState<string | null>(null);
  const [selectedSample, setSelectedSample] = useState<SampleInfo | null>(null);

  const { storms, loading: stormsLoading, error: stormsError } = useStorms();
  const { timeline, loading: timelineLoading } = useTimeline(selectedStormId);
  const { samples } = useSamples(selectedStormId ?? undefined, 1, 200);

  const handleStormSelect = useCallback((stormId: string) => {
    setSelectedStormId(stormId);
    setSelectedSample(null);
  }, []);

  const handlePointClick = useCallback(
    (sampleId: string) => {
      const sample = samples.find((s) => s.sample_id === sampleId);
      if (sample) setSelectedSample(sample);
    },
    [samples],
  );

  // Find predicted values for the selected sample from the timeline
  const selectedPrediction = timeline?.points.find(
    (p) => p.sample_id === selectedSample?.sample_id,
  );

  if (stormsError) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8">
        <ErrorState
          message={`Failed to load storms: ${stormsError}`}
          onRetry={() => window.location.reload()}
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="mb-4">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          🔍 Storm Explorer
        </h1>
        <p className="text-sm text-gray-600">
          Select a storm to view satellite imagery, predicted intensity, and
          comparison with reference data over time.
        </p>
      </div>

      <div className="mb-4">
        <Disclaimer />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Storm picker */}
        <div className="lg:col-span-3">
          <StormPicker
            storms={storms}
            selectedStormId={selectedStormId}
            onSelect={handleStormSelect}
            loading={stormsLoading}
          />
        </div>

        {/* Middle + Right: Content area */}
        <div className="lg:col-span-9 space-y-6">
          {/* Timeline chart */}
          <IntensityChart
            timeline={timeline}
            loading={timelineLoading}
            onPointClick={handlePointClick}
          />

          {/* Image panel + Sample list */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Image viewer */}
            <ImagePanel
              sample={selectedSample}
              predictedSpeed={selectedPrediction?.predicted_wind_speed}
              predictedBand={undefined}
            />

            {/* Sample list */}
            <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
              <div className="p-4 border-b border-gray-100">
                <h3 className="font-semibold text-gray-800">
                  Samples{selectedStormId ? ` — ${selectedStormId}` : ""}
                </h3>
              </div>
              <div className="overflow-y-auto max-h-[400px]">
                {!selectedStormId ? (
                  <div className="p-8 text-center text-gray-400 text-sm">
                    Select a storm to see its samples
                  </div>
                ) : samples.length === 0 ? (
                  <LoadingSpinner text="Loading samples..." />
                ) : (
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 sticky top-0">
                      <tr>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                          ID
                        </th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                          Time
                        </th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                          Wind (kt)
                        </th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                          Band
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {samples.map((sample) => (
                        <tr
                          key={sample.sample_id}
                          onClick={() => setSelectedSample(sample)}
                          className={`cursor-pointer transition-colors ${
                            selectedSample?.sample_id === sample.sample_id
                              ? "bg-blue-50"
                              : "hover:bg-gray-50"
                          }`}
                        >
                          <td className="px-3 py-2 text-gray-800 font-mono text-xs truncate max-w-[100px]">
                            {sample.sample_id}
                          </td>
                          <td className="px-3 py-2 text-gray-600">
                            {sample.relative_time}
                          </td>
                          <td className="px-3 py-2 text-gray-800 font-medium">
                            {sample.has_label && sample.wind_speed !== null
                              ? Math.round(sample.wind_speed)
                              : "—"}
                          </td>
                          <td className="px-3 py-2">
                            {sample.intensity_band && (
                              <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">
                                {sample.intensity_band}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

