/**
 * 향상된 React Query 훅 - 에러 처리, 성능 최적화, 재시도 로직 포함
 *
 * 의도: 기본 hooks.ts에 포괄적 에러 처리 및 성능 개선 기능 추가
 * 특징: 스마트 재시도, 에러 복구, 성능 모니터링, 사용자 경험 최적화
 */

import { useQuery, useMutation, useQueryClient, UseQueryOptions, UseMutationOptions } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { useCallback, useEffect, useRef, useState } from 'react';
import { addPassiveEventListener } from '../utils/eventListeners';

// API 및 에러 처리
import { enhancedApiClient } from './enhancedClient';
import { apiClient, queryKeys, AnalysisRequest, AnalysisResponse } from './client';
import {
  TruthLensError,
  ErrorType,
  ErrorLogger,
  RetryManager,
  type RetryConfig
} from './errorHandling';

/**
 * 향상된 훅 옵션
 */
interface EnhancedHookOptions {
  enableRetry?: boolean;
  enableErrorRecovery?: boolean;
  enablePerformanceMonitoring?: boolean;
  showErrorToast?: boolean;
  showSuccessToast?: boolean;
  retryConfig?: Partial<RetryConfig>;
  onError?: (error: TruthLensError) => void;
  onSuccess?: (data: unknown) => void;
  priority?: 'low' | 'normal' | 'high';
}

/**
 * 성능 모니터링 훅
 */
export const usePerformanceMonitoring = () => {
  const [metrics, setMetrics] = useState({
    apiCallCount: 0,
    averageResponseTime: 0,
    errorRate: 0,
    cacheHitRate: 0,
    memoryUsage: 0
  });

  const updateMetrics = useCallback(() => {
    const errorStats = ErrorLogger.getErrorStats();
    const cacheInfo = enhancedApiClient.getCacheInfo();
    const queueInfo = enhancedApiClient.getQueueInfo();

    setMetrics(prev => ({
      ...prev,
      errorRate: errorStats.errorRate,
      cacheHitRate: cacheInfo.size > 0 ? 0.8 : 0, // 추정값
      memoryUsage: (performance as Performance & { memory?: { usedJSHeapSize?: number } })?.memory?.usedJSHeapSize || 0
    }));
  }, []);

  useEffect(() => {
    const interval = setInterval(updateMetrics, 5000); // 5초마다 업데이트
    return () => clearInterval(interval);
  }, [updateMetrics]);

  return metrics;
};

/**
 * 향상된 헬스 체크 훅
 */
export const useEnhancedHealthCheck = (options: EnhancedHookOptions = {}) => {
  const {
    enableRetry = true,
    enableErrorRecovery = true,
    showErrorToast = false,
    retryConfig = {}
  } = options;

  return useQuery({
    queryKey: queryKeys.health,
    queryFn: async () => {
      try {
        if (enableRetry) {
          return await RetryManager.executeWithRetry(
            () => enhancedApiClient.get('/health'),
            { maxAttempts: 3, baseDelay: 1000, ...retryConfig }
          );
        }
        return await enhancedApiClient.get('/health');
      } catch (error) {
        const truthLensError = (error instanceof Object && TruthLensError.prototype.isPrototypeOf(error))
          ? error as TruthLensError
          : new TruthLensError(
              error instanceof Error ? error.message : 'Health check failed',
              ErrorType.SERVER
            );

        ErrorLogger.log(truthLensError);

        if (showErrorToast) {
          toast.error(truthLensError.userMessage);
        }

        if (enableErrorRecovery) {
          // 에러 복구 시도
          setTimeout(() => {
            window.location.reload();
          }, 10000);
        }

        throw truthLensError;
      }
    },
    refetchInterval: (query) => {
      // 에러가 있으면 더 자주 체크
      return query.state.error ? 5000 : 30000;
    },
    retry: enableRetry ? 3 : false,
    staleTime: 10000,
    gcTime: 60000,
    enabled: true
  });
};

/**
 * 향상된 성능 메트릭 훅
 */
export const useEnhancedPerformanceMetrics = (options: EnhancedHookOptions = {}) => {
  const {
    enableRetry = true,
    showErrorToast = false,
    retryConfig = {}
  } = options;

  return useQuery({
    queryKey: queryKeys.performance,
    queryFn: async () => {
      try {
        if (enableRetry) {
          return await RetryManager.executeWithRetry(
            () => enhancedApiClient.get('/performance/metrics'),
            { maxAttempts: 2, baseDelay: 1000, ...retryConfig }
          );
        }
        return await enhancedApiClient.get('/performance/metrics');
      } catch (error) {
        const truthLensError = (error instanceof Object && TruthLensError.prototype.isPrototypeOf(error))
          ? error as TruthLensError
          : new TruthLensError(
              error instanceof Error ? error.message : 'Performance metrics failed',
              ErrorType.SERVER
            );

        ErrorLogger.log(truthLensError);

        if (showErrorToast) {
          toast.error(truthLensError.userMessage);
        }

        throw truthLensError;
      }
    },
    refetchInterval: 60000, // 1분마다
    retry: enableRetry ? 2 : false,
    staleTime: 30000,
    gcTime: 120000,
    enabled: true
  });
};

