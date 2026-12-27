import type { NextConfig } from 'next';

/**
 * 정적 export — `next build` 가 out/ 에 HTML·JS·CSS 만 만든다.
 * Vercel 에서 함수·ISR 없이 CDN 정적 파일로만 서빙된다 (Fast Origin Transfer · ISR Reads 0).
 * 데이터는 GHA 가 매시 커밋하는 public/dashboard.snapshot.json → 커밋마다 재빌드로 갱신.
 * ISR(revalidate)·서버 함수를 다시 넣지 말 것: 페이지 1장이 15MB 라 Hobby 한도(10GB/월)를 열흘 안에 넘긴다.
 */
const nextConfig: NextConfig = {
  output: 'export',
};

export default nextConfig;
