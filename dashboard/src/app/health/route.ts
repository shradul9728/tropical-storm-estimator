import { NextResponse } from "next/server";
import { getOnnxSession, proxyJsonIfLocal } from "@/lib/storm-backend";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const proxied = await proxyJsonIfLocal("/health");
  if (proxied) return proxied;

  let modelLoaded = false;
  try {
    await getOnnxSession();
    modelLoaded = true;
  } catch {
    modelLoaded = false;
  }

  return NextResponse.json({
    status: "ok",
    version: "0.1.0",
    model_loaded: modelLoaded,
    timestamp: new Date().toISOString(),
  });
}
