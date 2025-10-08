/**
 * React Query 통합 - 쿼리 키와 커스텀 훅
 * 실제 백엔드 API와 React Query를 연결하는 레이어
 * Mock 사용 금지 - 실제 API만 사용
 */

import { useQuery, useMutation, useQueryClient, type UseQueryOptions, type UseMutationOptions } from '@tanstack/react-query';
import {
  truthlensAPI,
  aiDetectionService,
  textAnalysisService,
  resultCacheService,
  serverStatusService,
  type FullAnalysisResult,
  type AIDetectionResult,
  type TextAnalysisResult,
  type CachedResult,
  type ServerStatus,
  type SystemMetrics,
  type SimpleSystemMetrics,
} from './services';

// ==============================================
// 쿼리 키 팩토리 (타입 안전성 보장)
// ==============================================

export const queryKeys = {
  // AI 검출 관련
  aiDetection: {
    all: ['aiDetection'] as const,
    detect: (text: string, mode: string) =>
      [...queryKeys.aiDetection.all, 'detect', { text: text.substring(0, 50), mode }] as const,
    cached: (textHash: string) =>
      [...queryKeys.aiDetection.all, 'cached', textHash] as const,
  },

  // 텍스트 분석 관련
  textAnalysis: {
    all: ['textAnalysis'] as const,
    metrics: (text: string, mode: string) =>
      [...queryKeys.textAnalysis.all, 'metrics', { text: text.substring(0, 50), mode }] as const,
    korean: (text: string) =>
      [...queryKeys.textAnalysis.all, 'korean', { text: text.substring(0, 50) }] as const,
    quality: (text: string) =>
      [...queryKeys.textAnalysis.all, 'quality', { text: text.substring(0, 50) }] as const,
  },

  // 통합 분석 관련
  fullAnalysis: {
    all: ['fullAnalysis'] as const,
    complete: (text: string, mode: string, options?: any) =>
      [...queryKeys.fullAnalysis.all, 'complete', {
        text: text.substring(0, 50),
        mode,
        options: JSON.stringify(options || {})
      }] as const,
  },

  // 캐시 관련
  cache: {
    all: ['cache'] as const,
    result: (textHash: string) =>
      [...queryKeys.cache.all, 'result', textHash] as const,
    stats: () =>
      [...queryKeys.cache.all, 'stats'] as const,
    search: (options: any) =>
      [...queryKeys.cache.all, 'search', options] as const,
  },

  // 서버 상태 관련
  server: {
    all: ['server'] as const,
    status: () =>
      [...queryKeys.server.all, 'status'] as const,
    metrics: () =>
      [...queryKeys.server.all, 'metrics'] as const,
    overview: () =>
      [...queryKeys.server.all, 'overview'] as const,
    liveness: () =>
      [...queryKeys.server.all, 'liveness'] as const,
    readiness: () =>
      [...queryKeys.server.all, 'readiness'] as const,
  },
} as const;

// ==============================================
// AI 검출 관련 훅
// ==============================================

/**
 * AI 텍스트 검출 쿼리 훅
 */
export function useAIDetectionQuery(
  text: string,
  mode: 'lite' | 'pro' = 'lite',
  options?: Omit<UseQueryOptions<AIDetectionResult>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: queryKeys.aiDetection.detect(text, mode),
    queryFn: () => aiDetectionService.detectAIText(text, mode),
    enabled: !!text && text.trim().length > 0,
    staleTime: 5 * 60 * 1000, // 5분간 fresh
    gcTime: 30 * 60 * 1000, // 30분간 캐시 유지
    retry: 2,
    retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
    ...options,
  });
}

/**
 * AI 검출 뮤테이션 훅
 */
