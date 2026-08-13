import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    // Evidence photos are local SVG illustrations; the optimizer rejects SVG
    // by default, and a static prototype gains nothing from optimization.
    unoptimized: true,
  },
};

export default nextConfig;
