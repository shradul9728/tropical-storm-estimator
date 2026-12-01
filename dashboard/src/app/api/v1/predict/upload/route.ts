import { NextResponse } from "next/server";
import {
  getLocalBackendUrl,
  predictUploadedImage,
  ValidationHttpError,
} from "@/lib/storm-backend";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { detail: "Invalid multipart form data.", error_code: "BAD_REQUEST" },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!file || !(file instanceof File)) {
    return NextResponse.json(
      { detail: "Missing uploaded file field 'file'.", error_code: "MISSING_FILE" },
      { status: 422 }
    );
  }

  const arrayBuf = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuf);
  const filename = file.name || "upload.png";

  // Locally, prefer the GPU FastAPI backend if it is running
  const localUrl = getLocalBackendUrl();
  if (localUrl) {
    try {
      const forwardForm = new FormData();
      forwardForm.append(
        "file",
        new Blob([arrayBuf], { type: file.type || "application/octet-stream" }),
        filename
      );
      const upstream = await fetch(`${localUrl}/api/v1/predict/upload`, {
        method: "POST",
        body: forwardForm,
        signal: AbortSignal.timeout(30000),
      });
      const text = await upstream.text();
      return new Response(text, {
        status: upstream.status,
        headers: {
          "content-type": upstream.headers.get("content-type") || "application/json",
        },
      });
    } catch {
      // Local Python backend is not running; fall through to built-in ONNX inference
    }
  }

  try {
    const result = await predictUploadedImage(buffer, filename);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    if (err instanceof ValidationHttpError) {
      return NextResponse.json(
        { detail: err.message, error_code: "INVALID_IMAGE" },
        { status: err.status }
      );
    }
    return NextResponse.json(
      {
        detail: err instanceof Error ? err.message : "Prediction failed.",
        error_code: "INFERENCE_ERROR",
      },
      { status: 500 }
    );
  }
}
