"use client";

import { useState, useEffect } from "react";
import {
  getStorms,
  getSamples,
  getStormTimeline,
  getActiveModel,
  getHealth,
  type StormListItem,
  type SampleInfo,
  type StormTimelineResponse,
  type ActiveModelResponse,
  type HealthResponse,
} from "@/lib/api";

// ---------------------------------------------------------------------------
// useHealth
// ---------------------------------------------------------------------------

export function useHealth() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getHealth()
      .then(setHealth)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return { health, error, loading };
}

// ---------------------------------------------------------------------------
// useStorms
// ---------------------------------------------------------------------------

export function useStorms() {
  const [storms, setStorms] = useState<StormListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getStorms()
      .then((res) => {
        setStorms(res.storms);
        setTotal(res.total);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return { storms, total, loading, error };
}

// ---------------------------------------------------------------------------
// useSamples
// ---------------------------------------------------------------------------

export function useSamples(stormId?: string, page = 1, pageSize = 50) {
  const [samples, setSamples] = useState<SampleInfo[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    getSamples({ storm_id: stormId, page, page_size: pageSize })
      .then((res) => {
        setSamples(res.samples);
        setTotal(res.total);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [stormId, page, pageSize]);

  return { samples, total, loading, error };
}

// ---------------------------------------------------------------------------
// useTimeline
// ---------------------------------------------------------------------------

export function useTimeline(stormId: string | null) {
  const [timeline, setTimeline] = useState<StormTimelineResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!stormId) {
      setTimeline(null);
      return;
    }
    setLoading(true);
    getStormTimeline(stormId)
      .then(setTimeline)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [stormId]);

  return { timeline, loading, error };
}

// ---------------------------------------------------------------------------
// useModelInfo
// ---------------------------------------------------------------------------

export function useModelInfo() {
  const [model, setModel] = useState<ActiveModelResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getActiveModel()
      .then(setModel)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return { model, loading, error };
}