export function useAIDetectionMutation(
  options?: UseMutationOptions<AIDetectionResult, Error, { text: string; mode: 'lite' | 'pro' }>
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ text, mode }) => aiDetectionService.detectAIText(text, mode),
    onSuccess: (data, variables) => {
      // 쿼리 캐시 업데이트
      queryClient.setQueryData(
        queryKeys.aiDetection.detect(variables.text, variables.mode),
        data
      );
      // 캐시 쿼리도 무효화
      queryClient.invalidateQueries({
        queryKey: queryKeys.cache.all
      });
    },
    ...options,
  });
}

// ==============================================
// 텍스트 분석 관련 훅
// ==============================================

/**
 * 텍스트 메트릭 분석 쿼리 훅
 */
export function useTextAnalysisQuery(
  text: string,
  mode: 'lite' | 'pro' = 'lite',
  options?: Omit<UseQueryOptions<TextAnalysisResult>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: queryKeys.textAnalysis.metrics(text, mode),
    queryFn: () => textAnalysisService.analyzeTextMetrics(text, mode),
    enabled: !!text && text.trim().length > 0,
    staleTime: 5 * 60 * 1000, // 5분간 fresh
    gcTime: 30 * 60 * 1000, // 30분간 캐시 유지
    retry: 2,
    retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
    ...options,
  });
}

/**
 * 한국어 특화 분석 쿼리 훅
 */
export function useKoreanAnalysisQuery(
  text: string,
  options?: Omit<UseQueryOptions<import('./services').KoreanSpecificMetrics>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: queryKeys.textAnalysis.korean(text),
    queryFn: () => textAnalysisService.analyzeKoreanSpecifics(text),
    enabled: !!text && text.trim().length > 0,
    staleTime: 10 * 60 * 1000, // 10분간 fresh
    gcTime: 60 * 60 * 1000, // 1시간간 캐시 유지
    retry: 2,
    ...options,
  });
}

/**
 * 품질 점수 계산 쿼리 훅
 */
export function useQualityScoreQuery(
  text: string,
  options?: Omit<UseQueryOptions<any>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: queryKeys.textAnalysis.quality(text),
    queryFn: () => textAnalysisService.calculateQualityScore(text),
    enabled: !!text && text.trim().length > 0,
    staleTime: 10 * 60 * 1000, // 10분간 fresh
    gcTime: 60 * 60 * 1000, // 1시간간 캐시 유지
    retry: 2,
    ...options,
  });
}

// ==============================================
// 통합 분석 관련 훅
// ==============================================

/**
 * 전체 분석 쿼리 훅 (AI 검출 + 텍스트 분석)
 */
export function useFullAnalysisQuery(
  text: string,
  mode: 'lite' | 'pro' = 'lite',
  analysisOptions?: Parameters<typeof truthlensAPI.analyzeComplete>[2],
  queryOptions?: Omit<UseQueryOptions<FullAnalysisResult>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: queryKeys.fullAnalysis.complete(text, mode, analysisOptions),
    queryFn: () => truthlensAPI.analyzeComplete(text, mode, analysisOptions),
    enabled: !!text && text.trim().length > 0,
    staleTime: 5 * 60 * 1000, // 5분간 fresh
    gcTime: 30 * 60 * 1000, // 30분간 캐시 유지
    retry: 2,
    retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
    ...queryOptions,
  });
}

/**
 * 전체 분석 뮤테이션 훅
 */
export function useFullAnalysisMutation(
  options?: UseMutationOptions<
    FullAnalysisResult,
    Error,
    {
      text: string;
      mode: 'lite' | 'pro';
      analysisOptions?: Parameters<typeof truthlensAPI.analyzeComplete>[2];
    }
  >
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ text, mode, analysisOptions }) =>
      truthlensAPI.analyzeComplete(text, mode, analysisOptions),
    onSuccess: (data, variables) => {
      // 관련 쿼리들 캐시 업데이트
      queryClient.setQueryData(
        queryKeys.fullAnalysis.complete(variables.text, variables.mode, variables.analysisOptions),
        data
      );

      // 개별 분석 결과도 캐시 업데이트
      if (data.aiDetection) {
        queryClient.setQueryData(
          queryKeys.aiDetection.detect(variables.text, variables.mode),
          data.aiDetection
        );
      }

      if (data.textAnalysis) {
        queryClient.setQueryData(
          queryKeys.textAnalysis.metrics(variables.text, variables.mode),
          data.textAnalysis
        );
      }

      // 캐시 관련 쿼리 무효화
      queryClient.invalidateQueries({
        queryKey: queryKeys.cache.all
      });
    },
    ...options,
  });
}