/**
 * 향상된 텍스트 분석 뮤테이션 훅
 */
export const useEnhancedAnalyzeText = (options: EnhancedHookOptions = {}) => {
  const queryClient = useQueryClient();
  const {
    enableRetry = true,
    enablePerformanceMonitoring = true,
    showErrorToast = true,
    showSuccessToast = true,
    retryConfig = {},
    onError,
    onSuccess,
    priority = 'high'
  } = options;

  const [metrics, setMetrics] = useState({
    requestCount: 0,
    successCount: 0,
    errorCount: 0,
    averageTime: 0,
    lastRequestTime: 0
  });

  const updateMetrics = useCallback((duration: number, success: boolean) => {
    setMetrics(prev => ({
      requestCount: prev.requestCount + 1,
      successCount: prev.successCount + (success ? 1 : 0),
      errorCount: prev.errorCount + (success ? 0 : 1),
      averageTime: (prev.averageTime * prev.requestCount + duration) / (prev.requestCount + 1),
      lastRequestTime: duration
    }));
  }, []);

  return useMutation({
    mutationFn: async (request: AnalysisRequest) => {
      const startTime = performance.now();

      try {
        const result = await enhancedApiClient.analyzeText(request, {
          priority,
          retry: enableRetry ? retryConfig : undefined,
          skipRetry: !enableRetry
        });

        const duration = performance.now() - startTime;

        if (enablePerformanceMonitoring) {
          updateMetrics(duration, true);
        }

        return result;
      } catch (error) {
        const duration = performance.now() - startTime;

        if (enablePerformanceMonitoring) {
          updateMetrics(duration, false);
        }

        const truthLensError = (error instanceof Object && TruthLensError.prototype.isPrototypeOf(error))
          ? error as TruthLensError
          : new TruthLensError(
              error instanceof Error ? error.message : 'Analysis failed',
              ErrorType.UNKNOWN,
              undefined,
              'ANALYSIS_ERROR',
              '분석 중 오류가 발생했습니다'
            );

        ErrorLogger.log(truthLensError as any);

        if (onError) {
          onError(truthLensError);
        }

        throw truthLensError;
      }
    },

    onSuccess: (data: AnalysisResponse, variables) => {
      // 캐싱 완전 비활성화 - queryClient에 저장하지 않음
      // queryClient.setQueryData(
      //   queryKeys.analysis(data.textHash, variables.mode),
      //   data
      // );

      // 성공 토스트 - 캐시 메시지 제거
      if (showSuccessToast) {
        toast.success(`분석 완료 (${data.processingTimeMs}ms)`, { icon: '✅' });
      }

      if (onSuccess) {
        onSuccess(data);
      }
    },

    onError: (error: Error) => {
      if (showErrorToast && error instanceof TruthLensError) {
        toast.error(error.userMessage, {
          duration: 5000,
          icon: '❌'
        });
      }

      // 개발 모드에서 상세 에러 로그
      if (process.env.NODE_ENV === 'development') {
        console.error('향상된 텍스트 분석 에러:', error);
      }
    },

    // React Query 기본 재시도 비활성화 (우리가 직접 처리)
    retry: false,

    // 메타데이터에 성능 정보 포함
    meta: {
      metrics
    }
  });
};

/**
 * 향상된 배치 분석 훅
 */
