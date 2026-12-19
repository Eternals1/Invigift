import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["heic-convert", "heic-decode", "jpeg-js", "pngjs"],
};

export default nextConfig;
