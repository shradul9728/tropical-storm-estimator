import { NextResponse } from "next/server";
import { getLoadedAt, getModelMeta, proxyJsonIfLocal } from "@/lib/storm-backend";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const proxied = await proxyJsonIfLocal("/api/v1/models/active");
  if (proxied) return proxied;

  try {
    const meta = getModelMeta();
    return NextResponse.json({
      model_name: meta.model_name,
      architecture: meta.architecture,
      checkpoint_path: "model/best_model.onnx",
      config_summary: {
        resize: meta.resize,
        batch_size: meta.batch_size,
        epochs: meta.epochs,
        loss: meta.loss,
      },
      loaded_at: getLoadedAt(),
      target_unit: "knots",
    });
  } catch (err) {
    return NextResponse.json(
      { detail: err instanceof Error ? err.message : "No model loaded" },
      { status: 503 }
    );
  }
}
