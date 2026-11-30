import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The Docker image ships only the files the server needs (see Dockerfile).
  ...(process.env.STANDALONE === "1" ? { output: "standalone" as const } : {}),
  // Share card fonts are read from disk at runtime, so ship them with the server build.
  outputFileTracingIncludes: { "/**/*": ["./src/assets/*.ttf"] },
  experimental: { serverActions: { bodySizeLimit: `${Number(process.env.MAX_UPLOAD_MB ?? 50)}mb` } },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
