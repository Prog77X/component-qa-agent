/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // 为服务端组件/Route Handler 标记外部依赖，避免将 chromadb 打进浏览器 bundle
  experimental: {
    serverComponentsExternalPackages: ["chromadb"],
  },
};

module.exports = nextConfig;
