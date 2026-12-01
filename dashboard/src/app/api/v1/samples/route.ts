import { NextResponse } from "next/server";
import { proxyJsonIfLocal } from "@/lib/storm-backend";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const query = url.search || "";
  const proxied = await proxyJsonIfLocal(`/api/v1/samples${query}`);
  if (proxied) return proxied;

  const page = Number(url.searchParams.get("page") || "1");
  const pageSize = Number(url.searchParams.get("page_size") || "50");

  return NextResponse.json({
    samples: [],
    total: 0,
    page,
    page_size: pageSize,
    filters_applied: {},
    note: "Sample manifest dataset is stored locally and not bundled into serverless deployments.",
  });
}
