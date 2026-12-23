'use client';

import { useEffect } from 'react';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export function ApiWarmup() {
  useEffect(() => {
    fetch(`${API_BASE_URL}/api/v1/health`, { method: 'GET' }).catch(() => {});
  }, []);

  return null;
}