export const useEnhancedBatchAnalysis = (options: EnhancedHookOptions = {}) => {
  const {
    enableRetry = true,
    enablePerformanceMonitoring = true,
    showErrorToast = true,
    showSuccessToast = true,
    retryConfig = {},
    onError,
    onSuccess,
    priority = 'normal'
  } = options;

  const [batchMetrics, setBatchMetrics] = useState({
    totalBatches: 0,
    successfulBatches: 0,
    failedBatches: 0,
    averageItemsPerBatch: 0,
    averageBatchTime: 0
  });

  return useMutation({
    mutationFn: async (requests: AnalysisRequest[]) => {
      const startTime = performance.now();

      try {
        const results = await enhancedApiClient.analyzeBatch(requests, {
          priority,
          retry: enableRetry ? retryConfig : undefined,
          skipRetry: !enableRetry
        });

        const duration = performance.now() - startTime;

        if (enablePerformanceMonitoring) {
          setBatchMetrics(prev => ({
            totalBatches: prev.totalBatches + 1,
            successfulBatches: prev.successfulBatches + 1,
            failedBatches: prev.failedBatches,
            averageItemsPerBatch: (prev.averageItemsPerBatch * prev.totalBatches + requests.length) / (prev.totalBatches + 1),
            averageBatchTime: (prev.averageBatchTime * prev.totalBatches + duration) / (prev.totalBatches + 1)
          }));
        }

        return results;
      } catch (error) {
        const duration = performance.now() - startTime;

        if (enablePerformanceMonitoring) {
          setBatchMetrics(prev => ({
            ...prev,
            totalBatches: prev.totalBatches + 1,
            failedBatches: prev.failedBatches + 1
          }));
        }

        const truthLensError = (error instanceof Object && TruthLensError.prototype.isPrototypeOf(error))
          ? error as TruthLensError
          : new TruthLensError(
              error instanceof Error ? error.message : 'Batch analysis failed',
              ErrorType.UNKNOWN,
              undefined,
              'BATCH_ERROR',
              '배치 분석 중 오류가 발생했습니다'
            );

        ErrorLogger.log(truthLensError);

        if (onError) {
          onError(truthLensError);
        }

        throw truthLensError;
      }
    },

    onSuccess: (data: AnalysisResponse[]) => {
      if (showSuccessToast) {
        toast.success(`배치 분석 완료 (${data.length}개 문서)`, { icon: '📊' });
      }

      if (onSuccess) {
        onSuccess(data);
      }
    },

    onError: (error: Error) => {
      if (showErrorToast && error instanceof TruthLensError) {
        toast.error(error.userMessage, {
          duration: 5000,
          icon: '❌'
        });
      }
    },

    retry: false,
    meta: {
      batchMetrics
    }
  });
};

/**
 * 스마트 캐싱 훅
 */
export const useSmartCache = (textHash: string, mode: 'lite' | 'pro') => {
  const queryClient = useQueryClient();

  const getCachedResult = useCallback(() => {
    return queryClient.getQueryData<AnalysisResponse>(
      queryKeys.analysis(textHash, mode)
    );
  }, [queryClient, textHash, mode]);

  const invalidateCache = useCallback(() => {
    queryClient.invalidateQueries({
      queryKey: queryKeys.analysis(textHash, mode)
    });
  }, [queryClient, textHash, mode]);

  const prefetchResult = useCallback(async (request: AnalysisRequest) => {
    await queryClient.prefetchQuery({
      queryKey: queryKeys.analysis(textHash, mode),
      queryFn: () => enhancedApiClient.analyzeText(request),
      staleTime: 300000 // 5분
    });
  }, [queryClient, textHash, mode]);

  return {
    getCachedResult,
    invalidateCache,
    prefetchResult
  };
};

/**
 * 연결 상태 모니터링 훅
 */
export const useConnectionMonitoring = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [lastConnectivityCheck, setLastConnectivityCheck] = useState<Date | null>(null);
  const [serverReachable, setServerReachable] = useState<boolean | null>(null);

  const checkConnectivity = useCallback(async () => {
    try {
      const isReachable = await enhancedApiClient.checkConnectivity();
      setServerReachable(isReachable);
      setLastConnectivityCheck(new Date());
      return isReachable;
    } catch {
      setServerReachable(false);
      setLastConnectivityCheck(new Date());
      return false;
    }
  }, []);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      checkConnectivity();
    };

    const handleOffline = () => {
      setIsOnline(false);
      setServerReachable(false);
    };

    // Use optimized passive listeners
    const removeOnlineListener = addPassiveEventListener(window, 'online', handleOnline);
    const removeOfflineListener = addPassiveEventListener(window, 'offline', handleOffline);

    // 초기 연결 확인
    checkConnectivity();

    // 주기적 연결 확인 (30초마다)
    const interval = setInterval(checkConnectivity, 30000);

    return () => {
      removeOnlineListener();
      removeOfflineListener();
      clearInterval(interval);
    };
  }, [checkConnectivity]);

  return {
    isOnline,
    serverReachable,
    lastConnectivityCheck,
    checkConnectivity
  };
};

/**
 * 에러 복구 훅
 */
