import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  async headers() {
    // map tiles and the overview are regenerated under the same names, so cache for a day rather than forever
    return [{ source: '/map/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] }];
  },
};

export default nextConfig;
