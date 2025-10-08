/**
 * TruthLens API 통합 테스트
 *
 * 의도: 실제 백엔드와의 통합 테스트 (Mock 금지)
 * 범위: API 클라이언트, 에러 처리, 재시도 로직, 성능 검증
 * 환경: 실제 개발/테스트 서버 필요
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import { toast } from 'react-hot-toast';
import { apiClient, AnalysisRequest } from '@/shared/api/client';
import { enhancedApiClient } from '@/shared/api/enhancedClient';
import {
  TruthLensError,
  ErrorType,
  ErrorLogger,
  RetryManager,
  CircuitBreaker
} from '@/shared/api/errorHandling';

// 실제 API 테스트용 설정
const TEST_API_URL = process.env.VITE_TEST_API_URL || 'http://localhost:8000';
const TEST_TIMEOUT = 30000;

// 실제 테스트 데이터
const VALID_ANALYSIS_REQUEST: AnalysisRequest = {
  text: '안녕하세요! 이것은 실제 텍스트 분석을 위한 테스트 문서입니다. 이 문서는 한국어로 작성되었으며, AI 탐지 알고리즘의 정확성을 검증하기 위해 사용됩니다.',
  mode: 'lite' as const,
  sessionId: crypto.randomUUID(),
  userId: crypto.randomUUID()
};

const LARGE_TEXT_REQUEST: AnalysisRequest = {
  text: '이것은 대용량 텍스트 처리 성능을 테스트하기 위한 문서입니다. '.repeat(1000),
  mode: 'pro' as const,
  sessionId: crypto.randomUUID()
};

// 서버 가용성 확인
const checkServerAvailability = async (): Promise<boolean> => {
  try {
    const response = await fetch(`${TEST_API_URL}/api/v1/health`, {
      method: 'GET',
      timeout: 5000
    });
    return response.ok;
  } catch {
    return false;
  }
};

describe('API 통합 테스트 (실제 백엔드)', () => {
  let serverAvailable = false;

  beforeAll(async () => {
    // 서버 가용성 확인
    serverAvailable = await checkServerAvailability();

    if (!serverAvailable) {
      console.warn('⚠️  백엔드 서버가 실행되지 않음. 통합 테스트 건너뛰기');
      return;
    }

    // 에러 로거 초기화
    ErrorLogger.clearErrors();

    console.log('✅ 백엔드 서버 연결 확인');
  });

  beforeEach(() => {
    if (!serverAvailable) {
      // 서버가 없으면 테스트 건너뛰기
      // @ts-ignore
      return test.skip();
    }
  });

  describe('기본 API 클라이언트', () => {
    it('헬스 체크가 성공적으로 수행되어야 함', async () => {
      const health = await apiClient.healthCheck();

      expect(health).toBeDefined();
      expect(health.status).toBe('healthy');
      expect(health.timestamp).toBeDefined();
      expect(health.uptime).toBeGreaterThan(0);
    }, TEST_TIMEOUT);

    it('성능 메트릭 조회가 성공적으로 수행되어야 함', async () => {
      const metrics = await apiClient.getPerformanceMetrics();

      expect(metrics).toBeDefined();
      expect(typeof metrics.averageResponseTime).toBe('number');
      expect(typeof metrics.requestCount).toBe('number');
      expect(metrics.memoryUsage).toBeDefined();
    }, TEST_TIMEOUT);

    it('유효한 텍스트 분석 요청이 성공해야 함', async () => {
      const result = await apiClient.analyzeText(VALID_ANALYSIS_REQUEST);

      // 응답 구조 검증
      expect(result).toBeDefined();
      expect(result.textHash).toBeDefined();
      expect(result.metrics).toBeDefined();
      expect(result.aiDetection).toBeDefined();
      expect(result.suggestions).toBeInstanceOf(Array);
      expect(result.processingTime).toBeGreaterThan(0);
      expect(result.mode).toBe('lite');

      // AI 탐지 결과 검증
      expect(result.aiDetection.probability).toBeGreaterThanOrEqual(0);
      expect(result.aiDetection.probability).toBeLessThanOrEqual(100);
      expect(result.aiDetection.confidence).toBeGreaterThanOrEqual(0);
      expect(result.aiDetection.confidence).toBeLessThanOrEqual(100);
      expect(result.aiDetection.modelInfo.name).toBeDefined();
      expect(result.aiDetection.modelInfo.version).toBeDefined();

      // 메트릭 검증
      expect(result.metrics.characterCount).toBeGreaterThan(0);
      expect(result.metrics.wordCount).toBeGreaterThan(0);
      expect(result.metrics.readabilityScore).toBeGreaterThanOrEqual(0);
      expect(result.metrics.grammarScore).toBeGreaterThanOrEqual(0);
    }, TEST_TIMEOUT);

    it('잘못된 요청에 대해 적절한 에러를 반환해야 함', async () => {
      const invalidRequest = {
        text: '', // 빈 텍스트
        mode: 'invalid' as any
      };

      await expect(apiClient.analyzeText(invalidRequest)).rejects.toThrow();
    });

    it('대용량 텍스트 처리가 성공해야 함', async () => {
      const startTime = Date.now();
      const result = await apiClient.analyzeText(LARGE_TEXT_REQUEST);
      const processingTime = Date.now() - startTime;

      expect(result).toBeDefined();
      expect(result.mode).toBe('pro');
      expect(result.processingTime).toBeGreaterThan(0);
      expect(processingTime).toBeLessThan(60000); // 1분 이내

      // Pro 모드 특성 검증
      expect(result.metrics.complexityScore).toBeDefined();
      expect(result.metrics.sentimentScore).toBeDefined();
    }, 60000);
  });

  describe('향상된 API 클라이언트', () => {
    it('연결 상태 확인이 정상 작동해야 함', async () => {
      const isConnected = await enhancedApiClient.checkConnectivity();
      expect(isConnected).toBe(true);
    });

    it('캐시 기능이 정상 작동해야 함', async () => {
      // 첫 번째 요청
      const startTime1 = Date.now();
      const result1 = await enhancedApiClient.analyzeText(VALID_ANALYSIS_REQUEST);
      const firstRequestTime = Date.now() - startTime1;

      // 동일한 요청 (캐시에서 조회)
      const startTime2 = Date.now();
      const result2 = await enhancedApiClient.analyzeText(VALID_ANALYSIS_REQUEST);
      const secondRequestTime = Date.now() - startTime2;

      expect(result1.textHash).toBe(result2.textHash);
      expect(secondRequestTime).toBeLessThan(firstRequestTime);

      // 캐시 정보 확인
      const cacheInfo = enhancedApiClient.getCacheInfo();
      expect(cacheInfo.size).toBeGreaterThan(0);
    });

    it('배치 분석이 정상 작동해야 함', async () => {
      const requests: AnalysisRequest[] = [
        {
          text: '첫 번째 테스트 문서입니다.',
          mode: 'lite'
        },
        {
          text: '두 번째 테스트 문서입니다.',
          mode: 'lite'
        },
        {
          text: '세 번째 테스트 문서입니다.',
          mode: 'pro'
        }
      ];

      const results = await enhancedApiClient.analyzeBatch(requests);

      expect(results).toHaveLength(3);
      expect(results.every(result => result.textHash)).toBe(true);
      expect(results.every(result => result.processingTime > 0)).toBe(true);
    }, 45000);

    it('워밍업이 성공적으로 수행되어야 함', async () => {
      await expect(enhancedApiClient.warmup()).resolves.not.toThrow();

      // 워밍업 후 요청이 더 빨라야 함
      const startTime = Date.now();
      await enhancedApiClient.get('/health');
      const responseTime = Date.now() - startTime;

      expect(responseTime).toBeLessThan(5000);
    });
  });

  describe('에러 처리 통합 테스트', () => {
    it('네트워크 에러가 올바르게 분류되어야 함', async () => {
      const originalBaseURL = enhancedApiClient['baseURL'];
      // 잘못된 URL로 설정
      enhancedApiClient['baseURL'] = 'http://nonexistent-server.local';

      try {
        await enhancedApiClient.get('/health', {
          skipRetry: true,
          timeout: 1000
        });
        expect.fail('네트워크 에러가 발생해야 함');
      } catch (error) {
        expect(error).toBeInstanceOf(TruthLensError);
        expect((error as TruthLensError).type).toBe(ErrorType.NETWORK);
      } finally {
        // 원래 URL 복원
        enhancedApiClient['baseURL'] = originalBaseURL;
      }
    });

    it('타임아웃 에러가 올바르게 처리되어야 함', async () => {
      try {
        await enhancedApiClient.analyzeText(LARGE_TEXT_REQUEST, {
          timeout: 100, // 매우 짧은 타임아웃
          skipRetry: true
        });
        expect.fail('타임아웃 에러가 발생해야 함');
      } catch (error) {
        expect(error).toBeInstanceOf(TruthLensError);
        const truthLensError = error as TruthLensError;
        expect([ErrorType.TIMEOUT, ErrorType.NETWORK]).toContain(truthLensError.type);
      }
    });

    it('에러 로깅이 정상 작동해야 함', async () => {
      const initialErrorCount = ErrorLogger.getErrorStats().total;

      try {
        await enhancedApiClient.post('/nonexistent-endpoint', {}, {
          skipRetry: true
        });
      } catch {
        // 에러 예상됨
      }

      const finalErrorCount = ErrorLogger.getErrorStats().total;
      expect(finalErrorCount).toBeGreaterThan(initialErrorCount);

      const recentErrors = ErrorLogger.getRecentErrors(1);
      expect(recentErrors).toHaveLength(1);
      expect(recentErrors[0]).toBeInstanceOf(TruthLensError);
    });

    it('재시도 로직이 정상 작동해야 함', async () => {
      let attemptCount = 0;

      const retryOperation = async () => {
        attemptCount++;
        if (attemptCount < 3) {
          throw new TruthLensError(
            'Simulated failure',
            ErrorType.SERVER,
            500
          );
        }
        return { success: true };
      };

      const result = await RetryManager.executeWithRetry(retryOperation, {
        maxAttempts: 3,
        baseDelay: 100,
        retryCondition: (error) => error.type === ErrorType.SERVER
      });

      expect(result.success).toBe(true);
      expect(attemptCount).toBe(3);
    });

    it('회로차단기가 정상 작동해야 함', async () => {
      const circuitBreaker = new CircuitBreaker(2, 1000); // 2번 실패 시 차단, 1초 대기

      // 연속 실패로 회로 열기
      for (let i = 0; i < 3; i++) {
        try {
          await circuitBreaker.execute(async () => {
            throw new Error('Simulated failure');
          });
        } catch {
          // 에러 예상됨
        }
      }

      // 회로가 열려있는지 확인
      expect(circuitBreaker.getState()).toBe('OPEN');

      // 즉시 실패해야 함
      try {
        await circuitBreaker.execute(async () => ({ success: true }));
        expect.fail('회로차단기가 작동해야 함');
      } catch (error) {
        expect(error).toBeInstanceOf(TruthLensError);
        expect((error as TruthLensError).code).toBe('CIRCUIT_OPEN');
      }
    });
  });

  describe('성능 및 최적화 테스트', () => {
    it('동시 요청 처리가 정상 작동해야 함', async () => {
      const requests = Array.from({ length: 5 }, (_, i) => ({
        text: `동시 요청 테스트 ${i + 1}번째 문서입니다.`,
        mode: 'lite' as const
      }));

      const startTime = Date.now();
      const results = await Promise.all(
        requests.map(req => enhancedApiClient.analyzeText(req))
      );
      const totalTime = Date.now() - startTime;

      expect(results).toHaveLength(5);
      expect(results.every(result => result.textHash)).toBe(true);
      expect(totalTime).toBeLessThan(20000); // 20초 이내

      // 요청 큐 정보 확인
      const queueInfo = enhancedApiClient.getQueueInfo();
      expect(queueInfo.maxConcurrent).toBeGreaterThan(0);
    }, 25000);

    it('메모리 사용량이 적절해야 함', async () => {
      const initialMemory = performance.memory?.usedJSHeapSize || 0;

      // 많은 요청 수행
      for (let i = 0; i < 10; i++) {
        await enhancedApiClient.analyzeText({
          text: `메모리 테스트 ${i}`,
          mode: 'lite'
        });
      }

      const finalMemory = performance.memory?.usedJSHeapSize || 0;
      const memoryIncrease = finalMemory - initialMemory;

      // 메모리 증가가 합리적인 범위 내에 있는지 확인 (10MB 이하)
      expect(memoryIncrease).toBeLessThan(10 * 1024 * 1024);
    }, 30000);

    it('캐시 효율성이 적절해야 함', async () => {
      const sameRequest = {
        text: '캐시 효율성 테스트 문서',
        mode: 'lite' as const
      };

      // 캐시 클리어
      enhancedApiClient.clearCache();

      // 첫 번째 요청 (캐시 없음)
      const start1 = Date.now();
      await enhancedApiClient.analyzeText(sameRequest);
      const time1 = Date.now() - start1;

      // 두 번째 요청 (캐시 사용)
      const start2 = Date.now();
      await enhancedApiClient.analyzeText(sameRequest);
      const time2 = Date.now() - start2;

      // 캐시 사용 시 훨씬 빨라야 함
      expect(time2).toBeLessThan(time1 * 0.5);

      const cacheInfo = enhancedApiClient.getCacheInfo();
      expect(cacheInfo.size).toBeGreaterThan(0);
    });
  });

  afterAll(() => {
    // 캐시 정리
    enhancedApiClient.clearCache();
    enhancedApiClient.clearQueue();
    ErrorLogger.clearErrors();
  });
});

describe('API-React Query 통합 테스트', () => {
  // React Query와의 통합은 별도 테스트 파일에서 수행
  it.todo('React Query 훅 통합 테스트');
  it.todo('캐시 무효화 테스트');
  it.todo('옵티미스틱 업데이트 테스트');
  it.todo('에러 바운더리 통합 테스트');
});

// 환경 변수 검증
describe('환경 설정 검증', () => {
  it('필수 환경 변수가 설정되어야 함', () => {
    // 개발 환경에서는 경고만 출력
    if (!process.env.VITE_API_BASE_URL) {
      console.warn('⚠️  VITE_API_BASE_URL이 설정되지 않음');
    }

    if (!process.env.VITE_TEST_API_URL) {
      console.warn('⚠️  VITE_TEST_API_URL이 설정되지 않음');
    }

    // 운영 환경에서는 반드시 필요
    if (process.env.NODE_ENV === 'production') {
      expect(process.env.VITE_API_BASE_URL).toBeDefined();
    }
  });
});