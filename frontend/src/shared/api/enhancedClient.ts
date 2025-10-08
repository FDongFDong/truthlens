/**
 * 향상된 API 클라이언트 - 에러 처리, 재시도, 성능 최적화 포함
 *
 * 의도: 기본 클라이언트에 포괄적 에러 처리 및 성능 개선 기능 추가
 * 특징: 재시도, 회로차단기, 요청 중복 제거, 성능 모니터링
 */

import {
  APIClient,
  APIResponse,
  AnalysisRequest,
  AnalysisResponse,
  HTTPError
} from './client';
import {
  RetryManager,
  ErrorClassifier,
  ErrorLogger,
  TruthLensError,
  ErrorType,
  globalCircuitBreaker,
  defaultRetryConfig,
  type RetryConfig
} from './errorHandling';

/**
 * 요청 중복 제거를 위한 캐시
 */
interface RequestCacheEntry {
  promise: Promise<any>;
  timestamp: number;
  requestId: string;
}

/**
 * 성능 메트릭
 */
interface PerformanceMetrics {
  requestDuration: number;
  queueTime: number;
  networkTime: number;
  processingTime: number;
  retryCount: number;
  cacheHit: boolean;
}

/**
 * 요청 옵션
 */
interface RequestOptions {
  retry?: Partial<RetryConfig>;
  timeout?: number;
  skipRetry?: boolean;
  skipCircuitBreaker?: boolean;
  skipCache?: boolean;
  priority?: 'low' | 'normal' | 'high';
}

/**
 * 향상된 API 클라이언트
 */
export class EnhancedAPIClient extends APIClient {
  private requestCache = new Map<string, RequestCacheEntry>();
  private readonly CACHE_TTL = 30000; // 30초
  private requestQueue: Array<{ request: () => Promise<any>; priority: number }> = [];
  private activeRequests = 0;
  private readonly MAX_CONCURRENT_REQUESTS = 6;

  /**
   * 캐시 키 생성
   */
  private generateCacheKey(method: string, endpoint: string, data?: any): string {
    const payload = data ? JSON.stringify(data) : '';
    return `${method}:${endpoint}:${btoa(payload).slice(0, 32)}`;
  }

  /**
   * 캐시 정리
   */
  private cleanupCache(): void {
    const now = Date.now();
    for (const [key, entry] of this.requestCache.entries()) {
      if (now - entry.timestamp > this.CACHE_TTL) {
        this.requestCache.delete(key);
      }
    }
  }

  /**
   * 요청 큐 처리
   */
  private async processRequestQueue(): Promise<void> {
    if (this.activeRequests >= this.MAX_CONCURRENT_REQUESTS || this.requestQueue.length === 0) {
      return;
    }

    // 우선순위 순서로 정렬
    this.requestQueue.sort((a, b) => b.priority - a.priority);

    const { request } = this.requestQueue.shift()!;
    this.activeRequests++;

    try {
      await request();
    } finally {
      this.activeRequests--;
      // 다음 요청 처리
      setTimeout(() => this.processRequestQueue(), 0);
    }
  }

