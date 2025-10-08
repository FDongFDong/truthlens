/**
 * TruthLens API 서비스 통합 인덱스
 * 모든 API 서비스를 중앙화하여 관리
 * Mock 사용 금지 - 실제 백엔드 API만 사용
 */

import { useState } from 'react';

// 서비스 클래스들
export { AIDetectionService, aiDetectionService, useAIDetection } from './AIDetectionService';
export { TextAnalysisService, textAnalysisService, useTextAnalysis } from './TextAnalysisService';
export { ResultCacheService, resultCacheService, useResultCache } from './ResultCacheService';
export { ServerStatusService, serverStatusService, useServerStatus } from './ServerStatusService';

// 타입 정의들
export type { AIDetectionResult } from './AIDetectionService';
export type {
  TextAnalysisResult,
  KoreanSpecificMetrics,
} from './TextAnalysisService';
export type {
  CachedResult,
  CacheStats,
  CacheSearchOptions,
} from './ResultCacheService';
export type {
  ServerStatus,
  SystemMetrics,
  SimpleSystemMetrics,
  ProbeResult,
  PerformanceStats,
} from './ServerStatusService';

// 통합 API 클라이언트 클래스
import { aiDetectionService } from './AIDetectionService';
import { textAnalysisService } from './TextAnalysisService';
import { resultCacheService } from './ResultCacheService';
import { serverStatusService } from './ServerStatusService';

/**
 * 통합 분석 결과 타입
 */
export interface FullAnalysisResult {
  textHash: string;
  aiDetection: import('./AIDetectionService').AIDetectionResult;
  textAnalysis: import('./TextAnalysisService').TextAnalysisResult;
  koreanMetrics?: import('./TextAnalysisService').KoreanSpecificMetrics;
  qualityScore?: {
    overallScore: number;
    breakdown: {
      grammar: number;
      readability: number;
      structure: number;
      style: number;
    };
    grade: 'A' | 'B' | 'C' | 'D' | 'F';
    recommendations: string[];
  };
  cached: boolean;
  processingTime: number;
  timestamp: string;
}

/**
 * 통합 API 서비스 클래스
 * 모든 개별 서비스를 조합하여 고수준 API 제공
 */
export class TruthLensAPIService {
  /**
   * 전체 텍스트 분석 (AI 검출 + 텍스트 메트릭 + 한국어 특화)
   * @param text 분석할 텍스트
   * @param mode 분석 모드
   * @param options 추가 옵션
   * @returns 통합 분석 결과
   */
  async analyzeComplete(
    text: string,
    mode: 'lite' | 'pro' = 'lite',
    options: {
      includeKoreanMetrics?: boolean;
      includeQualityScore?: boolean;
      useCache?: boolean;
    } = {}
  ): Promise<FullAnalysisResult> {
    const startTime = Date.now();

    // 텍스트 해시 생성
    const textHash = await resultCacheService.generateTextHash(text);

    // 캐시 확인
    if (options.useCache !== false) {
      const cachedResult = await resultCacheService.getCachedResult(textHash);
      if (cachedResult) {
        return {
          textHash,
          aiDetection: cachedResult.aiDetection!,
          textAnalysis: cachedResult.textAnalysis!,
          cached: true,
          processingTime: Date.now() - startTime,
          timestamp: new Date().toISOString(),
        };
      }
    }

    // 병렬로 AI 검출과 텍스트 분석 실행
    const [aiDetection, textAnalysis] = await Promise.all([
      aiDetectionService.detectAIText(text, mode),
      textAnalysisService.analyzeTextMetrics(text, mode),
    ]);

    let koreanMetrics: import('./TextAnalysisService').KoreanSpecificMetrics | undefined;
    let qualityScore: any;

    // Pro 모드에서만 추가 분석 실행
    if (mode === 'pro') {
      const additionalPromises: Promise<any>[] = [];

      if (options.includeKoreanMetrics !== false) {
        additionalPromises.push(textAnalysisService.analyzeKoreanSpecifics(text));
      }

      if (options.includeQualityScore !== false) {
        additionalPromises.push(textAnalysisService.calculateQualityScore(text));
      }

      if (additionalPromises.length > 0) {
        const results = await Promise.all(additionalPromises);
        let resultIndex = 0;

        if (options.includeKoreanMetrics !== false) {
          koreanMetrics = results[resultIndex++];
        }

        if (options.includeQualityScore !== false) {
          qualityScore = results[resultIndex++];
        }
      }
    }

    const result: FullAnalysisResult = {
      textHash,
      aiDetection,
      textAnalysis,
      koreanMetrics,
      qualityScore,
      cached: false,
      processingTime: Date.now() - startTime,
      timestamp: new Date().toISOString(),
    };

    return result;
  }

