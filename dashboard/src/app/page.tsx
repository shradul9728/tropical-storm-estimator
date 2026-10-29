"use client";

import Link from "next/link";
import Disclaimer from "@/components/Disclaimer";
import { useHealth } from "@/hooks/useApi";

export default function HomePage() {
  const { health, loading } = useHealth();

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      {/* Hero */}
      <div className="text-center mb-12">
        <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
          🌀 Tropical Storm Intensity Estimator
        </h1>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          Estimate tropical storm maximum sustained wind speed from satellite
          imagery using deep learning. View predictions, explore storm
          timelines, and compare with reference data.
        </p>
      </div>

      {/* Disclaimer */}
      <div className="mb-10">
        <Disclaimer />
      </div>

      {/* Status Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-10">
        <h2 className="text-lg font-semibold mb-4 text-gray-800">
          System Status
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide">
              API
            </p>
            <p className="text-lg font-semibold mt-1">
              {loading ? (
                <span className="text-gray-400">Checking...</span>
              ) : health ? (
                <span className="text-green-600">● Connected</span>
              ) : (
                <span className="text-red-500">● Offline</span>
              )}
            </p>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide">
              Model
            </p>
            <p className="text-lg font-semibold mt-1">
              {loading ? (
                <span className="text-gray-400">—</span>
              ) : health?.model_loaded ? (
                <span className="text-green-600">● Loaded</span>
              ) : (
                <span className="text-amber-500">● Not loaded</span>
              )}
            </p>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide">
              Version
            </p>
            <p className="text-lg font-semibold mt-1 text-gray-700">
              {health?.version ?? "—"}
            </p>
          </div>
        </div>
      </div>

      {/* Feature Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        <Link
          href="/explorer"
          className="group bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md hover:border-blue-300 transition-all"
        >
          <div className="text-3xl mb-3">🔍</div>
          <h3 className="font-semibold text-gray-800 mb-2 group-hover:text-blue-600 transition-colors">
            Storm Explorer
          </h3>
          <p className="text-sm text-gray-600">
            Browse storms, view satellite imagery, inspect predictions vs
            reference data over time.
          </p>
        </Link>

        <Link
          href="/about"
          className="group bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md hover:border-blue-300 transition-all"
        >
          <div className="text-3xl mb-3">📊</div>
          <h3 className="font-semibold text-gray-800 mb-2 group-hover:text-blue-600 transition-colors">
            About the Model
          </h3>
          <p className="text-sm text-gray-600">
            Architecture details, training methodology, evaluation metrics,
            intensity bands, and limitations.
          </p>
        </Link>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="text-3xl mb-3">📡</div>
          <h3 className="font-semibold text-gray-800 mb-2">Data Source</h3>
          <p className="text-sm text-gray-600">
            GOES ABI Band 13 infrared satellite imagery from the DrivenData
            tropical storm competition.
          </p>
        </div>
      </div>

      {/* Quick info */}
      <div className="text-center text-sm text-gray-500">
        <p>
          Target: max sustained wind speed in <strong>knots</strong> ·
          Primary metric: RMSE · Evaluation bands: TD / TS / Cat1 / Cat2 / Cat3+
        </p>
      </div>
    </div>
  );
}
