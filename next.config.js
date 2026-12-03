/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // Izinkan upload gambar hadiah (maks 2MB) via Server Action.
    serverActions: { bodySizeLimit: "3mb" },
  },
};

module.exports = nextConfig;
