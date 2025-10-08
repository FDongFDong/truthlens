/**
 * TruthLens 성능 통합 테스트
 *
 * 의도: 실제 백엔드와의 성능 통합 테스트 및 최적화 검증
 * 범위: API 응답 시간, 메모리 사용량, 번들 크기, 차트 렌더링 성능
 * 환경: 실제 API 연동, 성능 모니터링 메트릭 수집
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import { enhancedApiClient } from '@/shared/api/enhancedClient';
import { apiClient, AnalysisRequest } from '@/shared/api/client';
import { ErrorLogger } from '@/shared/api/errorHandling';

// 성능 메트릭 인터페이스
interface PerformanceMetric {
  name: string;
  value: number;
  unit: string;
  threshold: number;
  status: 'pass' | 'fail' | 'warning';
}

interface BenchmarkResult {
  operation: string;
  iterations: number;
  totalTime: number;
  averageTime: number;
  minTime: number;
  maxTime: number;
  throughput: number; // ops/sec
  memoryUsage?: {
    before: number;
    after: number;
    delta: number;
  };
}

// 성능 임계값 설정 (운영 환경 기준)
const PERFORMANCE_THRESHOLDS = {
  API_RESPONSE_TIME: 3000, // 3초
  BATCH_PROCESSING_TIME: 10000, // 10초
  MEMORY_INCREASE_LIMIT: 50 * 1024 * 1024, // 50MB
  BUNDLE_SIZE_LIMIT: 2 * 1024 * 1024, // 2MB
  CACHE_HIT_RATE: 0.8, // 80%
  ERROR_RATE: 0.05, // 5%
  CONCURRENT_REQUESTS: 10,
  CHART_RENDER_TIME: 1000, // 1초
} as const;

// 테스트 데이터 생성기
const generateTestData = {
  small: (): AnalysisRequest => ({
    text: '작은 텍스트 성능 테스트입니다.',
    mode: 'lite'
  }),

  medium: (): AnalysisRequest => ({
    text: '중간 크기 텍스트 성능 테스트입니다. '.repeat(50),
    mode: 'lite'
  }),

  large: (): AnalysisRequest => ({
    text: '대용량 텍스트 성능 테스트입니다. '.repeat(500),
    mode: 'pro'
  }),

  extraLarge: (): AnalysisRequest => ({
    text: '초대용량 텍스트 성능 테스트입니다. '.repeat(2000),
    mode: 'pro'
  }),

  batch: (count: number): AnalysisRequest[] =>
    Array.from({ length: count }, (_, i) => ({
      text: `배치 테스트 문서 ${i + 1}번입니다.`,
      mode: i % 2 === 0 ? 'lite' : 'pro'
    }))
};

// 성능 측정 유틸리티
class PerformanceMeasurer {
  private metrics: PerformanceMetric[] = [];

  measureTime<T>(operation: () => Promise<T>): Promise<{ result: T; duration: number }> {
    return new Promise(async (resolve) => {
      const startTime = performance.now();
      const result = await operation();
      const duration = performance.now() - startTime;
      resolve({ result, duration });
    });
  }

  measureMemory<T>(operation: () => Promise<T>): Promise<{ result: T; memoryDelta: number }> {
    return new Promise(async (resolve) => {
      // 가비지 컬렉션 강제 실행 (가능한 경우)
      if (global.gc) {
        global.gc();
      }

      const beforeMemory = performance.memory?.usedJSHeapSize || 0;
      const result = await operation();
      const afterMemory = performance.memory?.usedJSHeapSize || 0;
      const memoryDelta = afterMemory - beforeMemory;

      resolve({ result, memoryDelta });
    });
  }

  async benchmark(
    operation: () => Promise<any>,
    iterations: number = 10,
    name: string = 'Operation'
  ): Promise<BenchmarkResult> {
    const times: number[] = [];
    let memoryBefore = 0;
    let memoryAfter = 0;

    if (performance.memory) {
      memoryBefore = performance.memory.usedJSHeapSize;
    }

    for (let i = 0; i < iterations; i++) {
      const { duration } = await this.measureTime(operation);
      times.push(duration);

      // 간격을 두어 메모리 압박 방지
      if (i % 5 === 0) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }

    if (performance.memory) {
      memoryAfter = performance.memory.usedJSHeapSize;
    }

    const totalTime = times.reduce((sum, time) => sum + time, 0);
    const averageTime = totalTime / iterations;
    const minTime = Math.min(...times);
    const maxTime = Math.max(...times);
    const throughput = 1000 / averageTime; // ops/sec

    return {
      operation: name,
      iterations,
      totalTime,
      averageTime,
      minTime,
      maxTime,
      throughput,
      memoryUsage: {
        before: memoryBefore,
        after: memoryAfter,
        delta: memoryAfter - memoryBefore
      }
    };
  }

  addMetric(metric: PerformanceMetric): void {
    this.metrics.push(metric);
  }

  getMetrics(): PerformanceMetric[] {
    return [...this.metrics];
  }

  getFailedMetrics(): PerformanceMetric[] {
    return this.metrics.filter(m => m.status === 'fail');
  }

  clearMetrics(): void {
    this.metrics = [];
  }
}

// 성능 측정기 인스턴스
const perfMeasurer = new PerformanceMeasurer();

// 서버 가용성 확인
const checkServerAvailability = async (): Promise<boolean> => {
  try {
    return await enhancedApiClient.checkConnectivity();
  } catch {
    return false;
  }
};

describe('성능 통합 테스트', () => {
  let serverAvailable = false;

  beforeAll(async () => {
    serverAvailable = await checkServerAvailability();

    if (!serverAvailable) {
      console.warn('⚠️  백엔드 서버가 실행되지 않음. 성능 테스트 건너뛰기');
      return;
    }

    // 초기 워밍업
    await enhancedApiClient.warmup();
    console.log('✅ 성능 테스트 준비 완료');
  });

  beforeEach(() => {
    if (!serverAvailable) {
      // @ts-ignore
      return test.skip();
    }

    perfMeasurer.clearMetrics();
    enhancedApiClient.clearCache();
    ErrorLogger.clearErrors();
  });

  describe('API 응답 시간 성능', () => {
    it('단일 분석 요청 응답 시간이 임계값 이하여야 함', async () => {
      const testData = generateTestData.medium();

      const { duration } = await perfMeasurer.measureTime(async () => {
        return await enhancedApiClient.analyzeText(testData);
      });

      perfMeasurer.addMetric({
        name: 'Single Analysis Response Time',
        value: duration,
        unit: 'ms',
        threshold: PERFORMANCE_THRESHOLDS.API_RESPONSE_TIME,
        status: duration <= PERFORMANCE_THRESHOLDS.API_RESPONSE_TIME ? 'pass' : 'fail'
      });

      expect(duration).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.API_RESPONSE_TIME);
      console.log(`📊 단일 분석 응답 시간: ${duration.toFixed(2)}ms`);
    }, 10000);

    it('배치 분석 요청 처리 시간이 임계값 이하여야 함', async () => {
      const testData = generateTestData.batch(5);

      const { duration } = await perfMeasurer.measureTime(async () => {
        return await enhancedApiClient.analyzeBatch(testData);
      });

      perfMeasurer.addMetric({
        name: 'Batch Analysis Processing Time',
        value: duration,
        unit: 'ms',
        threshold: PERFORMANCE_THRESHOLDS.BATCH_PROCESSING_TIME,
        status: duration <= PERFORMANCE_THRESHOLDS.BATCH_PROCESSING_TIME ? 'pass' : 'fail'
      });

      expect(duration).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.BATCH_PROCESSING_TIME);
      console.log(`📊 배치 분석 처리 시간: ${duration.toFixed(2)}ms`);
    }, 15000);

    it('대용량 텍스트 분석 성능이 적절해야 함', async () => {
      const testData = generateTestData.large();

      const { duration } = await perfMeasurer.measureTime(async () => {
        return await enhancedApiClient.analyzeText(testData, {
          timeout: 30000,
          priority: 'high'
        });
      });

      // 대용량은 더 긴 시간 허용 (10초)
      const largeTextThreshold = 10000;

      perfMeasurer.addMetric({
        name: 'Large Text Analysis Time',
        value: duration,
        unit: 'ms',
        threshold: largeTextThreshold,
        status: duration <= largeTextThreshold ? 'pass' : 'fail'
      });

      expect(duration).toBeLessThanOrEqual(largeTextThreshold);
      console.log(`📊 대용량 텍스트 분석 시간: ${duration.toFixed(2)}ms`);
    }, 35000);
  });

  describe('동시성 및 부하 테스트', () => {
    it('동시 요청 처리 성능이 적절해야 함', async () => {
      const concurrentRequests = Array.from(
        { length: PERFORMANCE_THRESHOLDS.CONCURRENT_REQUESTS },
        () => generateTestData.small()
      );

      const { duration } = await perfMeasurer.measureTime(async () => {
        return await Promise.all(
          concurrentRequests.map(req => enhancedApiClient.analyzeText(req))
        );
      });

      // 동시 요청 처리 시간 (요청 수 * 단일 요청 시간의 50% 이하)
      const maxConcurrentTime = PERFORMANCE_THRESHOLDS.CONCURRENT_REQUESTS *
                               PERFORMANCE_THRESHOLDS.API_RESPONSE_TIME * 0.5;

      perfMeasurer.addMetric({
        name: 'Concurrent Requests Processing',
        value: duration,
        unit: 'ms',
        threshold: maxConcurrentTime,
        status: duration <= maxConcurrentTime ? 'pass' : 'fail'
      });

      expect(duration).toBeLessThanOrEqual(maxConcurrentTime);
      console.log(`📊 동시 요청 처리 시간: ${duration.toFixed(2)}ms (${PERFORMANCE_THRESHOLDS.CONCURRENT_REQUESTS}개 요청)`);

      // 큐 상태 확인
      const queueInfo = enhancedApiClient.getQueueInfo();
      expect(queueInfo.queueLength).toBe(0); // 모든 요청이 처리되어야 함
    }, 20000);

    it('요청 큐잉 시스템이 효율적으로 작동해야 함', async () => {
      // 큐 초기화
      enhancedApiClient.clearQueue();

      // 많은 요청을 빠르게 전송
      const promises = Array.from({ length: 20 }, () =>
        enhancedApiClient.analyzeText(generateTestData.small())
      );

      const { duration } = await perfMeasurer.measureTime(async () => {
        return await Promise.all(promises);
      });

      // 큐 정보 확인
      const queueInfo = enhancedApiClient.getQueueInfo();

      perfMeasurer.addMetric({
        name: 'Queue Processing Efficiency',
        value: duration,
        unit: 'ms',
        threshold: 30000, // 30초
        status: duration <= 30000 ? 'pass' : 'fail'
      });

      expect(duration).toBeLessThanOrEqual(30000);
      expect(queueInfo.queueLength).toBe(0);
      console.log(`📊 큐 처리 효율성: ${duration.toFixed(2)}ms (20개 요청)`);
    }, 35000);
  });

  describe('메모리 사용량 및 누수 테스트', () => {
    it('메모리 사용량 증가가 임계값 이하여야 함', async () => {
      const { memoryDelta } = await perfMeasurer.measureMemory(async () => {
        // 연속적인 분석 요청으로 메모리 사용량 측정
        for (let i = 0; i < 10; i++) {
          await enhancedApiClient.analyzeText(generateTestData.medium());
        }
      });

      perfMeasurer.addMetric({
        name: 'Memory Usage Increase',
        value: memoryDelta,
        unit: 'bytes',
        threshold: PERFORMANCE_THRESHOLDS.MEMORY_INCREASE_LIMIT,
        status: memoryDelta <= PERFORMANCE_THRESHOLDS.MEMORY_INCREASE_LIMIT ? 'pass' : 'fail'
      });

      expect(memoryDelta).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.MEMORY_INCREASE_LIMIT);
      console.log(`📊 메모리 사용량 증가: ${(memoryDelta / 1024 / 1024).toFixed(2)}MB`);
    }, 30000);

    it('캐시 메모리 효율성이 적절해야 함', async () => {
      const sameRequest = generateTestData.medium();

      // 캐시 없이 첫 번째 요청
      enhancedApiClient.clearCache();
      await enhancedApiClient.analyzeText(sameRequest);

      const { memoryDelta } = await perfMeasurer.measureMemory(async () => {
        // 캐시된 데이터로 10번 요청
        for (let i = 0; i < 10; i++) {
          await enhancedApiClient.analyzeText(sameRequest);
        }
      });

      // 캐시 사용 시 메모리 증가가 적어야 함
      const cacheMemoryThreshold = 5 * 1024 * 1024; // 5MB

      perfMeasurer.addMetric({
        name: 'Cache Memory Efficiency',
        value: memoryDelta,
        unit: 'bytes',
        threshold: cacheMemoryThreshold,
        status: memoryDelta <= cacheMemoryThreshold ? 'pass' : 'fail'
      });

      expect(memoryDelta).toBeLessThanOrEqual(cacheMemoryThreshold);

      // 캐시 정보 확인
      const cacheInfo = enhancedApiClient.getCacheInfo();
      expect(cacheInfo.size).toBeGreaterThan(0);
      console.log(`📊 캐시 메모리 효율성: ${(memoryDelta / 1024 / 1024).toFixed(2)}MB`);
    });
  });

  describe('캐시 성능 및 효율성', () => {
    it('캐시 적중률이 임계값 이상이어야 함', async () => {
      const testRequests = Array.from({ length: 10 }, () => generateTestData.small());

      // 첫 번째 라운드 - 캐시 채우기
      for (const request of testRequests) {
        await enhancedApiClient.analyzeText(request);
      }

      let cacheHits = 0;
      const totalRequests = testRequests.length;

      // 두 번째 라운드 - 캐시 활용
      const { duration: cachedDuration } = await perfMeasurer.measureTime(async () => {
        for (const request of testRequests) {
          const startTime = performance.now();
          await enhancedApiClient.analyzeText(request);
          const requestTime = performance.now() - startTime;

          // 빠른 응답은 캐시 히트로 간주 (임의 임계값 100ms)
          if (requestTime < 100) {
            cacheHits++;
          }
        }
      });

      const cacheHitRate = cacheHits / totalRequests;

      perfMeasurer.addMetric({
        name: 'Cache Hit Rate',
        value: cacheHitRate,
        unit: 'ratio',
        threshold: PERFORMANCE_THRESHOLDS.CACHE_HIT_RATE,
        status: cacheHitRate >= PERFORMANCE_THRESHOLDS.CACHE_HIT_RATE ? 'pass' : 'fail'
      });

      expect(cacheHitRate).toBeGreaterThanOrEqual(PERFORMANCE_THRESHOLDS.CACHE_HIT_RATE);
      console.log(`📊 캐시 적중률: ${(cacheHitRate * 100).toFixed(1)}%`);
      console.log(`📊 캐시된 요청 총 시간: ${cachedDuration.toFixed(2)}ms`);
    });

    it('캐시 TTL이 올바르게 작동해야 함', async () => {
      const testRequest = generateTestData.small();

      // 첫 번째 요청
      const { duration: firstDuration } = await perfMeasurer.measureTime(async () => {
        return await enhancedApiClient.analyzeText(testRequest);
      });

      // 즉시 두 번째 요청 (캐시됨)
      const { duration: secondDuration } = await perfMeasurer.measureTime(async () => {
        return await enhancedApiClient.analyzeText(testRequest);
      });

      // 캐시 TTL 대기 (31초 - 캐시 TTL 30초보다 길게)
      await new Promise(resolve => setTimeout(resolve, 31000));

      // TTL 이후 세 번째 요청 (새로운 요청이어야 함)
      const { duration: thirdDuration } = await perfMeasurer.measureTime(async () => {
        return await enhancedApiClient.analyzeText(testRequest);
      });

      // 두 번째 요청은 캐시로 빨라야 함
      expect(secondDuration).toBeLessThan(firstDuration * 0.5);

      // 세 번째 요청은 다시 느려져야 함 (새로운 API 호출)
      expect(thirdDuration).toBeGreaterThan(secondDuration * 2);

      console.log(`📊 첫 번째 요청: ${firstDuration.toFixed(2)}ms`);
      console.log(`📊 캐시된 요청: ${secondDuration.toFixed(2)}ms`);
      console.log(`📊 TTL 이후 요청: ${thirdDuration.toFixed(2)}ms`);
    }, 40000);
  });

  describe('에러 처리 성능', () => {
    it('에러 발생률이 임계값 이하여야 함', async () => {
      const requests = Array.from({ length: 20 }, () => generateTestData.small());
      let errorCount = 0;

      const { duration } = await perfMeasurer.measureTime(async () => {
        const results = await Promise.allSettled(
          requests.map(req => enhancedApiClient.analyzeText(req))
        );

        errorCount = results.filter(result => result.status === 'rejected').length;
      });

      const errorRate = errorCount / requests.length;

      perfMeasurer.addMetric({
        name: 'Error Rate',
        value: errorRate,
        unit: 'ratio',
        threshold: PERFORMANCE_THRESHOLDS.ERROR_RATE,
        status: errorRate <= PERFORMANCE_THRESHOLDS.ERROR_RATE ? 'pass' : 'fail'
      });

      expect(errorRate).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.ERROR_RATE);
      console.log(`📊 에러 발생률: ${(errorRate * 100).toFixed(1)}%`);
      console.log(`📊 전체 처리 시간: ${duration.toFixed(2)}ms`);
    }, 25000);

    it('재시도 로직 성능이 적절해야 함', async () => {
      // 일시적으로 잘못된 엔드포인트로 요청하여 재시도 발생시키기
      const originalUrl = enhancedApiClient['baseURL'];
      enhancedApiClient['baseURL'] = 'http://nonexistent-server.local';

      let retryExecuted = false;

      const { duration } = await perfMeasurer.measureTime(async () => {
        try {
          await enhancedApiClient.analyzeText(generateTestData.small(), {
            retry: { maxAttempts: 2, baseDelay: 100 },
            timeout: 1000
          });
        } catch (error) {
          retryExecuted = true;
        }
      });

      // 원래 URL 복원
      enhancedApiClient['baseURL'] = originalUrl;

      // 재시도가 실행되었고, 시간이 합리적이어야 함
      expect(retryExecuted).toBe(true);
      expect(duration).toBeGreaterThan(100); // 최소 재시도 지연 시간
      expect(duration).toBeLessThan(5000); // 최대 허용 시간

      console.log(`📊 재시도 로직 실행 시간: ${duration.toFixed(2)}ms`);
    });
  });

  describe('벤치마크 테스트', () => {
    it('다양한 크기의 텍스트 처리 벤치마크', async () => {
      const testCases = [
        { name: 'Small Text', data: generateTestData.small },
        { name: 'Medium Text', data: generateTestData.medium },
        { name: 'Large Text', data: generateTestData.large }
      ];

      for (const testCase of testCases) {
        const benchmark = await perfMeasurer.benchmark(
          async () => await enhancedApiClient.analyzeText(testCase.data()),
          5,
          testCase.name
        );

        console.log(`\n📊 ${testCase.name} 벤치마크:`);
        console.log(`   평균 시간: ${benchmark.averageTime.toFixed(2)}ms`);
        console.log(`   최소 시간: ${benchmark.minTime.toFixed(2)}ms`);
        console.log(`   최대 시간: ${benchmark.maxTime.toFixed(2)}ms`);
        console.log(`   처리량: ${benchmark.throughput.toFixed(2)} ops/sec`);

        if (benchmark.memoryUsage) {
          console.log(`   메모리 증가: ${(benchmark.memoryUsage.delta / 1024 / 1024).toFixed(2)}MB`);
        }

        // 성능 임계값 검증
        expect(benchmark.averageTime).toBeLessThanOrEqual(
          testCase.name.includes('Large') ? 10000 : PERFORMANCE_THRESHOLDS.API_RESPONSE_TIME
        );
      }
    }, 60000);
  });

  afterAll(() => {
    // 최종 성능 보고서 출력
    const metrics = perfMeasurer.getMetrics();
    const failedMetrics = perfMeasurer.getFailedMetrics();

    console.log('\n🎯 성능 테스트 결과 요약:');
    console.log(`총 메트릭: ${metrics.length}`);
    console.log(`통과: ${metrics.length - failedMetrics.length}`);
    console.log(`실패: ${failedMetrics.length}`);

    if (failedMetrics.length > 0) {
      console.log('\n❌ 실패한 메트릭:');
      failedMetrics.forEach(metric => {
        console.log(`   ${metric.name}: ${metric.value.toFixed(2)}${metric.unit} (임계값: ${metric.threshold}${metric.unit})`);
      });
    }

    // 캐시 정리
    enhancedApiClient.clearCache();
    enhancedApiClient.clearQueue();
    perfMeasurer.clearMetrics();
  });
});