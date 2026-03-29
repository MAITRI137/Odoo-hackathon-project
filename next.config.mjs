/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  output: "standalone",
  experimental: {
    serverComponentsExternalPackages: [
      "@prisma/client",
      "nodemailer",
      "pdf-to-png-converter",
      "tesseract.js"
    ]
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff"
          },
          {
            key: "X-Frame-Options",
            value: "DENY"
          },
          {
            key: "Referrer-Policy",
            value: "same-origin"
          },
          {
            key: "Permissions-Policy",
            value: "camera=(self), microphone=()"
          }
        ]
      }
    ];
  },
  images: {
    remotePatterns: []
  }
};

export default nextConfig;
