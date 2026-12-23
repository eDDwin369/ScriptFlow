import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: [
    '@scriptflow/shared-types',
    '@scriptflow/validation',
    '@scriptflow/screenplay-engine',
    '@scriptflow/editor-extensions',
  ],
};

export default nextConfig;
