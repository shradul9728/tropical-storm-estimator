/**
 * API client for the Storm Estimator backend.
 * All functions call the FastAPI server and return typed responses.
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface HealthResponse {
  status: string;
  version: string;
  model_loaded: boolean;
  timestamp: string;
}

export interface SampleInfo {
  sample_id: string;
  storm_id: string;
  relative_time: number;
  wind_speed: number | null;
  has_label: boolean;
  intensity_band: string | null;
}

export interface SampleListResponse {
  samples: SampleInfo[];
  total: number;
  page: number;
  page_size: number;
  filters_applied: Record<string, string>;
}

export interface StormListItem {
  storm_id: string;
  sample_count: number;
  has_labels: boolean;
}

export interface StormListResponse {
  storms: StormListItem[];
  total: number;
}

export interface StormTimelinePoint {
  relative_time: number;
  predicted_wind_speed: number | null;
  actual_wind_speed: number | null;
  sample_id: string;
}

export interface StormTimelineResponse {
  storm_id: string;
  points: StormTimelinePoint[];
  model_version: string;
  target_unit: string;
}

export interface ActiveModelResponse {
  model_name: string;
  architecture: string;
  checkpoint_path: string;
  config_summary: Record<string, unknown>;
  loaded_at: string;
  target_unit: string;
}

export interface PredictionResult {
  sample_id: string;
  predicted_wind_speed: number;
  predicted_band: string;
  target_unit: string;
  model_version: string;
  disclaimer: string;
}

export interface PredictionResponse {
  predictions: PredictionResult[];
  model_version: string;
  timestamp: string;
}

// ---------------------------------------------------------------------------
// Fetch helper
// ---------------------------------------------------------------------------

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE}${path}`;
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  if (!res.ok) {
    const errorBody = await res.text().catch(() => "Unknown error");
    throw new Error(`API ${res.status}: ${errorBody}`);
  }

  return res.json() as Promise<T>;
}

// ---------------------------------------------------------------------------
// API functions
// ---------------------------------------------------------------------------

export async function getHealth(): Promise<HealthResponse> {
  return apiFetch<HealthResponse>("/health");
}

export async function getSamples(params?: {
  storm_id?: string;
  split?: string;
  page?: number;
  page_size?: number;
}): Promise<SampleListResponse> {
  const query = new URLSearchParams();
  if (params?.storm_id) query.set("storm_id", params.storm_id);
  if (params?.split) query.set("split", params.split);
  if (params?.page) query.set("page", String(params.page));
  if (params?.page_size) query.set("page_size", String(params.page_size));
  const qs = query.toString();
  return apiFetch<SampleListResponse>(`/api/v1/samples${qs ? `?${qs}` : ""}`);
}

export async function getStorms(): Promise<StormListResponse> {
  return apiFetch<StormListResponse>("/api/v1/storms");
}

export async function getStormTimeline(
  stormId: string,
): Promise<StormTimelineResponse> {
  return apiFetch<StormTimelineResponse>(
    `/api/v1/storms/${encodeURIComponent(stormId)}/timeline`,
  );
}

export async function getActiveModel(): Promise<ActiveModelResponse> {
  return apiFetch<ActiveModelResponse>("/api/v1/models/active");
}

export async function predict(
  sampleIds: string[],
): Promise<PredictionResponse> {
  return apiFetch<PredictionResponse>("/api/v1/predictions", {
    method: "POST",
    body: JSON.stringify({ sample_ids: sampleIds }),
  });
}

export function getSampleImageUrl(sampleId: string): string {
  return `${API_BASE}/api/v1/samples/${encodeURIComponent(sampleId)}/image`;
}

