import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Disable React Strict Mode — prevents the double-invoke bug
  // that causes profile/messages/donations to require a refresh on first load.
  // Strict Mode is a development-only feature; this has zero effect in production.
  reactStrictMode: false,
};

export default nextConfig;
