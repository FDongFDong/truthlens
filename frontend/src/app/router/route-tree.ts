/**
 * TanStack Router 라우트 트리 정의
 *
 * 의도: 앱의 모든 라우트를 계층적으로 정의하고 타입 안전성 제공
 * 전제: TanStack Router v1.x 사용, 파일 기반 라우팅
 * 한계: 동적 라우트 추가 시 수동 업데이트 필요
 * 대안: 파일 기반 자동 라우트 생성 도구 사용 가능
 */

import { createRootRoute, createRoute } from '@tanstack/react-router';
import { RootLayout } from '../layouts/RootLayout';
import { NotFound } from '../components/NotFound';
import HomePage from '../../pages/home/HomePage';
import AnalyzePage from '../../pages/analyze/AnalyzePage';
import ResultsPage from '../../pages/results/ResultsPage';

// 루트 라우트 정의
const rootRoute = createRootRoute({
  component: RootLayout,
  notFoundComponent: NotFound,
});

// 홈페이지 라우트
const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: HomePage,
});

// 분석 페이지 라우트
const analyzeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/analyze',
  component: AnalyzePage,
  validateSearch: (search: Record<string, unknown>): { mode?: 'lite' | 'pro'; text?: string } => {
    const result: { mode?: 'lite' | 'pro'; text?: string } = {};

    const mode = search.mode as 'lite' | 'pro' | undefined;
    if (mode === 'lite' || mode === 'pro') {
      result.mode = mode;
    }

    const text = search.text as string | undefined;
    if (typeof text === 'string') {
      result.text = text;
    }

    return result;
  },
});

// 결과 페이지 라우트
const resultsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/results/$textHash',
  component: ResultsPage,
  validateSearch: (search: Record<string, unknown>): { mode: 'lite' | 'pro' } => {
    const mode = search.mode as 'lite' | 'pro' | undefined;
    return {
      mode: mode === 'pro' ? 'pro' : 'lite',
    };
  },
});

// 라우트 트리 생성
export const routeTree = rootRoute.addChildren([
  homeRoute,
  analyzeRoute,
  resultsRoute,
]);

// TypeScript 타입 추론을 위한 export
export type RouteTree = typeof routeTree;