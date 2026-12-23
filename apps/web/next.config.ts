import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@scriptflow/shared-types', '@scriptflow/validation'],
};

export default nextConfig;
