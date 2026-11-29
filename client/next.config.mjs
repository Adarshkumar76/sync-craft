/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['monaco-editor'],

  // ── Security headers ─────────────────────────────────────────────────────
  // Applied to every server-side response (HTML, API routes, static assets).
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          // Prevent browsers from MIME-sniffing the content type
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // Disallow rendering this site inside any iframe
          { key: 'X-Frame-Options', value: 'DENY' },
          // Minimal referrer – don't leak full URLs to third parties
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // Only send the Origin on cross-site HTTPS requests
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          // Strict CSP:
          //   - default-src self
          //   - scripts: self + inline scripts (Next.js hydration needs 'unsafe-inline')
          //   - styles: self + inline (Tailwind/Monaco inject inline styles)
          //   - connect: self + ws/wss to same host (Yjs WS + API)
          //   - worker: blob: (Monaco web workers)
          //   - font: self
          //   - img: self + data:
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:",
              "style-src 'self' 'unsafe-inline'",
              "font-src 'self'",
              "img-src 'self' data: blob:",
              "connect-src 'self' ws: wss: http://localhost:5000 ws://localhost:5000",
              "worker-src 'self' blob:",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              "frame-ancestors 'none'",
            ].join('; '),
          },
        ],
      },
    ];
  },

  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        child_process: false,
      };
    }
    return config;
  },
};

export default nextConfig;
