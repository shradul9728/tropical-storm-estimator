"use client";

import type { StormTimelineResponse } from "@/lib/api";
import { BAND_COLORS, formatWindSpeed } from "@/lib/utils";

interface IntensityChartProps {
  timeline: StormTimelineResponse | null;
  loading?: boolean;
  onPointClick?: (sampleId: string) => void;
}

/**
 * A lightweight intensity timeline chart using SVG.
 * Renders actual vs predicted wind speeds over relative time.
 * Falls back to a simple SVG chart since Recharts may not be installed.
 */
export default function IntensityChart({
  timeline,
  loading = false,
  onPointClick,
}: IntensityChartProps) {
  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow border border-gray-200 p-8 flex items-center justify-center min-h-[300px]">
        <p className="text-gray-400 text-sm animate-pulse">Loading timeline...</p>
      </div>
    );
  }

  if (!timeline || timeline.points.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow border border-gray-200 p-8 flex items-center justify-center min-h-[300px]">
        <p className="text-gray-400 text-sm">
          Select a storm to view the intensity timeline
        </p>
      </div>
    );
  }

  const points = timeline.points;
  const times = points.map((p) => p.relative_time);
  const minTime = Math.min(...times);
  const maxTime = Math.max(...times);

  const allSpeeds = [
    ...points.map((p) => p.actual_wind_speed).filter((v): v is number => v !== null),
    ...points.map((p) => p.predicted_wind_speed).filter((v): v is number => v !== null),
  ];
  const minSpeed = Math.max(0, Math.min(...allSpeeds, 0));
  const maxSpeed = Math.max(...allSpeeds, 100) * 1.1;

  // SVG dimensions
  const W = 700;
  const H = 300;
  const PAD = { top: 20, right: 30, bottom: 40, left: 55 };
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;

  const xScale = (t: number) =>
    PAD.left + ((t - minTime) / Math.max(maxTime - minTime, 1)) * plotW;
  const yScale = (s: number) =>
    PAD.top + plotH - ((s - minSpeed) / Math.max(maxSpeed - minSpeed, 1)) * plotH;

  // Intensity band backgrounds
  const bands = [
    { name: "TD", min: 0, max: 33, color: BAND_COLORS.TD },
    { name: "TS", min: 34, max: 63, color: BAND_COLORS.TS },
    { name: "Cat1", min: 64, max: 82, color: BAND_COLORS.Cat1 },
    { name: "Cat2", min: 83, max: 95, color: BAND_COLORS.Cat2 },
    { name: "Cat3+", min: 96, max: Math.ceil(maxSpeed), color: BAND_COLORS["Cat3+"] },
  ];

  // Build polyline paths
  const actualPoints = points
    .filter((p) => p.actual_wind_speed !== null)
    .map((p) => `${xScale(p.relative_time)},${yScale(p.actual_wind_speed!)}`)
    .join(" ");

  const predictedPoints = points
    .filter((p) => p.predicted_wind_speed !== null)
    .map((p) => `${xScale(p.relative_time)},${yScale(p.predicted_wind_speed!)}`)
    .join(" ");

  return (
    <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
      <div className="p-4 border-b border-gray-100 flex items-center justify-between">
        <h3 className="font-semibold text-gray-800">
          Storm {timeline.storm_id} — Intensity Timeline
        </h3>
        <span className="text-xs text-gray-500">
          {points.length} frames · {timeline.target_unit}
        </span>
      </div>
      <div className="p-4 overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full"
          role="img"
          aria-label={`Wind speed timeline for storm ${timeline.storm_id}`}
        >
          {/* Band backgrounds */}
          {bands.map((band) => {
            const y1 = yScale(Math.min(band.max, maxSpeed));
            const y2 = yScale(Math.max(band.min, minSpeed));
            if (y2 <= y1) return null;
            return (
              <rect
                key={band.name}
                x={PAD.left}
                y={y1}
                width={plotW}
                height={y2 - y1}
                fill={band.color}
                opacity={0.08}
              />
            );
          })}

          {/* Grid lines */}
          {[0, 25, 50, 75, 100, 125, 150].map((speed) => {
            if (speed > maxSpeed) return null;
            const y = yScale(speed);
            return (
              <g key={speed}>
                <line
                  x1={PAD.left}
                  y1={y}
                  x2={W - PAD.right}
                  y2={y}
                  stroke="#e5e7eb"
                  strokeWidth={1}
                />
                <text x={PAD.left - 8} y={y + 4} textAnchor="end" className="fill-gray-400" fontSize={10}>
                  {speed}
                </text>
              </g>
            );
          })}

          {/* Actual line */}
          {actualPoints && (
            <polyline
              points={actualPoints}
              fill="none"
              stroke="#2563eb"
              strokeWidth={2}
              strokeLinejoin="round"
            />
          )}

          {/* Predicted line */}
          {predictedPoints && (
            <polyline
              points={predictedPoints}
              fill="none"
              stroke="#f59e0b"
              strokeWidth={2}
              strokeDasharray="6,4"
              strokeLinejoin="round"
            />
          )}

          {/* Data points */}
          {points.map((p, i) => (
            <g key={i}>
              {p.actual_wind_speed !== null && (
                <circle
                  cx={xScale(p.relative_time)}
                  cy={yScale(p.actual_wind_speed)}
                  r={4}
                  fill="#2563eb"
                  className="cursor-pointer hover:opacity-70"
                  onClick={() => onPointClick?.(p.sample_id)}
                >
                  <title>
                    Actual: {formatWindSpeed(p.actual_wind_speed)} (t={p.relative_time})
                  </title>
                </circle>
              )}
              {p.predicted_wind_speed !== null && (
                <circle
                  cx={xScale(p.relative_time)}
                  cy={yScale(p.predicted_wind_speed)}
                  r={3}
                  fill="#f59e0b"
                  stroke="#fff"
                  strokeWidth={1}
                  className="cursor-pointer hover:opacity-70"
                  onClick={() => onPointClick?.(p.sample_id)}
                >
                  <title>
                    Predicted: {formatWindSpeed(p.predicted_wind_speed)} (t={p.relative_time})
                  </title>
                </circle>
              )}
            </g>
          ))}

          {/* X axis label */}
          <text x={W / 2} y={H - 5} textAnchor="middle" className="fill-gray-500" fontSize={12}>
            Relative Time
          </text>

          {/* Y axis label */}
          <text
            x={15}
            y={H / 2}
            textAnchor="middle"
            transform={`rotate(-90, 15, ${H / 2})`}
            className="fill-gray-500"
            fontSize={12}
          >
            Wind Speed (kt)
          </text>

          {/* Legend */}
          <g transform={`translate(${PAD.left + 10}, ${PAD.top + 10})`}>
            <rect width={130} height={50} rx={4} fill="white" fillOpacity={0.9} stroke="#e5e7eb" />
            <circle cx={15} cy={15} r={4} fill="#2563eb" />
            <text x={25} y={19} fontSize={11} className="fill-gray-700">
              Actual (reference)
            </text>
            <circle cx={15} cy={35} r={3} fill="#f59e0b" />
            <text x={25} y={39} fontSize={11} className="fill-gray-700">
              Predicted (model)
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
}

