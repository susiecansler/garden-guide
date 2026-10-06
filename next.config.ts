import type { NextConfig } from "next";

// GitHub Pages serves this repo at susiecansler.github.io/garden-guide/,
// so production builds are static files under that sub-path.
const isProd = process.env.NODE_ENV === "production";

const nextConfig: NextConfig = {
  output: "export",
  basePath: isProd ? "/garden-guide" : "",
  images: { unoptimized: true },
};

export default nextConfig;
