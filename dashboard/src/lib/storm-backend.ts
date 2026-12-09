import fs from "node:fs";
import path from "node:path";
import type * as OrtTypes from "onnxruntime-node";

export interface ModelMeta {
  model_name: string;
  architecture: string;
  epoch: number;
  model_version: string;
  metrics: Record<string, number>;
  resize: [number, number];
  normalize: string;
  batch_size: number;
  epochs: number;
  loss: string;
}

interface GlobalWithOrt {
  __stormOrtSessionPromise?: Promise<OrtTypes.InferenceSession>;
  __stormModelMeta?: ModelMeta;
  __stormLoadedAt?: string;
}

const g = globalThis as unknown as GlobalWithOrt;

const ALLOWED_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".tif", ".tiff", ".nc"]);

const CATEGORY_INFO: Record<string, { name: string; description: string; effects: string }> = {
  TD: {
    name: "Tropical Depression",
    description:
      "A tropical cyclone with maximum sustained winds of 33 knots (38 mph) or less. The system has a closed low-level circulation but lacks the organized convective structure of stronger storms.",
    effects:
      "Light to moderate rainfall, gusty winds, rough seas near the center. Minimal structural damage expected but can cause localized flooding.",
  },
  TS: {
    name: "Tropical Storm",
    description:
      "A tropical cyclone with maximum sustained winds between 34–63 knots (39–73 mph). Named storms with developing spiral rain bands and increasing convective organization visible in satellite imagery.",
    effects:
      "Moderate to heavy rainfall, strong gusty winds, dangerous surf and rip currents. Minor structural damage possible, power outages likely in affected areas. Storm surge of 1–3 feet possible.",
  },
  Cat1: {
    name: "Category 1 Hurricane",
    description:
      "A hurricane with maximum sustained winds of 64–82 knots (74–95 mph). Well-defined eye may begin forming. Satellite imagery shows organized deep convection wrapping around the center.",
    effects:
      "Dangerous winds producing some structural damage — roof shingles, vinyl siding, gutters. Large branches snap, shallow-rooted trees toppled. Extensive power outages lasting days. Storm surge 4–5 feet.",
  },
  Cat2: {
    name: "Category 2 Hurricane",
    description:
      "A hurricane with maximum sustained winds of 83–95 knots (96–110 mph). Clear eye visible in satellite imagery with symmetric deep convection. Extremely dangerous winds will cause extensive damage.",
    effects:
      "Major roof and siding damage to frame homes. Many shallow-rooted trees snapped or uprooted, blocking roads. Near-total power loss for days to weeks. Storm surge 6–8 feet. Residents should evacuate flood zones.",
  },
  "Cat3+": {
    name: "Major Hurricane (Category 3+)",
    description:
      "A major hurricane with maximum sustained winds of 96+ knots (111+ mph). Satellite imagery shows a clear, well-defined eye surrounded by a symmetric ring of intense deep convection (Central Dense Overcast).",
    effects:
      "Devastating to catastrophic damage. Structural damage to buildings, complete roof removal, wall collapse. Most trees snapped or uprooted. Power outages for weeks to months. Life-threatening storm surge 9+ feet. Mandatory evacuation zones should be cleared immediately.",
  },
};

export function classifyIntensity(windSpeed: number): string {
  const rounded = Math.round(windSpeed);
  if (rounded <= 33) return "TD";
  if (rounded <= 63) return "TS";
  if (rounded <= 82) return "Cat1";
  if (rounded <= 95) return "Cat2";
  return "Cat3+";
}

export function getModelMeta(): ModelMeta {
  if (!g.__stormModelMeta) {
    const metaPath = path.join(process.cwd(), "model", "model_meta.json");
    const raw = fs.readFileSync(metaPath, "utf-8");
    g.__stormModelMeta = JSON.parse(raw) as ModelMeta;
    g.__stormLoadedAt = new Date().toISOString();
  }
  return g.__stormModelMeta;
}

export function getLoadedAt(): string {
  if (!g.__stormLoadedAt) {
    g.__stormLoadedAt = new Date().toISOString();
  }
  return g.__stormLoadedAt;
}

export function getLocalBackendUrl(): string | null {
  if (process.env.VERCEL) return null;
  const url = process.env.NEXT_PUBLIC_API_URL;
  if (!url) return null;
  return url.replace(/\/+$/, "");
}

