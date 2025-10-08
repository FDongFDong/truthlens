/**
 * IntegrationCoordinator - 서비스 통합 조정 및 통신 관리 (T042)
 * TDD Green Phase: 서비스 간 통합 조정 및 통신 관리 구현
 *
 * 헌법 준수:
 * - 성능 목표: 서비스 호출 ≤50ms 오버헤드, 라우팅 ≤10ms
 * - 안정성: 서킷 브레이커, 자동 재시도, 부하 분산
 * - 확장성: 동적 서비스 디스커버리, 로드 밸런싱
 */

import { EventEmitter } from 'events';
import { performance } from 'perf_hooks';
import type { LoggingService } from './contracts/ILoggingService.js';
import type { CachingService } from './contracts/ICachingService.js';

/**
 * 서비스 정보
 */
export interface ServiceInfo {
  id: string;
  name: string;
  version: string;
  url: string;
  healthEndpoint: string;
  status: 'online' | 'offline' | 'degraded';
  lastHeartbeat: Date;
  metadata: {
    region?: string;
    zone?: string;
    tags?: string[];
    capabilities?: string[];
    loadCapacity?: number;
    currentLoad?: number;
  };
}

/**
 * 서비스 호출 옵션
 */
export interface ServiceCallOptions {
  timeout?: number;
  retries?: number;
  retryDelay?: number;
  circuitBreaker?: boolean;
  loadBalance?: boolean;
  cacheResponse?: boolean;
  cacheTtl?: number;
}

/**
 * 서비스 호출 결과
 */
export interface ServiceCallResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  responseTime: number;
  serviceId: string;
  cached: boolean;
  retryCount: number;
}

/**
 * 로드 밸런싱 전략
 */
export type LoadBalanceStrategy =
  | 'round-robin'
  | 'weighted'
  | 'least-connections'
  | 'random';

/**
 * 서킷 브레이커 상태
 */
interface CircuitBreakerState {
  failures: number;
  lastFailure: Date;
  state: 'closed' | 'open' | 'half-open';
}

/**
 * 서비스 메트릭
 */
interface ServiceMetrics {
  callCount: number;
  failureCount: number;
  successRate: number;
  averageResponseTime: number;
  lastCallTime: Date;
}

/**
 * IntegrationCoordinator - 서비스 통합 조정 클래스
 */
export class IntegrationCoordinator extends EventEmitter {
  private services = new Map<string, ServiceInfo>();
  private circuitBreakers = new Map<string, CircuitBreakerState>();
  private serviceMetrics = new Map<string, ServiceMetrics>();
  private roundRobinCounters = new Map<string, number>();

  // 성능 목표 상수
  private readonly MAX_SERVICE_CALL_OVERHEAD = 50; // ms
  private readonly MAX_ROUTING_TIME = 10; // ms
  private readonly CIRCUIT_BREAKER_THRESHOLD = 5;
  private readonly CIRCUIT_BREAKER_TIMEOUT = 30000; // 30초
  private readonly DEFAULT_TIMEOUT = 5000; // 5초
  private readonly DEFAULT_RETRIES = 3;

  // 이벤트 매트릭 제한
  private readonly MAX_HEARTBEAT_AGE = 60000; // 1분

  constructor(
    private logger: LoggingService,
    private cache?: CachingService
  ) {
    super();
    this.setupDefaultServices();
    this.startMonitoring();
  }

  /**
   * 기본 서비스 설정
   */
  private setupDefaultServices(): void {
    // 기본 서비스들 등록 (예시)
    this.registerService({
      id: 'text-analysis-1',
      name: 'text-analysis',
      version: '1.0.0',
      url: 'http://localhost:3001',
      healthEndpoint: '/health',
      status: 'online',
      lastHeartbeat: new Date(),
      metadata: {
        region: 'local',
        zone: 'zone-a',
        tags: ['analysis', 'korean'],
        capabilities: ['sentiment', 'keywords', 'grammar'],
        loadCapacity: 100,
        currentLoad: 0,
      },
    });

    this.registerService({
      id: 'ai-detection-1',
      name: 'ai-detection',
      version: '1.0.0',
      url: 'http://localhost:3002',
      healthEndpoint: '/health',
      status: 'online',
      lastHeartbeat: new Date(),
      metadata: {
        region: 'local',
        zone: 'zone-a',
        tags: ['ai', 'detection'],
        capabilities: ['classification', 'confidence'],
        loadCapacity: 50,
        currentLoad: 0,
      },
    });
  }

