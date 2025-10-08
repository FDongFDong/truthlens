/**
 * React Query hooks for TruthLens API
 * API 호출을 위한 커스텀 훅들
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, queryKeys, AnalysisRequest, AnalysisResponse } from './client';
import { toast } from 'react-hot-toast';

/**
 * 헬스 체크 훅
 */
export const useHealthCheck = () => {
  return useQuery({
    queryKey: queryKeys.health,
    queryFn: () => apiClient.healthCheck(),
    refetchInterval: 30000, // 30초마다 체크
    retry: 1,
    staleTime: 10000, // 10초
  });
};

/**
 * 성능 메트릭 조회 훅
 */
export const usePerformanceMetrics = () => {
  return useQuery({
    queryKey: queryKeys.performance,
    queryFn: () => apiClient.getPerformanceMetrics(),
    refetchInterval: 60000, // 1분마다 체크
    retry: 1,
    staleTime: 30000, // 30초
  });
};

/**
 * 텍스트 분석 뮤테이션 훅
 */
export const useAnalyzeText = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: AnalysisRequest) => apiClient.analyzeText(request),
    onSuccess: (data: AnalysisResponse, variables) => {
      // 캐싱 완전 비활성화 - queryClient에 저장하지 않음
      // queryClient.setQueryData(
      //   queryKeys.analysis(data.textHash, variables.mode),
      //   data
      // );

      // 성공 토스트 - 캐시 메시지 제거
      toast.success(`분석 완료 (${data.processingTimeMs}ms)`);
    },
    onError: (error: Error) => {
      // 에러 토스트
      const message = error?.message || '분석 중 오류가 발생했습니다';
      toast.error(message);

      // 개발 모드에서 상세 에러 로그
      if (process.env.NODE_ENV === 'development') {
        console.error('텍스트 분석 에러:', error);
      }
    },
  });
};

/**
 * 분석 결과 조회 훅 (textHash로 결과 가져오기)
 * 텍스트 해시를 통해 저장된 분석 결과를 가져옴
 */
export const useCachedAnalysis = (textHash: string, mode: 'lite' | 'pro') => {
  return useQuery<AnalysisResponse>({
    queryKey: queryKeys.analysis(textHash, mode),
    queryFn: async (): Promise<AnalysisResponse> => {
      // getCachedResult 메서드 사용 (mode 파라미터 포함)
      return await apiClient.getCachedResult(textHash, mode);
    },
    enabled: !!textHash, // textHash가 있을 때만 실행
    retry: 2,
    staleTime: 0, // 캐싱 완전 비활성화
    gcTime: 0, // 가비지 컬렉션 즉시 실행
  });
};

/**
 * 분석 히스토리 관리를 위한 커스텀 훅
 */
export const useAnalysisHistory = () => {
  const queryClient = useQueryClient();

  const getHistory = (): AnalysisResponse[] => {
    const cache = queryClient.getQueryCache();
    const analyses: AnalysisResponse[] = [];

    // 캐시에서 모든 분석 결과 수집
    cache.getAll().forEach((query) => {
      if (query.queryKey[0] === 'analysis' && query.state.data) {
        analyses.push(query.state.data as AnalysisResponse);
      }
    });

    // 최신순 정렬
    return analyses.sort((a, b) => {
      // processingTimeMs로 정렬 (최신 결과가 더 높은 시간을 가질 가능성)
      return b.processingTimeMs - a.processingTimeMs;
    });
  };

  const clearHistory = () => {
    // 모든 분석 관련 캐시 삭제
    queryClient.removeQueries({
      predicate: (query) => query.queryKey[0] === 'analysis'
    });
    toast.success('분석 히스토리가 삭제되었습니다');
  };

  const removeAnalysis = (textHash: string) => {
    // 특정 분석 결과 삭제
    queryClient.removeQueries({
      predicate: (query) =>
        query.queryKey[0] === 'analysis' && query.queryKey[1] === textHash
    });
  };

  return {
    getHistory,
    clearHistory,
    removeAnalysis,
  };
};

/**
 * 서버 상태 모니터링 훅
 */
export const useServerStatus = () => {
  const healthQuery = useHealthCheck();
  const performanceQuery = usePerformanceMetrics();

  const isOnline = healthQuery.isSuccess;
  const isLoading = healthQuery.isLoading || performanceQuery.isLoading;
  const hasError = healthQuery.isError || performanceQuery.isError;

  return {
    isOnline,
    isLoading,
    hasError,
    health: healthQuery.data,
    performance: performanceQuery.data,
    refetch: () => {
      healthQuery.refetch();
      performanceQuery.refetch();
    },
  };
};

// 에러 처리를 위한 유틸리티 타입
export interface APIError {
  message: string;
  status?: number;
  code?: string;
}

export const isAPIError = (error: any): error is APIError => {
  return error && typeof error.message === 'string';
};

// 로딩 상태 관리를 위한 커스텀 훅
export const useLoadingState = () => {
  const analyzeTextMutation = useAnalyzeText();

  return {
    isAnalyzing: analyzeTextMutation.isPending,
    isSuccess: analyzeTextMutation.isSuccess,
    isError: analyzeTextMutation.isError,
    error: analyzeTextMutation.error,
    reset: analyzeTextMutation.reset,
  };
};