// ==============================================
// 캐시 관련 훅
// ==============================================

/**
 * 캐시된 결과 조회 쿼리 훅
 */
export function useCachedResultQuery(
  textHash: string,
  options?: Omit<UseQueryOptions<CachedResult | null>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: queryKeys.cache.result(textHash),
    queryFn: () => resultCacheService.getCachedResult(textHash),
    enabled: !!textHash,
    staleTime: 2 * 60 * 1000, // 2분간 fresh
    gcTime: 10 * 60 * 1000, // 10분간 캐시 유지
    retry: 1, // 캐시 조회는 1번만 재시도
    ...options,
  });
}

/**
 * 캐시 통계 쿼리 훅
 */
export function useCacheStatsQuery(
  options?: Omit<UseQueryOptions<import('./services').CacheStats>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: queryKeys.cache.stats(),
    queryFn: () => resultCacheService.getCacheStats(),
    staleTime: 30 * 1000, // 30초간 fresh
    gcTime: 5 * 60 * 1000, // 5분간 캐시 유지
    refetchInterval: 60 * 1000, // 1분마다 자동 갱신
    ...options,
  });
}

// ==============================================
// 서버 상태 관련 훅
// ==============================================

/**
 * 서버 상태 쿼리 훅
 */
export function useServerStatusQuery(
  options?: Omit<UseQueryOptions<ServerStatus>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: queryKeys.server.status(),
    queryFn: () => serverStatusService.getServerStatus(),
    staleTime: 30 * 1000, // 30초간 fresh
    gcTime: 2 * 60 * 1000, // 2분간 캐시 유지
    refetchInterval: 60 * 1000, // 1분마다 자동 갱신
    retry: 3,
    retryDelay: 1000,
    ...options,
  });
}

/**
 * 시스템 메트릭 쿼리 훅
 */
export function useSystemMetricsQuery(
  options?: Omit<UseQueryOptions<SimpleSystemMetrics>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: queryKeys.server.metrics(),
    queryFn: () => serverStatusService.getSystemMetrics(),
    staleTime: 60 * 1000, // 1분간 fresh
    gcTime: 5 * 60 * 1000, // 5분간 캐시 유지
    refetchInterval: 2 * 60 * 1000, // 2분마다 자동 갱신
    retry: 2,
    ...options,
  });
}

/**
 * 시스템 전체 개요 쿼리 훅
 */
export function useSystemOverviewQuery(
  options?: Omit<UseQueryOptions<Awaited<ReturnType<typeof truthlensAPI.getSystemOverview>>>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: queryKeys.server.overview(),
    queryFn: () => truthlensAPI.getSystemOverview(),
    staleTime: 60 * 1000, // 1분간 fresh
    gcTime: 5 * 60 * 1000, // 5분간 캐시 유지
    refetchInterval: 3 * 60 * 1000, // 3분마다 자동 갱신
    retry: 2,
    ...options,
  });
}

/**
 * 빠른 상태 체크 쿼리 훅
 */
export function useQuickHealthCheckQuery(
  options?: Omit<UseQueryOptions<Awaited<ReturnType<typeof truthlensAPI.quickHealthCheck>>>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: ['quickHealthCheck'],
    queryFn: () => truthlensAPI.quickHealthCheck(),
    staleTime: 10 * 1000, // 10초간 fresh
    gcTime: 1 * 60 * 1000, // 1분간 캐시 유지
    refetchInterval: 30 * 1000, // 30초마다 자동 갱신
    retry: 1,
    retryDelay: 500,
    ...options,
  });
}