  /**
   * 향상된 요청 메서드
   */
  private async enhancedRequest<T>(
    method: string,
    endpoint: string,
    data?: any,
    options: RequestOptions = {}
  ): Promise<APIResponse<T>> {
    const startTime = Date.now();
    const cacheKey = options.skipCache ? null : this.generateCacheKey(method, endpoint, data);

    // 캐시 확인
    if (cacheKey && this.requestCache.has(cacheKey)) {
      const cachedEntry = this.requestCache.get(cacheKey)!;
      if (Date.now() - cachedEntry.timestamp < this.CACHE_TTL) {
        try {
          const result = await cachedEntry.promise;
          return result;
        } catch {
          // 캐시된 요청이 실패한 경우 캐시에서 제거
          this.requestCache.delete(cacheKey);
        }
      }
    }

    const executeRequest = async (): Promise<APIResponse<T>> => {
      const queueStartTime = Date.now();

      return new Promise<APIResponse<T>>((resolve, reject) => {
        const priority = options.priority === 'high' ? 3 : options.priority === 'low' ? 1 : 2;

        this.requestQueue.push({
          priority,
          request: async () => {
            const networkStartTime = Date.now();
            const queueTime = networkStartTime - queueStartTime;

            try {
              const operation = async () => {
                // 타임아웃 설정
                const controller = new AbortController();
                const timeoutId = setTimeout(
                  () => controller.abort(),
                  options.timeout || 10000
                );

                try {
                  const requestStart = Date.now();
                  let response: APIResponse<T>;

                  switch (method.toUpperCase()) {
                    case 'GET':
                      response = await super.get<T>(endpoint);
                      break;
                    case 'POST':
                      response = await super.post<T>(endpoint, data);
                      break;
                    case 'PUT':
                      response = await super.put<T>(endpoint, data);
                      break;
                    case 'DELETE':
                      response = await super.delete<T>(endpoint);
                      break;
                    default:
                      throw new Error(`Unsupported method: ${method}`);
                  }

                  const networkTime = Date.now() - requestStart;

                  // 성능 메트릭 기록
                  this.recordMetrics({
                    requestDuration: Date.now() - startTime,
                    queueTime,
                    networkTime,
                    processingTime: networkTime,
                    retryCount: 0,
                    cacheHit: false
                  });

                  return response;
                } finally {
                  clearTimeout(timeoutId);
                }
              };

              let result: APIResponse<T>;

              // 회로차단기 적용
              if (!options.skipCircuitBreaker) {
                result = await globalCircuitBreaker.execute(operation);
              } else {
                result = await operation();
              }

              // 재시도 로직 적용
              if (!options.skipRetry) {
                const retryConfig = { ...defaultRetryConfig, ...options.retry };
                result = await RetryManager.executeWithRetry(operation, retryConfig);
              } else {
                result = await operation();
              }

              resolve(result);
            } catch (error) {
              const truthLensError = ErrorClassifier.classify(error);
              ErrorLogger.log(truthLensError);
              reject(truthLensError);
            }
          }
        });

        this.processRequestQueue();
      });
    };

    // 요청 실행 및 캐싱
    const requestPromise = executeRequest();

    if (cacheKey) {
      this.requestCache.set(cacheKey, {
        promise: requestPromise,
        timestamp: Date.now(),
        requestId: crypto.randomUUID()
      });
    }

    // 캐시 정리
    this.cleanupCache();

    return requestPromise;
  }

  /**
   * 성능 메트릭 기록
   */
  private recordMetrics(metrics: PerformanceMetrics): void {
    // 개발 환경에서 성능 로그
    if (process.env.NODE_ENV === 'development') {
      console.log('Request Performance:', metrics);
    }

    // 실제 환경에서는 성능 모니터링 서비스로 전송
    if (process.env.NODE_ENV === 'production') {
      this.sendMetricsToMonitoring(metrics);
    }
  }

