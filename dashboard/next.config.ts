import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Disable Turbopack — use webpack so PostCSS + Tailwind v4 generates utility classes
  turbopack: undefined,

  serverExternalPackages: ["onnxruntime-node", "sharp"],

  outputFileTracingIncludes: {
    "/api/v1/predict/upload": ["./model/**/*"],
    "/api/v1/models/active": ["./model/**/*"],
    "/health": ["./model/**/*"],
  },

  outputFileTracingExcludes: {
    "*": [
      "node_modules/onnxruntime-node/bin/napi-v*/win32/**",
      "node_modules/onnxruntime-node/bin/napi-v*/darwin/**",
      "node_modules/onnxruntime-node/bin/napi-v*/linux/arm64/**",
      "node_modules/.pnpm/onnxruntime-node*/node_modules/onnxruntime-node/bin/napi-v*/win32/**",
      "node_modules/.pnpm/onnxruntime-node*/node_modules/onnxruntime-node/bin/napi-v*/darwin/**",
      "node_modules/.pnpm/onnxruntime-node*/node_modules/onnxruntime-node/bin/napi-v*/linux/arm64/**",
    ],
  },

  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "8000",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
    ],
  },
};

export default nextConfig;