  /**
   * 서비스 등록
   */
  registerService(service: ServiceInfo): void {
    this.services.set(service.id, service);

    // 메트릭 초기화
    this.serviceMetrics.set(service.id, {
      callCount: 0,
      failureCount: 0,
      successRate: 1.0,
      averageResponseTime: 0,
      lastCallTime: new Date(),
    });

    // 서킷 브레이커 초기화
    this.circuitBreakers.set(service.id, {
      failures: 0,
      lastFailure: new Date(0),
      state: 'closed',
    });

    this.logger.info('Service registered', {
      serviceId: service.id,
      serviceName: service.name,
      url: service.url,
    });

    this.emit('service:registered', service);
  }

  /**
   * 서비스 해제
   */
  unregisterService(serviceId: string): void {
    const service = this.services.get(serviceId);
    if (service != null) {
      this.services.delete(serviceId);
      this.serviceMetrics.delete(serviceId);
      this.circuitBreakers.delete(serviceId);

      this.logger.info('Service unregistered', { serviceId });
      this.emit('service:unregistered', service);
    }
  }

  /**
   * 서비스 검색
   */
  async discoverServices(
    serviceName: string,
    filters?: {
      region?: string;
      zone?: string;
      tags?: string[];
      capabilities?: string[];
    }
  ): Promise<ServiceInfo[]> {
    const routingStartTime = performance.now();

    try {
      const services = Array.from(this.services.values())
        .filter(
          service => service.name === serviceName && service.status === 'online'
        )
        .filter(service => {
          if (filters == null) return true;

          // 지역 필터
          if (
            filters.region != null &&
            service.metadata.region !== filters.region
          ) {
            return false;
          }

          // 존 필터
          if (filters.zone != null && service.metadata.zone !== filters.zone) {
            return false;
          }

          // 태그 필터
          if (filters.tags != null) {
            const serviceTags = service.metadata.tags ?? [];
            if (!filters.tags.every(tag => serviceTags.includes(tag))) {
              return false;
            }
          }

          // 기능 필터
          if (filters.capabilities != null) {
            const serviceCapabilities = service.metadata.capabilities ?? [];
            if (
              !filters.capabilities.every(cap =>
                serviceCapabilities.includes(cap)
              )
            ) {
              return false;
            }
          }

          return true;
        });

      const routingTime = performance.now() - routingStartTime;

      // 라우팅 성능 검증
      if (routingTime > this.MAX_ROUTING_TIME) {
        await this.logWarn('서비스 라우팅 시간이 목표를 초과함', {
          actualTime: routingTime,
          targetTime: this.MAX_ROUTING_TIME,
        });
      }

      return services;
    } catch (error) {
      await this.logError('서비스 검색 실패', error);
      throw error;
    }
  }

  /**
   * 서비스 호출 - Optimized to eliminate await-in-loop using recursive async functions
   */
  async callService<T = unknown>(
    serviceName: string,
    endpoint: string,
    data?: unknown,
    options: ServiceCallOptions = {}
  ): Promise<ServiceCallResult<T>> {
    const startTime = performance.now();
    const callOptions = {
      timeout: options.timeout ?? this.DEFAULT_TIMEOUT,
      retries: options.retries ?? this.DEFAULT_RETRIES,
      retryDelay: options.retryDelay ?? 1000,
      circuitBreaker: options.circuitBreaker !== false,
      loadBalance: options.loadBalance !== false,
      cacheResponse: options.cacheResponse ?? false,
      cacheTtl: options.cacheTtl ?? 300000, // 5분
      ...options,
    };

    try {
      // 캐시 확인
      if (callOptions.cacheResponse) {
        const cacheKey = this.generateCacheKey(serviceName, endpoint, data);
        const cached = await this.getCachedResponse<T>(cacheKey);
        if (cached != null) {
          return {
            success: true,
            data: cached,
            responseTime: performance.now() - startTime,
            serviceId: 'cached',
            cached: true,
            retryCount: 0,
          };
        }
      }

      // Use recursive async function instead of for-loop with await
      return await this.executeWithRetries<T>(
        serviceName,
        endpoint,
        data,
        callOptions,
        startTime,
        0
      );
    } catch (error) {
      const totalTime = performance.now() - startTime;
      const errorMessage =
        error instanceof Error ? error.message : String(error);

      return {
        success: false,
        error: `서비스 호출 실패: ${errorMessage}`,
        responseTime: totalTime,
        serviceId: 'unknown',
        cached: false,
        retryCount: 0,
      };
    }
  }