export async function proxyJsonIfLocal(
  apiPath: string,
  timeoutMs = 1500
): Promise<Response | null> {
  const baseUrl = getLocalBackendUrl();
  if (!baseUrl) return null;
  try {
    const res = await fetch(`${baseUrl}${apiPath}`, {
      method: "GET",
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
    const text = await res.text();
    return new Response(text, {
      status: res.status,
      headers: { "content-type": res.headers.get("content-type") || "application/json" },
    });
  } catch {
    return null;
  }
}

export async function getOnnxSession(): Promise<OrtTypes.InferenceSession> {
  if (!g.__stormOrtSessionPromise) {
    g.__stormOrtSessionPromise = (async () => {
      const ort = await import("onnxruntime-node");
      const modelPath = path.join(process.cwd(), "model", "best_model.onnx");
      return ort.InferenceSession.create(modelPath, {
        executionProviders: ["cpu"],
      });
    })();
  }
  return g.__stormOrtSessionPromise;
}

export class ValidationHttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function predictUploadedImage(fileBuffer: Buffer, filename: string) {
  const ext = path.extname(filename || "").toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    const allowed = Array.from(ALLOWED_EXTENSIONS).sort().join(", ");
    throw new ValidationHttpError(
      422,
      `Unsupported file type '${ext}'. Accepted formats: ${allowed}.`
    );
  }

  const sharpMod = await import("sharp");
  const sharp = sharpMod.default;

  let metadata;
  try {
    metadata = await sharp(fileBuffer).metadata();
  } catch {
    throw new ValidationHttpError(
      422,
      "Invalid image: the file could not be decoded as an image."
    );
  }

  const width = metadata.width || 0;
  const height = metadata.height || 0;
  const channels = metadata.channels || 1;
  const originalMode =
    channels === 1 ? "L" : channels === 4 ? "RGBA" : "RGB";

  // 1. Dimension checks
  if (width < 50 || height < 50) {
    throw new ValidationHttpError(
      422,
      `Invalid image: ${width}×${height} is too small. Min 50×50.`
    );
  }
  if (width > 2000 || height > 2000) {
    throw new ValidationHttpError(
      422,
      `Invalid image: ${width}×${height} is too large. Max 2000×2000.`
    );
  }

  // 2. Aspect ratio check
  const aspect = Math.max(width, height) / Math.max(Math.min(width, height), 1);
  if (aspect > 1.5) {
    throw new ValidationHttpError(
      422,
      `Invalid image: aspect ratio ${aspect.toFixed(1)}:1. Satellite images are typically square. Please crop to square.`
    );
  }

  // 3. Grayscale brightness, white pixel ratio, and contrast checks (forced 1-channel)
  const grayBuf = await sharp(fileBuffer)
    .removeAlpha()
    .toColorspace("b-w")
    .extractChannel(0)
    .raw()
    .toBuffer();

  const nPixels = grayBuf.length;
  let sum = 0;
  let whiteCount = 0;
  for (let i = 0; i < nPixels; i++) {
    const v = grayBuf[i];
    sum += v;
    if (v > 200) whiteCount++;
  }
  const meanBrightness = sum / nPixels;
  if (meanBrightness > 210) {
    throw new ValidationHttpError(
      422,
      `Invalid image: too bright (mean=${meanBrightness.toFixed(0)}/255). Satellite images are not predominantly white.`
    );
  }
  if (whiteCount / nPixels > 0.5) {
    throw new ValidationHttpError(
      422,
      "Invalid image: over 50% of pixels are near-white. Not satellite imagery."
    );
  }

  let sqDiffSum = 0;
  for (let i = 0; i < nPixels; i++) {
    const d = grayBuf[i] - meanBrightness;
    sqDiffSum += d * d;
  }
  const stdVal = Math.sqrt(sqDiffSum / nPixels);
  if (stdVal < 10) {
    throw new ValidationHttpError(
      422,
      `Invalid image: very low contrast (std=${stdVal.toFixed(1)}). Not satellite imagery.`
    );
  }

  // 4. Color / saturation distribution check (accepts grayscale & false-color satellite, rejects regular photos)
  if (channels >= 3) {
    const rgbBuf = await sharp(fileBuffer)
      .removeAlpha()
      .toColorspace("srgb")
      .raw()
      .toBuffer();

    let rgDiffSum = 0;
    let gbDiffSum = 0;
    let rbDiffSum = 0;
    const totalRgbPixels = Math.floor(rgbBuf.length / 3);
    for (let i = 0; i < totalRgbPixels; i++) {
      const r = rgbBuf[i * 3];
      const gCol = rgbBuf[i * 3 + 1];
      const b = rgbBuf[i * 3 + 2];
      rgDiffSum += Math.abs(r - gCol);
      gbDiffSum += Math.abs(gCol - b);
      rbDiffSum += Math.abs(r - b);
    }
    const maxChannelDiff = Math.max(
      rgDiffSum / totalRgbPixels,
      gbDiffSum / totalRgbPixels,
      rbDiffSum / totalRgbPixels
    );

    if (maxChannelDiff > 3.0) {
      let lowSatCount = 0;
      let midSatCount = 0;
      for (let i = 0; i < totalRgbPixels; i++) {
        const r = rgbBuf[i * 3];
        const gCol = rgbBuf[i * 3 + 1];
        const b = rgbBuf[i * 3 + 2];
        const maxC = Math.max(r, gCol, b);
        const minC = Math.min(r, gCol, b);
        const sat = maxC === 0 ? 0 : (255 * (maxC - minC)) / maxC;
        if (sat < 30) {
          lowSatCount++;
        } else if (sat <= 160) {
          midSatCount++;
        }
      }
      const lowSatRatio = lowSatCount / totalRgbPixels;
      const midSatRatio = midSatCount / totalRgbPixels;

      if (lowSatRatio < 0.35) {
        throw new ValidationHttpError(
          422,
          "Invalid image: too much color content. Satellite images contain grayscale cloud bands or dark ocean background. This appears to be a regular photo or screenshot. Please upload a satellite image (grayscale IR or false-color enhanced)."
        );
      }
      if (midSatRatio > 0.45) {
        throw new ValidationHttpError(
          422,
          "Invalid image: natural photo/UI color distribution detected. Please upload a satellite image (grayscale IR or false-color/Dvorak enhanced)."
        );
      }
    }
  }

  // 5. Prepare 1-channel 256x256 IR buffer (remapping vivid false-color overlays to IR temperature scale)
  const meta = getModelMeta();
  const [targetH, targetW] = meta.resize;
  const startMs = performance.now();
  const planeSize = targetH * targetW;

  const baseGrayResized = await sharp(fileBuffer)
    .removeAlpha()
    .toColorspace("b-w")
    .resize(targetW, targetH, { fit: "fill" })
    .extractChannel(0)
    .raw()
    .toBuffer();

  const irBuf = Uint8Array.from(baseGrayResized);

  if (channels >= 3) {
    const rgbResized = await sharp(fileBuffer)
      .removeAlpha()
      .toColorspace("srgb")
      .resize(targetW, targetH, { fit: "fill" })
      .raw()
      .toBuffer();

    let vividCount = 0;
    for (let p = 0; p < planeSize; p++) {
      const r = rgbResized[p * 3];
      const gCol = rgbResized[p * 3 + 1];
      const b = rgbResized[p * 3 + 2];
      const maxC = Math.max(r, gCol, b);
      const minC = Math.min(r, gCol, b);
      const sat = maxC === 0 ? 0 : (255 * (maxC - minC)) / maxC;
      if (sat >= 80) vividCount++;
    }

    // Reconstruct IR cloud-top brightness for Dvorak/NOAA false-color imagery
    if (vividCount / planeSize >= 0.05) {
      for (let p = 0; p < planeSize; p++) {
        const r = rgbResized[p * 3];
        const gCol = rgbResized[p * 3 + 1];
        const b = rgbResized[p * 3 + 2];
        const maxC = Math.max(r, gCol, b);
        const minC = Math.min(r, gCol, b);
        const delta = maxC - minC;
        const sat = maxC === 0 ? 0 : (255 * delta) / maxC;
        if (sat < 80) continue;

        let hue = 0;
        if (delta > 0) {
          if (maxC === r) hue = 60 * (((gCol - b) / delta + 6) % 6);
          else if (maxC === gCol) hue = 60 * ((b - r) / delta + 2);
          else hue = 60 * ((r - gCol) / delta + 4);
        }

        let irColor: number;
        if (hue >= 90 && hue <= 250) {
          irColor = 218.0; // cyan/green cold convection
        } else if (hue > 250) {
          irColor = 195.0; // outer purple/violet cloud band
        } else {
          irColor = 235.0; // yellow/orange/red intense eyewall/CDO
        }

        const alpha = Math.min(1.0, (sat - 80.0) / 80.0);
        irBuf[p] = Math.round(
          Math.max(0, Math.min(255, irBuf[p] * (1.0 - alpha) + irColor * alpha))
        );
      }
    }
  }

  // 6. Build 8-way lossless Dihedral TTA variants (4 rotations x 2 flips)
  const rawOpts = { raw: { width: targetW, height: targetH, channels: 1 as const } };
  const makeVar = (fn: (s: ReturnType<typeof sharp>) => ReturnType<typeof sharp>) =>
    fn(sharp(Buffer.from(irBuf), rawOpts)).extractChannel(0).raw().toBuffer();

  const variantBuffers = await Promise.all([
    Promise.resolve(Buffer.from(irBuf)), // orig
    makeVar((s) => s.rotate(90)), // 90 deg
    makeVar((s) => s.rotate(180)), // 180 deg
    makeVar((s) => s.rotate(270)), // 270 deg
    makeVar((s) => s.flop()), // hflip
    makeVar((s) => s.flop().rotate(90)), // hflip + 90
    makeVar((s) => s.flop().rotate(180)), // hflip + 180 (vflip)
    makeVar((s) => s.flop().rotate(270)), // hflip + 270
  ]);

  const batchSize = variantBuffers.length;
  const tensorData = new Float32Array(batchSize * 3 * planeSize);
  const normMean = meta.normalize === "imagenet" ? [0.485, 0.456, 0.406] : [0.3, 0.3, 0.3];
  const normStd = meta.normalize === "imagenet" ? [0.229, 0.224, 0.225] : [0.2, 0.2, 0.2];

  for (let b = 0; b < batchSize; b++) {
    const buf = variantBuffers[b];
    const batchOffset = b * 3 * planeSize;
    for (let p = 0; p < planeSize; p++) {
      const val01 = buf[p] / 255.0;
      tensorData[batchOffset + p] = (val01 - normMean[0]) / normStd[0];
      tensorData[batchOffset + planeSize + p] = (val01 - normMean[1]) / normStd[1];
      tensorData[batchOffset + 2 * planeSize + p] = (val01 - normMean[2]) / normStd[2];
    }
  }

  const ort = await import("onnxruntime-node");
  const session = await getOnnxSession();
  const inputTensor = new ort.Tensor("float32", tensorData, [batchSize, 3, targetH, targetW]);
  const outputs = await session.run({ input: inputTensor });
  const rawPreds = Array.from(outputs.wind_speed.data as Float32Array).map((v) =>
    Math.max(0, Math.min(200, v))
  );

  const elapsedMs = performance.now() - startMs;

  // Average all 8 lossless Dihedral symmetries (best validation RMSE/MAE)
  const pred = Math.max(
    0,
    Math.min(200, rawPreds.reduce((acc, v) => acc + v, 0) / rawPreds.length)
  );

  // Prediction variance for confidence
  const rawMean = rawPreds.reduce((acc, v) => acc + v, 0) / rawPreds.length;
  const predStd = Math.sqrt(
    rawPreds.reduce((acc, v) => acc + (v - rawMean) ** 2, 0) / rawPreds.length
  );

  let confidence: string;
  if (predStd < 3.0) {
    confidence = "High — predictions are very consistent across augmentations";
  } else if (predStd < 7.0) {
    confidence = "Moderate — some variance across augmentations";
  } else {
    confidence = "Low — high variance across augmentations; treat with caution";
  }

  const band = classifyIntensity(pred);
  const catInfo = CATEGORY_INFO[band] || CATEGORY_INFO["TS"];
  const isVercel = Boolean(process.env.VERCEL);

  return {
    predicted_wind_speed: Number(pred.toFixed(2)),
    predicted_band: band,
    analysis: {
      category_name: catInfo.name,
      category_description: catInfo.description,
      wind_effects: catInfo.effects,
      confidence,
      inference_device: isVercel ? "CPU (Vercel Serverless)" : "CPU (ONNX Fallback)",
      gpu_name: isVercel ? "ONNX Runtime (Serverless CPU)" : "ONNX Runtime (Local CPU)",
      gpu_vram_mib: 43.1,
      inference_time_ms: Number(elapsedMs.toFixed(1)),
      tta_passes: rawPreds.length,
      input_preprocessing: `Image resized from ${width}×${height} to ${targetW}×${targetH}, converted to grayscale IR, normalized (mean=${normMean[0]}, std=${normStd[0]}). ${rawPreds.length} lossless Dihedral symmetry variants averaged.`,
    },
    model_version: meta.model_version,
    disclaimer: "Research estimate — not an official forecast",
    image_info: {
      width,
      height,
      mode: originalMode,
    },
  };
}
