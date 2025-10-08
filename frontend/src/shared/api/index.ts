/**
 * TruthLens API 클라이언트 메인 엔트리포인트
 * 모든 API 관련 기능을 중앙화하여 export
 * Mock 사용 금지 - 실제 백엔드 API만 사용
 */

// ==============================================
// 기본 API 클라이언트
// ==============================================
import { apiClient as _apiClient } from './client';
export { APIClient, apiClient, queryKeys, HTTPError } from './client';
export type { AnalysisRequest, AnalysisResponse } from './client';

// ==============================================
// 전문화된 서비스들
// ==============================================
export {
  // 서비스 클래스들
  AIDetectionService,
  TextAnalysisService,
  ResultCacheService,
  ServerStatusService,
  TruthLensAPIService,

  // 싱글톤 인스턴스들
  aiDetectionService,
  textAnalysisService,
  resultCacheService,
  serverStatusService,
  truthlensAPI,

  // React Hook들
  useAIDetection,
  useTextAnalysis,
  useResultCache,
  useServerStatus,
  useTruthLensAPI,
} from './services';

// ==============================================
// 타입 정의들
// ==============================================
export type {
  // AI 검출 관련
  AIDetectionResult,

  // 텍스트 분석 관련
  TextAnalysisResult,
  KoreanSpecificMetrics,

  // 캐시 관련
  CachedResult,
  CacheStats,
  CacheSearchOptions,

  // 서버 상태 관련
  ServerStatus,
  SystemMetrics,
  ProbeResult,
  PerformanceStats,

  // 통합 분석 관련
  FullAnalysisResult,
} from './services';

// ==============================================
// React Query 통합
// ==============================================
export {
  // 쿼리 훅들
  useAIDetectionQuery,
  useAIDetectionMutation,
  useTextAnalysisQuery,
  useKoreanAnalysisQuery,
  useQualityScoreQuery,
  useFullAnalysisQuery,
  useFullAnalysisMutation,
  useCachedResultQuery,
  useCacheStatsQuery,
  useServerStatusQuery,
  useSystemMetricsQuery,
  useSystemOverviewQuery,
  useQuickHealthCheckQuery,

  // 유틸리티 훅들
  useInvalidateQueries,
  usePrefetchQueries,
  useTextAnalysisComplete,

  // 쿼리 키들
  queryKeys as reactQueryKeys,
} from './queries';

// ==============================================
// 레거시 호환성 (기존 코드 지원)
// ==============================================
export {
  analyzeText,
  getAnalysisStatus,
  getAnalysisResult,
  getAnalysisHistory,
  healthCheck,
  analysisKeys,
  withRetry,
  analyzeTextWithRetry,
  AnalysisApiError,
} from './analysis';

export {
  useAnalyzeText,
  useHealthCheck,
  usePerformanceMetrics,
} from './hooks';

// ==============================================
// 에러 처리
// ==============================================
export {
  ErrorClassifier,
  RetryManager,
  CircuitBreaker,
  ErrorLogger,
  globalCircuitBreaker,
  defaultRetryConfig,
  TruthLensError,
} from './errorHandling';

export type {
  ErrorType,
  RetryConfig,
  CircuitState,
} from './errorHandling';

// ==============================================
// 편의 함수들
// ==============================================

/**
 * 빠른 AI 검출 (단일 함수)
 * @param text 분석할 텍스트
 * @param mode 분석 모드
 * @returns AI 검출 결과
 */
export const detectAI = (text: string, mode: 'lite' | 'pro' = 'lite') => {
  return aiDetectionService.detectAIText(text, mode);
};

/**
 * 빠른 텍스트 분석 (단일 함수)
 * @param text 분석할 텍스트
 * @param mode 분석 모드
 * @returns 텍스트 분석 결과
 */
export const analyzeTextMetrics = (text: string, mode: 'lite' | 'pro' = 'lite') => {
  return textAnalysisService.analyzeTextMetrics(text, mode);
};

/**
 * 빠른 전체 분석 (단일 함수)
 * @param text 분석할 텍스트
 * @param mode 분석 모드
 * @param options 추가 옵션
 * @returns 통합 분석 결과
 */
export const analyzeComplete = (
  text: string,
  mode: 'lite' | 'pro' = 'lite',
  options?: Parameters<typeof truthlensAPI.analyzeComplete>[2]
) => {
  return truthlensAPI.analyzeComplete(text, mode, options);
};

/**
 * 빠른 서버 상태 확인 (단일 함수)
 * @returns 서버 상태
 */
export const checkServerHealth = () => {
  return serverStatusService.getServerStatus();
};

/**
 * 빠른 캐시 조회 (단일 함수)
 * @param textHash 텍스트 해시
 * @returns 캐시된 결과
 */
export const getCachedResult = (textHash: string) => {
  return resultCacheService.getCachedResult(textHash);
};

// ==============================================
// 기본 export (전체 API 클라이언트)
// ==============================================

import { aiDetectionService, textAnalysisService, resultCacheService, serverStatusService, truthlensAPI } from './services';

/**
 * 기본 API 객체 (모든 기능 포함)
 */
export default {
  // 개별 서비스들
  ai: aiDetectionService,
  text: textAnalysisService,
  cache: resultCacheService,
  server: serverStatusService,

  // 통합 서비스
  complete: truthlensAPI,

  // 편의 함수들
  detectAI,
  analyzeTextMetrics,
  analyzeComplete,
  checkServerHealth,
  getCachedResult,

  // 유틸리티들
  client: _apiClient,
  utils: {
    generateTextHash: resultCacheService.generateTextHash.bind(resultCacheService),
    estimateReadingTime: textAnalysisService.estimateReadingTime.bind(textAnalysisService),
    isServerHealthy: serverStatusService.isServerHealthy.bind(serverStatusService),
  }
};