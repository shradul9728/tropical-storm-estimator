"use client";

import { useState } from "react";
import type { StormListItem } from "@/lib/api";

interface StormPickerProps {
  storms: StormListItem[];
  selectedStormId: string | null;
  onSelect: (stormId: string) => void;
  loading?: boolean;
}

export default function StormPicker({
  storms,
  selectedStormId,
  onSelect,
  loading = false,
}: StormPickerProps) {
  const [search, setSearch] = useState("");

  const filtered = storms.filter((s) =>
    s.storm_id.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="bg-white rounded-lg shadow border border-gray-200">
      <div className="p-4 border-b border-gray-100">
        <h2 className="text-lg font-semibold text-gray-800 mb-2">
          🌀 Select Storm
        </h2>
        <input
          type="text"
          placeholder="Search storms..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          aria-label="Search storms"
        />
      </div>
      <div className="overflow-y-auto max-h-96">
        {loading ? (
          <div className="p-4 text-center text-gray-500 text-sm">
            Loading storms...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-4 text-center text-gray-500 text-sm">
            No storms found
          </div>
        ) : (
          <ul role="listbox" aria-label="Storm list">
            {filtered.map((storm) => (
              <li key={storm.storm_id}>
                <button
                  onClick={() => onSelect(storm.storm_id)}
                  className={`w-full text-left px-4 py-3 flex items-center justify-between transition-colors ${
                    selectedStormId === storm.storm_id
                      ? "bg-blue-50 border-l-4 border-blue-500"
                      : "hover:bg-gray-50 border-l-4 border-transparent"
                  }`}
                  role="option"
                  aria-selected={selectedStormId === storm.storm_id}
                >
                  <div>
                    <span className="font-medium text-gray-800 text-sm">
                      {storm.storm_id}
                    </span>
                    <span className="text-xs text-gray-500 ml-2">
                      {storm.sample_count} images
                    </span>
                  </div>
                  {storm.has_labels && (
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                      labeled
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="p-3 border-t border-gray-100 text-xs text-gray-500 text-center">
        {storms.length} storms total
      </div>
    </div>
  );
}