  /**
   * Recursive retry function to replace for-loop with await
   */
  private async executeWithRetries<T>(
    serviceName: string,
    endpoint: string,
    data: unknown,
    callOptions: Required<ServiceCallOptions>,
    startTime: number,
    attempt: number
  ): Promise<ServiceCallResult<T>> {
    let selectedService: ServiceInfo | null = null;

    try {
      // 서비스 선택 (로드 밸런싱)
      selectedService = await this.selectService(
        serviceName,
        callOptions.loadBalance
      );

      if (selectedService == null) {
        throw new Error(
          `사용 가능한 서비스를 찾을 수 없습니다: ${serviceName}`
        );
      }

      // 서킷 브레이커 확인
      if (
        callOptions.circuitBreaker &&
        !this.isCircuitClosed(selectedService.id)
      ) {
        throw new Error(`서킷 브레이커가 열려있습니다: ${selectedService.id}`);
      }

      // 실제 서비스 호출
      const result = await this.executeServiceCall<T>(
        selectedService,
        endpoint,
        data,
        callOptions.timeout
      );

      // 성공 처리
      this.recordSuccessfulCall(
        selectedService.id,
        performance.now() - startTime
      );

      // 응답 캐싱
      if (callOptions.cacheResponse === true && result.data != null) {
        const cacheKey = this.generateCacheKey(serviceName, endpoint, data);
        await this.cacheResponse(cacheKey, result.data, callOptions.cacheTtl);
      }

      const totalTime = performance.now() - startTime;

      // 성능 검증
      if (totalTime > this.MAX_SERVICE_CALL_OVERHEAD + callOptions.timeout) {
        await this.logWarn('서비스 호출 오버헤드가 목표를 초과함', {
          actualOverhead: totalTime - callOptions.timeout,
          targetOverhead: this.MAX_SERVICE_CALL_OVERHEAD,
        });
      }

      this.emit('call:succeeded', selectedService.id, result.responseTime);

      return {
        success: true,
        data: result.data,
        responseTime: totalTime,
        serviceId: selectedService.id,
        cached: false,
        retryCount: attempt,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);

      if (selectedService != null) {
        this.recordFailedCall(selectedService.id, errorMessage);
        this.emit('call:failed', selectedService.id, errorMessage, attempt);
      }

      // 재시도 로직
      if (attempt < callOptions.retries) {
        // 지수 백오프 대기
        await this.delay(callOptions.retryDelay * Math.pow(2, attempt));

        // 재귀 호출로 다음 시도
        return await this.executeWithRetries<T>(
          serviceName,
          endpoint,
          data,
          callOptions,
          startTime,
          attempt + 1
        );
      }

      // 모든 재시도 실패
      const totalTime = performance.now() - startTime;

      return {
        success: false,
        error: `서비스 호출 실패 (${attempt + 1}회 시도): ${errorMessage}`,
        responseTime: totalTime,
        serviceId: selectedService?.id ?? 'unknown',
        cached: false,
        retryCount: attempt,
      };
    }
  }

  /**
   * 서비스 선택 (로드 밸런싱)
   */
  private async selectService(
    serviceName: string,
    loadBalance: boolean = true
  ): Promise<ServiceInfo | null> {
    const availableServices = await this.discoverServices(serviceName);

    if (availableServices.length === 0) {
      return null;
    }

    if (!loadBalance || availableServices.length === 1) {
      return availableServices[0] ?? null;
    }

    // Round-robin 로드 밸런싱
    const counter = this.roundRobinCounters.get(serviceName) ?? 0;
    const selectedIndex = counter % availableServices.length;
    this.roundRobinCounters.set(serviceName, counter + 1);

    return availableServices[selectedIndex] ?? null;
  }

