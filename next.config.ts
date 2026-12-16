import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["node-cron", "bcryptjs"],
  images: { remotePatterns: [{ protocol: "https", hostname: "avatars.githubusercontent.com" }] },
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
};

export default nextConfig;
