// Profiles whose deployment serves the 3D control center in
// public/control-center. Keep in step with `controlCenter` in lib/content.
const CONTROL_CENTER_PROFILES = ['bhanuvarshini'];
// The profile a deployment seeds when SEED_PROFILE is unset (lib/content).
const seedProfile = (process.env.SEED_PROFILE || 'bhanuvarshini').trim().toLowerCase();
const hasControlCenter = CONTROL_CENTER_PROFILES.includes(seedProfile);

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['three'],
  async rewrites() {
    // The page is a static file; this gives it a clean address.
    return hasControlCenter ? [{ source: '/control-center', destination: '/control-center/index.html' }] : [];
  },
  async redirects() {
    // Another client's deployment builds from the same repository: keep one
    // client's page off another client's domain.
    return hasControlCenter
      ? []
      : [
          { source: '/control-center', destination: '/', permanent: false },
          { source: '/control-center/:path*', destination: '/', permanent: false },
        ];
  },
};

export default nextConfig;
