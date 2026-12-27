import type { NextConfig } from 'next';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** 정적 export — 루트 next.config.ts 와 동일 (함수·ISR 없음) */
const nextConfig: NextConfig = {
  output: 'export',
  outputFileTracingRoot: path.join(__dirname, '..'),
};

export default nextConfig;