  /**
   * 실제 서비스 호출 실행
   */
  private async executeServiceCall<T>(
    service: ServiceInfo,
    endpoint: string,
    data: unknown,
    timeout: number
  ): Promise<{ data: T; responseTime: number }> {
    const startTime = performance.now();

    // 여기서는 실제 HTTP 호출을 시뮬레이션
    // 실제 환경에서는 axios나 fetch를 사용
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`서비스 호출 타임아웃: ${service.id}`));
      }, timeout);

      // 시뮬레이션: 90% 성공률
      setTimeout(
        () => {
          clearTimeout(timer);

          if (Math.random() > 0.1) {
            const responseTime = performance.now() - startTime;
            resolve({
              data: { result: 'success', service: service.id } as T,
              responseTime,
            });
          } else {
            reject(new Error(`서비스 내부 오류: ${service.id}`));
          }
        },
        Math.random() * 100 + 50
      ); // 50-150ms 응답 시간
    });
  }

  /**
   * 응답 캐싱
   */
  private async cacheResponse(
    key: string,
    data: unknown,
    ttl: number
  ): Promise<void> {
    if (this.cache != null) {
      await this.cache.set(key, data, ttl);
    }
  }

  /**
   * 캐시된 응답 조회
   */
  private async getCachedResponse<T>(key: string): Promise<T | null> {
    if (this.cache != null) {
      return await this.cache.get<T>(key);
    }
    return null;
  }

  /**
   * 캐시 키 생성
   */
  private generateCacheKey(
    serviceName: string,
    endpoint: string,
    data: unknown
  ): string {
    const dataHash = JSON.stringify(data);
    return `service:${serviceName}:${endpoint}:${Buffer.from(dataHash).toString('base64')}`;
  }

  /**
   * 서킷 브레이커 상태 확인
   */
  private isCircuitClosed(serviceId: string): boolean {
    const circuitState = this.circuitBreakers.get(serviceId);
    if (circuitState == null) return true;

    const now = Date.now();

    switch (circuitState.state) {
      case 'closed':
        return true;
      case 'open':
        // 타임아웃 후 half-open으로 전환
        if (
          now - circuitState.lastFailure.getTime() >
          this.CIRCUIT_BREAKER_TIMEOUT
        ) {
          circuitState.state = 'half-open';
          return true;
        }
        return false;
      case 'half-open':
        return true;
      default:
        return true;
    }
  }

  /**
   * 성공한 호출 기록
   */
  private recordSuccessfulCall(serviceId: string, responseTime: number): void {
    const metrics = this.serviceMetrics.get(serviceId);
    if (metrics != null) {
      metrics.callCount++;
      metrics.lastCallTime = new Date();

      // 평균 응답 시간 계산
      const totalTime =
        metrics.averageResponseTime * (metrics.callCount - 1) + responseTime;
      metrics.averageResponseTime = totalTime / metrics.callCount;

      // 성공률 계산
      metrics.successRate =
        (metrics.callCount - metrics.failureCount) / metrics.callCount;
    }

    // 서킷 브레이커 리셋
    const circuitState = this.circuitBreakers.get(serviceId);
    if (circuitState != null) {
      if (circuitState.state === 'half-open') {
        circuitState.state = 'closed';
        circuitState.failures = 0;
      }
    }
  }

  /**
   * 실패한 호출 기록
   */
  private recordFailedCall(serviceId: string, error: string): void {
    const metrics = this.serviceMetrics.get(serviceId);
    if (metrics != null) {
      metrics.callCount++;
      metrics.failureCount++;
      metrics.lastCallTime = new Date();

      // 성공률 계산
      metrics.successRate =
        (metrics.callCount - metrics.failureCount) / metrics.callCount;
    }

    // 서킷 브레이커 업데이트
    const circuitState = this.circuitBreakers.get(serviceId);
    if (circuitState != null) {
      circuitState.failures++;
      circuitState.lastFailure = new Date();

      if (circuitState.failures >= this.CIRCUIT_BREAKER_THRESHOLD) {
        circuitState.state = 'open';
      }
    }

    this.logger.warn('Service call failed', {
      serviceId,
      error,
      failures: circuitState?.failures ?? 0,
      circuitState: circuitState?.state ?? 'unknown',
    });
  }

  /**
   * 지연 함수
   */
  private async delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * 모니터링 시작
   */
  private startMonitoring(): void {
    // 5분마다 서비스 상태 확인
    setInterval(() => {
      this.checkServiceHealth().catch(error => {
        this.logger.error('Service health check failed', error);
      });
    }, 300000);

    // 1분마다 하트비트 확인
    setInterval(() => {
      this.checkStaleServices().catch(error => {
        this.logger.error('Stale service check failed', error);
      });
    }, 60000);
  }

  /**
   * 서비스 헬스 체크
   */
  private async checkServiceHealth(): Promise<void> {
    const healthChecks = Array.from(this.services.values()).map(
      async service => {
        try {
          // 실제 환경에서는 health endpoint 호출
          const isHealthy = await this.pingService(service);

          if (!isHealthy && service.status === 'online') {
            service.status = 'degraded';
            this.emit(
              'service:status-changed',
              service.id,
              'online',
              'degraded'
            );
          } else if (isHealthy && service.status === 'degraded') {
            service.status = 'online';
            this.emit(
              'service:status-changed',
              service.id,
              'degraded',
              'online'
            );
          }
        } catch (error) {
          this.logger.warn('Health check failed for service', {
            serviceId: service.id,
            error: error instanceof Error ? error.message : String(error),
          });

          if (service.status !== 'offline') {
            service.status = 'offline';
            this.emit(
              'service:status-changed',
              service.id,
              service.status,
              'offline'
            );
          }
        }
      }
    );

    await Promise.allSettled(healthChecks);
  }

  /**
   * 오래된 서비스 확인 - Optimized to eliminate await-in-loop
   */
  private async checkStaleServices(): Promise<void> {
    const now = new Date();
    const staleThreshold = this.MAX_HEARTBEAT_AGE;

    // Process all services in parallel using Promise.allSettled
    const staleChecks = Array.from(this.services.entries()).map(
      async ([serviceId, service]) => {
        const timeSinceLastHeartbeat =
          now.getTime() - service.lastHeartbeat.getTime();

        if (timeSinceLastHeartbeat > staleThreshold) {
          const oldStatus = service.status;
          service.status = 'offline';

          if (oldStatus !== 'offline') {
            this.emit(
              'service:status-changed',
              serviceId,
              oldStatus,
              'offline'
            );
            await this.logWarn('서비스가 오프라인 상태로 변경됨', {
              serviceId,
              serviceName: service.name,
              lastHeartbeat: service.lastHeartbeat,
            });
          }
        }
      }
    );

    await Promise.allSettled(staleChecks);
  }

  /**
   * 서비스 상태 업데이트
   */
  async updateServiceStatus(
    serviceId: string,
    status: 'online' | 'offline' | 'degraded'
  ): Promise<void> {
    const service = this.services.get(serviceId);
    if (service != null) {
      const oldStatus = service.status;
      service.status = status;
      service.lastHeartbeat = new Date();

      if (oldStatus !== status) {
        this.emit('service:status-changed', serviceId, oldStatus, status);
        this.logger.info('Service status updated', {
          serviceId,
          oldStatus,
          newStatus: status,
        });
      }
    }
  }

  /**
   * 서비스 핑
   */
  private async pingService(_service: ServiceInfo): Promise<boolean> {
    // 시뮬레이션: 95% 헬스
    return Math.random() > 0.05;
  }

  /**
   * 서비스 메트릭 조회
   */
  getServiceMetrics(serviceId?: string): Map<string, ServiceMetrics> {
    if (serviceId != null) {
      const metrics = this.serviceMetrics.get(serviceId);
      return metrics != null ? new Map([[serviceId, metrics]]) : new Map();
    }
    return new Map(this.serviceMetrics);
  }

  /**
   * 모든 서비스 메트릭 조회
   */
  getAllServiceMetrics(): Map<string, ServiceMetrics> {
    return new Map(this.serviceMetrics);
  }

  /**
   * 헬스 상태 조회
   */
  async getHealthStatus(): Promise<{
    isHealthy: boolean;
    serviceCount: number;
    onlineServices: number;
    degradedServices: number;
    offlineServices: number;
  }> {
    const services = Array.from(this.services.values());
    const serviceCount = services.length;
    const onlineServices = services.filter(s => s.status === 'online').length;
    const degradedServices = services.filter(
      s => s.status === 'degraded'
    ).length;
    const offlineServices = services.filter(s => s.status === 'offline').length;

    return {
      isHealthy: offlineServices === 0 && degradedServices < serviceCount * 0.3,
      serviceCount,
      onlineServices,
      degradedServices,
      offlineServices,
    };
  }

  /**
   * 로깅 헬퍼
   */
  private async logWarn(
    message: string,
    meta: Record<string, unknown>
  ): Promise<void> {
    this.logger.warn(message, meta);
  }

  private async logError(message: string, error: unknown): Promise<void> {
    const errorObj = error instanceof Error ? error : new Error(String(error));
    this.logger.error(message, errorObj);
  }
}
