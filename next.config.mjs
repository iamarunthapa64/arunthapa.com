/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  webpack: (config, { dev }) => {
    if (dev) {
      // Avoid OneDrive file-locking / PackFileCacheStrategy ENOENT errors on Windows.
      config.cache = false;
    }
    return config;
  },
};

export default nextConfig;
