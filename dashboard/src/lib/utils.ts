/**
 * Utility functions and constants for the Storm Estimator dashboard.
 */

/** Intensity band color map for consistent UI styling. */
export const BAND_COLORS: Record<string, string> = {
  TD: "#22c55e",     // green
  TS: "#eab308",     // yellow
  Cat1: "#f97316",   // orange
  Cat2: "#ef4444",   // red
  Cat3: "#dc2626",   // dark red
  "Cat3+": "#991b1b", // very dark red
  Unknown: "#6b7280", // gray
};

/** Get the Tailwind-compatible background class for a band. */
export function getBandBgClass(band: string | null): string {
  const map: Record<string, string> = {
    TD: "bg-green-500",
    TS: "bg-yellow-500",
    Cat1: "bg-orange-500",
    Cat2: "bg-red-500",
    "Cat3+": "bg-red-800",
  };
  return band ? map[band] ?? "bg-gray-400" : "bg-gray-400";
}

/** Get text color class for a band. */
export function getBandTextClass(band: string | null): string {
  const map: Record<string, string> = {
    TD: "text-green-600",
    TS: "text-yellow-600",
    Cat1: "text-orange-600",
    Cat2: "text-red-600",
    "Cat3+": "text-red-900",
  };
  return band ? map[band] ?? "text-gray-500" : "text-gray-500";
}

/** Format a wind speed with units. */
export function formatWindSpeed(speed: number | null, unit = "kt"): string {
  if (speed === null || speed === undefined) return "—";
  return `${Math.round(speed)} ${unit}`;
}

/** The non-operational disclaimer shown throughout the app. */
export const DISCLAIMER =
  "⚠️ Research estimate — not an official forecast. Do not use for emergency decisions.";

/** Classify a wind speed into an intensity band name. */
export function classifyBand(speed: number): string {
  if (speed <= 33) return "TD";
  if (speed <= 63) return "TS";
  if (speed <= 82) return "Cat1";
  if (speed <= 95) return "Cat2";
  return "Cat3+";
}

