"use client";

import { getSampleImageUrl, type SampleInfo } from "@/lib/api";
import { formatWindSpeed, getBandBgClass } from "@/lib/utils";

interface ImagePanelProps {
  sample: SampleInfo | null;
  predictedSpeed?: number | null;
  predictedBand?: string | null;
}

export default function ImagePanel({
  sample,
  predictedSpeed,
  predictedBand,
}: ImagePanelProps) {
  if (!sample) {
    return (
      <div className="bg-white rounded-lg shadow border border-gray-200 p-8 flex items-center justify-center min-h-[400px]">
        <p className="text-gray-400 text-sm">Select a sample to view its satellite image</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
      <div className="p-4 border-b border-gray-100">
        <h3 className="font-semibold text-gray-800">
          Sample: {sample.sample_id}
        </h3>
        <p className="text-xs text-gray-500 mt-1">
          Storm {sample.storm_id} · t={sample.relative_time}
        </p>
      </div>

      {/* Image */}
      <div className="bg-gray-900 flex items-center justify-center p-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={getSampleImageUrl(sample.sample_id)}
          alt={`Satellite image for sample ${sample.sample_id}`}
          className="max-w-full max-h-[350px] object-contain rounded"
          loading="lazy"
        />
      </div>

      {/* Info bar */}
      <div className="p-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <span className="text-gray-500 text-xs block">Actual</span>
          <span className="font-semibold text-gray-800">
            {sample.has_label
              ? formatWindSpeed(sample.wind_speed)
              : "No label"}
          </span>
          {sample.intensity_band && (
            <span
              className={`ml-2 text-xs px-2 py-0.5 rounded-full text-white ${getBandBgClass(sample.intensity_band)}`}
            >
              {sample.intensity_band}
            </span>
          )}
        </div>

        {predictedSpeed !== undefined && predictedSpeed !== null && (
          <div>
            <span className="text-gray-500 text-xs block">Predicted</span>
            <span className="font-semibold text-blue-700">
              {formatWindSpeed(predictedSpeed)}
            </span>
            {predictedBand && (
              <span
                className={`ml-2 text-xs px-2 py-0.5 rounded-full text-white ${getBandBgClass(predictedBand)}`}
              >
                {predictedBand}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