  private async sendMetricsToMonitoring(metrics: PerformanceMetrics): Promise<void> {
    try {
      // 실제로는 DataDog, New Relic 등으로 전송
      await fetch('/api/v1/metrics/performance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...metrics,
          timestamp: Date.now(),
          userAgent: navigator.userAgent,
          url: window.location.href
        })
      });
    } catch (error) {
      console.warn('Failed to send metrics:', error);
    }
  }

  /**
   * 향상된 GET 요청
   */
  override async get<T>(endpoint: string, options?: RequestOptions): Promise<APIResponse<T>> {
    return this.enhancedRequest<T>('GET', endpoint, undefined, options);
  }

  /**
   * 향상된 POST 요청
   */
  override async post<T>(endpoint: string, data?: any, options?: RequestOptions): Promise<APIResponse<T>> {
    return this.enhancedRequest<T>('POST', endpoint, data, options);
  }

  /**
   * 향상된 PUT 요청
   */
  override async put<T>(endpoint: string, data?: any, options?: RequestOptions): Promise<APIResponse<T>> {
    return this.enhancedRequest<T>('PUT', endpoint, data, options);
  }

  /**
   * 향상된 DELETE 요청
   */
  override async delete<T>(endpoint: string, options?: RequestOptions): Promise<APIResponse<T>> {
    return this.enhancedRequest<T>('DELETE', endpoint, undefined, options);
  }

  /**
   * 향상된 텍스트 분석 요청
   */
  override async analyzeText(
    request: AnalysisRequest,
    options: RequestOptions = {}
  ): Promise<AnalysisResponse> {
    try {
      // 분석 요청은 높은 우선순위이며 캐시를 사용하지 않음
      const enhancedOptions: RequestOptions = {
        priority: 'high',
        timeout: 30000, // 30초 타임아웃
        skipCache: true, // 분석 요청은 항상 새로운 결과 반환
        retry: {
          maxAttempts: 2, // 분석은 2번만 재시도
          baseDelay: 2000
        },
        ...options
      };

      const response = await this.post<AnalysisResponse>(
        '/api/v1/truthlens/analyze',
        request,
        enhancedOptions
      );

      if (!response.data) {
        throw new TruthLensError(
          'No analysis data received',
          ErrorType.SERVER,
          500,
          'NO_DATA',
          '분석 결과를 받지 못했습니다'
        );
      }

      return response.data;
    } catch (error) {
      if (error instanceof TruthLensError) {
        throw error;
      }

      const truthLensError = ErrorClassifier.classify(error);
      ErrorLogger.log(truthLensError);
      throw truthLensError;
    }
  }

  /**
   * 배치 분석 요청 (여러 텍스트 동시 처리)
   */
  async analyzeBatch(
    requests: AnalysisRequest[],
    options: RequestOptions = {}
  ): Promise<AnalysisResponse[]> {
    const batchOptions: RequestOptions = {
      priority: 'normal',
      timeout: 60000, // 1분 타임아웃
      ...options
    };

    const results = await Promise.allSettled(
      requests.map(request => this.analyzeText(request, batchOptions))
    );

    const successfulResults: AnalysisResponse[] = [];
    const errors: TruthLensError[] = [];

    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        successfulResults.push(result.value);
      } else {
        const error = ErrorClassifier.classify(result.reason);
        const errorWithId = new TruthLensError(
          error.message,
          error.type,
          error.status,
          error.code,
          error.userMessage,
          error.originalError,
          `batch-${index}`
        );
        errors.push(errorWithId);
        ErrorLogger.log(error);
      }
    });

    if (errors.length > 0 && successfulResults.length === 0) {
      throw new TruthLensError(
        `All ${requests.length} batch requests failed`,
        ErrorType.SERVER,
        500,
        'BATCH_FAILED',
        '모든 배치 요청이 실패했습니다'
      );
    }

    return successfulResults;
  }

  /**
   * 연결 상태 확인
   */
  async checkConnectivity(): Promise<boolean> {
    try {
      await this.get('/health', {
        timeout: 5000,
        skipRetry: true,
        skipCache: true,
        priority: 'high'
      });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * 캐시 상태 조회
   */
  getCacheInfo() {
    this.cleanupCache();
    return {
      size: this.requestCache.size,
      entries: Array.from(this.requestCache.entries()).map(([key, entry]) => ({
        key,
        age: Date.now() - entry.timestamp,
        requestId: entry.requestId
      }))
    };
  }

  /**
   * 요청 큐 상태 조회
   */
  getQueueInfo() {
    return {
      queueLength: this.requestQueue.length,
      activeRequests: this.activeRequests,
      maxConcurrent: this.MAX_CONCURRENT_REQUESTS
    };
  }

  /**
   * 성능 최적화를 위한 워밍업
   */
  async warmup(): Promise<void> {
    try {
      // 헬스 체크와 기본 메트릭 미리 로드
      await Promise.all([
        this.get('/health', { skipCache: true, priority: 'low' }),
        this.get('/performance/metrics', { skipCache: true, priority: 'low' })
      ]);
    } catch (error) {
      console.warn('Warmup failed:', error);
    }
  }

  /**
   * 캐시 초기화
   */
  clearCache(): void {
    this.requestCache.clear();
  }

  /**
   * 요청 큐 초기화
   */
  clearQueue(): void {
    this.requestQueue = [];
  }
}

// 향상된 API 클라이언트 인스턴스
export const enhancedApiClient = new EnhancedAPIClient();

// 기본 내보내기
export default enhancedApiClient;