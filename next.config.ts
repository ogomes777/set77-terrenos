import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Sem imagens remotas, sem CDN externo: todos os assets são locais e versionados.
  images: { unoptimized: true },
};

export default nextConfig;