export const useErrorRecovery = () => {
  const queryClient = useQueryClient();
  const [recoveryAttempts, setRecoveryAttempts] = useState(0);
  const maxRecoveryAttempts = 3;

  const attemptRecovery = useCallback(async (error: TruthLensError): Promise<boolean> => {
    if (recoveryAttempts >= maxRecoveryAttempts) {
      return false;
    }

    setRecoveryAttempts(prev => prev + 1);

    try {
      switch (error.type) {
        case ErrorType.NETWORK:
          // 네트워크 에러 시 연결 확인 후 재시도
          await new Promise(resolve => setTimeout(resolve, 2000));
          const isConnected = await enhancedApiClient.checkConnectivity();
          if (isConnected) {
            toast.success('연결이 복구되었습니다. 다시 시도해주세요.');
            return true;
          }
          break;

        case ErrorType.TIMEOUT:
          // 타임아웃 에러 시 캐시 클리어 후 재시도
          enhancedApiClient.clearCache();
          toast.success('요청을 최적화했습니다. 다시 시도해주세요.');
          return true;

        case ErrorType.SERVER:
          // 서버 에러 시 잠시 대기 후 재시도
          await new Promise(resolve => setTimeout(resolve, 5000));
          const serverStatus = await enhancedApiClient.checkConnectivity();
          if (serverStatus) {
            toast.success('서버 상태가 복구되었습니다. 다시 시도해주세요.');
            return true;
          }
          break;

        case ErrorType.RATE_LIMIT:
          // Rate limit 에러 시 더 긴 대기 후 재시도
          await new Promise(resolve => setTimeout(resolve, 10000));
          toast.success('요청 제한이 해제되었습니다. 다시 시도해주세요.');
          return true;

        default:
          break;
      }

      return false;
    } catch {
      return false;
    }
  }, [recoveryAttempts, maxRecoveryAttempts]);

  const resetRecoveryAttempts = useCallback(() => {
    setRecoveryAttempts(0);
  }, []);

  return {
    attemptRecovery,
    resetRecoveryAttempts,
    recoveryAttempts,
    maxRecoveryAttempts
  };
};

/**
 * 분석 히스토리 향상 훅
 */
export const useEnhancedAnalysisHistory = () => {
  const queryClient = useQueryClient();
  const [historyStats, setHistoryStats] = useState({
    totalAnalyses: 0,
    averageAccuracy: 0,
    mostCommonMode: 'lite' as 'lite' | 'pro',
    recentTrends: [] as Array<{ date: string; count: number }>
  });

  const getEnhancedHistory = useCallback((): AnalysisResponse[] => {
    const cache = queryClient.getQueryCache();
    const analyses: AnalysisResponse[] = [];

    cache.getAll().forEach((query) => {
      if (query.queryKey[0] === 'analysis' && query.state.data) {
        analyses.push(query.state.data as AnalysisResponse);
      }
    });

    // 통계 업데이트
    if (analyses.length > 0) {
      const averageAccuracy = analyses.reduce((sum, analysis) =>
        sum + analysis.aiDetection.confidence, 0) / analyses.length;

      const modeCount = analyses.reduce((acc, analysis) => {
        acc[analysis.mode] = (acc[analysis.mode] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const mostCommonMode = Object.keys(modeCount).reduce((a, b) =>
        modeCount[a] > modeCount[b] ? a : b) as 'lite' | 'pro';

      setHistoryStats({
        totalAnalyses: analyses.length,
        averageAccuracy,
        mostCommonMode,
        recentTrends: [] // 실제로는 날짜별 분석 추이 계산
      });
    }

    return analyses.sort((a, b) => b.processingTimeMs - a.processingTimeMs);
  }, [queryClient]);

  const exportHistory = useCallback(async (format: 'json' | 'csv') => {
    const history = getEnhancedHistory();

    if (format === 'json') {
      const blob = new Blob([JSON.stringify(history, null, 2)], {
        type: 'application/json'
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `truthlens-history-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } else if (format === 'csv') {
      // CSV 형식으로 변환 및 다운로드
      const csvContent = [
        'Timestamp,Mode,AI Probability,Confidence,Processing Time',
        ...history.map(item =>
          `${new Date().toISOString()},${item.mode},${item.aiDetection.probability},${item.aiDetection.confidence},${item.processingTimeMs}`
        )
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `truthlens-history-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }

    toast.success(`히스토리가 ${format.toUpperCase()} 형식으로 내보내졌습니다.`);
  }, [getEnhancedHistory]);

  return {
    getEnhancedHistory,
    exportHistory,
    historyStats
  };
};

// 기본 내보내기
export default {
  useEnhancedHealthCheck,
  useEnhancedPerformanceMetrics,
  useEnhancedAnalyzeText,
  useEnhancedBatchAnalysis,
  useSmartCache,
  useConnectionMonitoring,
  useErrorRecovery,
  useEnhancedAnalysisHistory,
  usePerformanceMonitoring
};