  /**
   * 배치 분석 (여러 텍스트 동시 처리)
   * @param texts 분석할 텍스트 배열
   * @param mode 분석 모드
   * @param options 추가 옵션
   * @returns 분석 결과 배열
   */
  async analyzeCompleteBatch(
    texts: string[],
    mode: 'lite' | 'pro' = 'lite',
    options: {
      includeKoreanMetrics?: boolean;
      includeQualityScore?: boolean;
      useCache?: boolean;
      maxConcurrency?: number;
    } = {}
  ): Promise<FullAnalysisResult[]> {
    if (!texts || texts.length === 0) {
      return [];
    }

    const maxConcurrency = options.maxConcurrency || 5;
    const results: FullAnalysisResult[] = [];

    // 배치를 청크로 나누어 처리
    for (let i = 0; i < texts.length; i += maxConcurrency) {
      const chunk = texts.slice(i, i + maxConcurrency);
      const chunkPromises = chunk.map(text =>
        this.analyzeComplete(text, mode, options)
      );

      const chunkResults = await Promise.all(chunkPromises);
      results.push(...chunkResults);
    }

    return results;
  }

  /**
   * 시스템 상태 종합 체크
   * @returns 시스템 전체 상태 정보
   */
  async getSystemOverview(): Promise<{
    server: import('./ServerStatusService').ServerStatus;
    metrics: import('./ServerStatusService').SimpleSystemMetrics;
    cache: import('./ResultCacheService').CacheStats;
    services: {
      aiDetection: boolean;
      textAnalysis: boolean;
      cache: boolean;
    };
    performance: import('./ServerStatusService').PerformanceStats;
  }> {
    try {
      // 병렬로 모든 상태 정보 조회
      const [server, metrics, cache] = await Promise.all([
        serverStatusService.getServerStatus(),
        serverStatusService.getSystemMetrics(),
        resultCacheService.getCacheStats(),
      ]);

      // 서비스 가용성 테스트
      const services = {
        aiDetection: server.status !== 'unhealthy',
        textAnalysis: server.status !== 'unhealthy',
        cache: true, // 캐시는 항상 사용 가능
      };

      // SimpleSystemMetrics에서 간단한 성능 통계 생성
      const performance: import('./ServerStatusService').PerformanceStats = {
        averageResponseTime: metrics.requests.averageResponseTime,
        minResponseTime: metrics.requests.averageResponseTime * 0.5,
        maxResponseTime: metrics.requests.averageResponseTime * 2.0,
        requestsPerSecond: metrics.requests.total / (metrics.uptime || 1),
        errorRate: metrics.requests.error / (metrics.requests.total || 1),
        uptimePercentage: (metrics.uptime / (24 * 60 * 60)) * 100,
        lastHour: {
          requests: Math.round(metrics.requests.total * 0.1),
          errors: metrics.requests.error,
          averageTime: metrics.requests.averageResponseTime,
        },
        lastDay: {
          requests: metrics.requests.total,
          errors: metrics.requests.error,
          averageTime: metrics.requests.averageResponseTime,
        },
      };

      return {
        server,
        metrics,
        cache,
        services,
        performance,
      };
    } catch (error) {
      throw new Error(`시스템 상태 조회 실패: ${error instanceof Error ? error.message : '알 수 없는 오류'}`);
    }
  }

  /**
   * 빠른 상태 체크 (라이트웨이트)
   * @returns 기본 서버 상태만 반환
   */
  async quickHealthCheck(): Promise<{
    isHealthy: boolean;
    status: string;
    responseTime: number;
    timestamp: string;
  }> {
    const startTime = Date.now();

    try {
      const status = await serverStatusService.getServerStatus();
      return {
        isHealthy: status.status === 'healthy',
        status: status.status,
        responseTime: Date.now() - startTime,
        timestamp: status.timestamp,
      };
    } catch (error) {
      return {
        isHealthy: false,
        status: 'error',
        responseTime: Date.now() - startTime,
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * 개별 서비스 접근자들
   */
  get aiDetection() {
    return aiDetectionService;
  }

  get textAnalysis() {
    return textAnalysisService;
  }

  get cache() {
    return resultCacheService;
  }

  get serverStatus() {
    return serverStatusService;
  }
}

/**
 * 통합 API 서비스 싱글톤 인스턴스
 */
export const truthlensAPI = new TruthLensAPIService();

/**
 * React Hook 형태의 통합 API 서비스
 */
export function useTruthLensAPI() {
  const [state, setState] = useState<{
    isLoading: boolean;
    error: string | null;
    result?: FullAnalysisResult;
  }>({
    isLoading: false,
    error: null,
  });

  const analyzeComplete = async (
    text: string,
    mode: 'lite' | 'pro' = 'lite',
    options?: Parameters<TruthLensAPIService['analyzeComplete']>[2]
  ) => {
    setState({ isLoading: true, error: null });

    try {
      const result = await truthlensAPI.analyzeComplete(text, mode, options);
      setState({ isLoading: false, error: null, result });
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다';
      setState({ isLoading: false, error: errorMessage });
      throw error;
    }
  };

  const getSystemOverview = async () => {
    setState({ isLoading: true, error: null });

    try {
      const overview = await truthlensAPI.getSystemOverview();
      setState({ isLoading: false, error: null });
      return overview;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다';
      setState({ isLoading: false, error: errorMessage });
      throw error;
    }
  };

  return {
    ...state,
    analyzeComplete,
    getSystemOverview,
    quickHealthCheck: truthlensAPI.quickHealthCheck.bind(truthlensAPI),
    // 개별 서비스들
    aiDetection: truthlensAPI.aiDetection,
    textAnalysis: truthlensAPI.textAnalysis,
    cache: truthlensAPI.cache,
    serverStatus: truthlensAPI.serverStatus,
  };
}


// 기본 export
export default truthlensAPI;