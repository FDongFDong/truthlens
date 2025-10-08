/**
 * TruthLens 라우터 설정
 * Tanstack Router를 사용한 타입 세이프 라우팅
 */

import { createRouter } from '@tanstack/react-router';
import { routeTree } from './route-tree';

/**
 * 라우터 인스턴스 생성
 */
export const router = createRouter({
  routeTree,
  defaultPreload: 'intent', // 링크 호버 시 프리로드
  defaultPreloadStaleTime: 0,
});

// TypeScript를 위한 라우터 타입 등록
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

export type AppRouter = typeof router;
