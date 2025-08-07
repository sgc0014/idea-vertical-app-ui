/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@workspace/ui"],
  webpack: (config) => {
    config.resolve = config.resolve || {};
    config.resolve.alias = config.resolve.alias || {};
    config.resolve.alias["@"] = require("path").resolve(
      __dirname,
      "../../packages/ui/src"
    );
    return config;
  },
};

export default nextConfig;
