import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // Standalone is for the VPS image. Leaving it on when VERCEL is set breaks Vercel builds.
  ...(process.env.VERCEL ? {} : { output: "standalone" as const }),
  // A lockfile in the user home would otherwise become the trace root.
  outputFileTracingRoot: path.join(__dirname),
  eslint: { ignoreDuringBuilds: true },
  poweredByHeader: false,
};

export default nextConfig;
