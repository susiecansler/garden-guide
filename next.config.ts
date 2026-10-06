import type { NextConfig } from "next";

// GitHub Pages serves this repo at susiecansler.github.io/garden-guide/,
// so production builds are static files under that sub-path.
const isProd = process.env.NODE_ENV === "production";
const basePath = isProd ? "/garden-guide" : "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  // Plain <img> tags don't get basePath automatically, so expose it for photo URLs.
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  images: { unoptimized: true },
};

export default nextConfig;
