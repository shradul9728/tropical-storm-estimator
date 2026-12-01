import { NextResponse } from "next/server";
import { proxyJsonIfLocal } from "@/lib/storm-backend";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const proxied = await proxyJsonIfLocal("/api/v1/storms");
  if (proxied) return proxied;

  return NextResponse.json({
    storms: [],
    total: 0,
    note: "Storm manifest dataset is stored locally and not bundled into serverless deployments.",
  });
}
