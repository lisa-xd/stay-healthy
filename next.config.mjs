/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  images: {
    // posters are rendered as plain <img> (provider URLs are runtime-only);
    // keep the optimizer out of the way entirely.
    unoptimized: true,
  },
  async rewrites() {
    return [
      { source: '/favicon.ico', destination: '/assets/img/favicon.svg' },
      { source: '/favicon.svg', destination: '/assets/img/favicon.svg' },
    ];
  },
  async headers() {
    return [
      {
        source: '/assets/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }],
      },
      {
        source: '/favicon.:ext(ico|svg)',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }],
      },
      {
        source: '/(.*)',
        headers: [
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
        ],
      },
    ];
  },
};

export default nextConfig;