// ==============================================
// 유틸리티 훅
// ==============================================

/**
 * 쿼리 캐시 무효화 유틸리티 훅
 */
export function useInvalidateQueries() {
  const queryClient = useQueryClient();

  return {
    invalidateAll: () => queryClient.invalidateQueries(),
    invalidateAIDetection: () => queryClient.invalidateQueries({
      queryKey: queryKeys.aiDetection.all
    }),
    invalidateTextAnalysis: () => queryClient.invalidateQueries({
      queryKey: queryKeys.textAnalysis.all
    }),
    invalidateFullAnalysis: () => queryClient.invalidateQueries({
      queryKey: queryKeys.fullAnalysis.all
    }),
    invalidateCache: () => queryClient.invalidateQueries({
      queryKey: queryKeys.cache.all
    }),
    invalidateServer: () => queryClient.invalidateQueries({
      queryKey: queryKeys.server.all
    }),
  };
}

/**
 * 프리페치 유틸리티 훅
 */
export function usePrefetchQueries() {
  const queryClient = useQueryClient();

  return {
    prefetchServerStatus: () => queryClient.prefetchQuery({
      queryKey: queryKeys.server.status(),
      queryFn: () => serverStatusService.getServerStatus(),
      staleTime: 30 * 1000,
    }),
    prefetchCacheStats: () => queryClient.prefetchQuery({
      queryKey: queryKeys.cache.stats(),
      queryFn: () => resultCacheService.getCacheStats(),
      staleTime: 30 * 1000,
    }),
    prefetchQuickHealthCheck: () => queryClient.prefetchQuery({
      queryKey: ['quickHealthCheck'],
      queryFn: () => truthlensAPI.quickHealthCheck(),
      staleTime: 10 * 1000,
    }),
  };
}

// ==============================================
// 커스텀 컴포운드 훅
// ==============================================

/**
 * 텍스트 분석을 위한 올인원 훅
 * AI 검출과 텍스트 분석을 동시에 실행
 */
export function useTextAnalysisComplete(
  text: string,
  mode: 'lite' | 'pro' = 'lite',
  options?: {
    enableAI?: boolean;
    enableMetrics?: boolean;
    enableKorean?: boolean;
    enableQuality?: boolean;
  }
) {
  const opts = {
    enableAI: true,
    enableMetrics: true,
    enableKorean: mode === 'pro',
    enableQuality: mode === 'pro',
    ...options,
  };

  const aiQuery = useAIDetectionQuery(text, mode, {
    enabled: opts.enableAI && !!text && text.trim().length > 0,
  });

  const metricsQuery = useTextAnalysisQuery(text, mode, {
    enabled: opts.enableMetrics && !!text && text.trim().length > 0,
  });

  const koreanQuery = useKoreanAnalysisQuery(text, {
    enabled: opts.enableKorean && !!text && text.trim().length > 0,
  });

  const qualityQuery = useQualityScoreQuery(text, {
    enabled: opts.enableQuality && !!text && text.trim().length > 0,
  });

  const isLoading = aiQuery.isLoading || metricsQuery.isLoading ||
                   koreanQuery.isLoading || qualityQuery.isLoading;

  const isError = aiQuery.isError || metricsQuery.isError ||
                 koreanQuery.isError || qualityQuery.isError;

  const error = aiQuery.error || metricsQuery.error ||
               koreanQuery.error || qualityQuery.error;

  return {
    isLoading,
    isError,
    error,
    data: {
      aiDetection: aiQuery.data,
      textMetrics: metricsQuery.data,
      koreanMetrics: koreanQuery.data,
      qualityScore: qualityQuery.data,
    },
    queries: {
      ai: aiQuery,
      metrics: metricsQuery,
      korean: koreanQuery,
      quality: qualityQuery,
    },
  };
}

export default queryKeys;