/**
 * 성능 모니터링 서비스
 * 실시간 성능 추적, SLA 모니터링, 경고 시스템
 *
 * 기능:
 * - 실시간 성능 메트릭 수집 (≤5ms 오버헤드)
 * - SLA 모니터링 및 임계값 관리
 * - 에러 추적 및 분류
 * - 리소스 사용량 모니터링
 * - 자동 경고 시스템
 * - 히스토리 데이터 집계 및 보고
 */

import { EventEmitter } from 'events';
import { typedLogger } from '../utils/logger.js';
import type {
  IPerformanceMetric,
  ISLAConfig,
  IAggregatedMetrics,
  ISLABreach,
  IAlertConfig,
} from './contracts/IPerformanceMonitoringService.js';

/**
 * 성능 메트릭 인터페이스
 */
export interface PerformanceMetric {
  timestamp: number;
  endpoint?: string;
  method?: string;
  responseTime: number;
  statusCode?: number;
  memoryUsage?: number;
  cpuUsage?: number;
  errorType?: string;
  userAgent?: string;
  userId?: string;
  requestId?: string;
}

/**
 * SLA 설정 인터페이스 (사용하지 않음 - 주석 처리)
 */
// export interface SLAConfig {
//   // 가용성 목표 (99.9% = 0.999)
//   availabilityTarget: number;
//   // 응답 시간 목표 (ms)
//   responseTimeTarget: number;
//   // 에러율 임계값 (1% = 0.01)
//   errorRateThreshold: number;
//   // 처리량 최소값 (requests/minute)
//   throughputMinimum: number;
//   // 메모리 사용량 임계값 (MB)
//   memoryThreshold: number;
//   // CPU 사용량 임계값 (0-1)
//   cpuThreshold: number;
// }

/**
 * 집계된 메트릭 인터페이스
 */
export interface AggregatedMetrics {
  timeWindow: string; // '1m', '5m', '1h', '1d'
  startTime: number;
  endTime: number;

  // 성능 메트릭
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  averageResponseTime: number;
  medianResponseTime: number;
  p95ResponseTime: number;
  p99ResponseTime: number;

  // 에러 메트릭
  errorRate: number;
  errorsByType: Record<string, number>;
  errorsByEndpoint: Record<string, number>;

  // 리소스 메트릭
  averageMemoryUsage: number;
  peakMemoryUsage: number;
  averageCpuUsage: number;
  peakCpuUsage: number;

  // 처리량 메트릭
  requestsPerMinute: number;
  requestsPerSecond: number;

  // SLA 메트릭
  availabilityPercentage: number;
  slaBreaches: ISLABreach[];
}

/**
 * SLA 위반 정보
 */
export interface SLABreach {
  type:
    | 'AVAILABILITY'
    | 'RESPONSE_TIME'
    | 'ERROR_RATE'
    | 'THROUGHPUT'
    | 'MEMORY'
    | 'CPU';
  timestamp: number;
  value: number;
  threshold: number;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  duration?: number;
  recovered?: boolean;
  recoveredAt?: number;
}

/**
 * 경고 설정
 */
export interface AlertConfig {
  enabled: boolean;
  channels: ('LOG' | 'WEBHOOK' | 'EMAIL')[];
  severityThreshold: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  webhookUrl?: string;
  emailRecipients?: string[];
  cooldownPeriod: number; // seconds
}

/**
 * 순환 버퍼 클래스 (메모리 효율적인 메트릭 저장)
 */
class CircularBuffer<T> {
  private buffer: (T | undefined)[];
  private readonly size: number;
  private index: number = 0;
  private count: number = 0;

  constructor(size: Readonly<number>) {
    this.size = size;
    this.buffer = new Array(size);
  }

  push(item: Readonly<T>): void {
    this.buffer[this.index] = item;
    this.index = (this.index + 1) % this.size;
    this.count = Math.min(this.count + 1, this.size);
  }

  getAll(): T[] {
    if (this.count === 0) return [];

    const result: T[] = [];
    const start = this.count < this.size ? 0 : this.index;

    for (let i = 0; i < this.count; i++) {
      const idx = (start + i) % this.size;
      const item = this.buffer[idx];
      if (item !== undefined) {
        result.push(item);
      }
    }

    return result;
  }

  getRecent(count: Readonly<number>): T[] {
    const all = this.getAll();
    return all.slice(-count);
  }

  clear(): void {
    this.index = 0;
    this.count = 0;
  }

  get length(): number {
    return this.count;
  }
}

/**
 * 슬라이딩 윈도우 계산기
 */
class SlidingWindow {
  private readonly metrics: CircularBuffer<IPerformanceMetric>;
  private readonly windowSize: number; // milliseconds

  constructor(windowSize: number, maxItems: number = 10000) {
    this.windowSize = windowSize;
    this.metrics = new CircularBuffer<IPerformanceMetric>(maxItems);
  }

  add(metric: Readonly<IPerformanceMetric>): void {
    this.metrics.push(metric);
  }

  getMetricsInWindow(): IPerformanceMetric[] {
    const now = Date.now();
    const cutoff = now - this.windowSize;

    return this.metrics.getAll().filter(metric => metric.timestamp >= cutoff);
  }

  clear(): void {
    this.metrics.clear();
  }
}

/**
 * 성능 모니터링 서비스
 */
export class PerformanceMonitoringService extends EventEmitter {
  private static instance: PerformanceMonitoringService;

  // 슬라이딩 윈도우들
  private readonly oneMinuteWindow: SlidingWindow;
  private readonly fiveMinuteWindow: SlidingWindow;
  private readonly oneHourWindow: SlidingWindow;
  private readonly oneDayWindow: SlidingWindow;

  // SLA 설정
  private slaConfig: ISLAConfig;
  private alertConfig: IAlertConfig;

  // 활성 SLA 위반 추적
  private readonly activeBreachers: Map<string, ISLABreach> = new Map();
  private readonly lastAlertTime: Map<string, number> = new Map();

  // 히스토리 데이터 (메모리 제한을 위해 제한된 크기)
  private readonly dailyAggregates: CircularBuffer<IAggregatedMetrics>;
  private readonly hourlyAggregates: CircularBuffer<IAggregatedMetrics>;

  // 시스템 리소스 모니터링
  private resourceMonitor: NodeJS.Timeout | null = null;
  private readonly startTime: number = Date.now();

  private constructor() {
    super();

    // 슬라이딩 윈도우 초기화
    this.oneMinuteWindow = new SlidingWindow(60 * 1000, 1000); // 1분, 최대 1000개
    this.fiveMinuteWindow = new SlidingWindow(5 * 60 * 1000, 5000); // 5분, 최대 5000개
    this.oneHourWindow = new SlidingWindow(60 * 60 * 1000, 10000); // 1시간, 최대 10000개
    this.oneDayWindow = new SlidingWindow(24 * 60 * 60 * 1000, 50000); // 1일, 최대 50000개

    // 히스토리 데이터 버퍼
    this.dailyAggregates = new CircularBuffer<IAggregatedMetrics>(90); // 90일
    this.hourlyAggregates = new CircularBuffer<IAggregatedMetrics>(24 * 7); // 7일 * 24시간

    // 기본 SLA 설정
    this.slaConfig = {
      availabilityTarget: 0.999, // 99.9%
      responseTimeTarget: 500, // 500ms
      errorRateThreshold: 0.01, // 1%
      throughputMinimum: 60, // 60 requests/minute
      memoryThreshold: 512, // 512MB
      cpuThreshold: 0.8, // 80%
    };

    // 기본 경고 설정
    this.alertConfig = {
      enabled: true,
      channels: ['LOG'],
      severityThreshold: 'MEDIUM',
      cooldownPeriod: 300, // 5분
    };

    this.initializeResourceMonitoring();
    this.startAggregationScheduler();

    typedLogger.info('PerformanceMonitoringService 초기화 완료', {
      slaConfig: this.slaConfig,
      alertConfig: this.alertConfig,
    });
  }

  /**
   * 싱글톤 인스턴스 반환
   */
  public static getInstance(): PerformanceMonitoringService {
    if (PerformanceMonitoringService.instance == null) {
      PerformanceMonitoringService.instance =
        new PerformanceMonitoringService();
    }
    return PerformanceMonitoringService.instance;
  }

  /**
   * 성능 메트릭 기록 (≤5ms 오버헤드 목표)
   */
  public recordMetric(metric: Readonly<IPerformanceMetric>): void {
    const startTime = process.hrtime.bigint();

    try {
      // 타임스탬프가 없으면 현재 시간 사용
      const metricWithTimestamp = {
        ...metric,
        timestamp: metric.timestamp ?? Date.now(),
      };

      // 모든 윈도우에 추가
      this.oneMinuteWindow.add(metricWithTimestamp);
      this.fiveMinuteWindow.add(metricWithTimestamp);
      this.oneHourWindow.add(metricWithTimestamp);
      this.oneDayWindow.add(metricWithTimestamp);

      // 실시간 SLA 모니터링
      this.checkSLABreaches(metricWithTimestamp);

      // 이벤트 방출 (비동기 처리를 위해)
      this.emit('metricRecorded', metricWithTimestamp);
    } catch (error: unknown) {
      const errorObj =
        error instanceof Error ? error : new Error(String(error));
      typedLogger.error('성능 메트릭 기록 실패', { error: errorObj, metric });
    }

    // 성능 측정
    const endTime = process.hrtime.bigint();
    const durationNs = Number(endTime - startTime);
    const durationMs = durationNs / 1_000_000;

    // 5ms 임계값 초과 시 경고
    if (durationMs > 5) {
      typedLogger.warn('성능 모니터링 오버헤드 초과', {
        duration: `${durationMs.toFixed(2)}ms`,
        threshold: '5ms',
      });
    }
  }

  /**
   * HTTP 요청 메트릭 기록
   */
  public recordHttpMetric(
    endpoint: string,
    method: string,
    statusCode: number,
    responseTime: number,
    options?: {
      requestId?: string;
      userId?: string;
      userAgent?: string;
    }
  ): void {
    // exactOptionalPropertyTypes 준수: undefined인 경우 속성을 제외
    const baseMetric: IPerformanceMetric = {
      timestamp: Date.now(),
      endpoint,
      method,
      statusCode,
      responseTime,
    };

    // 선택적 속성들을 조건부로 추가
    if (options?.requestId !== undefined) {
      baseMetric.requestId = options.requestId;
    }
    if (options?.userId !== undefined) {
      baseMetric.userId = options.userId;
    }
    if (options?.userAgent !== undefined) {
      baseMetric.userAgent = options.userAgent;
    }

    // 에러 타입 처리
    if (statusCode >= 400) {
      baseMetric.errorType = this.categorizeHttpError(statusCode);
    }

    this.recordMetric(baseMetric);
  }

  /**
   * 에러 기록
   */
  public recordError(
    error: Error,
    context?: {
      endpoint?: string;
      method?: string;
      requestId?: string;
      userId?: string;
    }
  ): void {
    const baseMetric: IPerformanceMetric = {
      timestamp: Date.now(),
      responseTime: 0,
      statusCode: 500,
      errorType: this.categorizeError(error),
    };

    // context가 있는 경우에만 속성 추가
    if (context) {
      if (context.endpoint !== undefined) {
        baseMetric.endpoint = context.endpoint;
      }
      if (context.method !== undefined) {
        baseMetric.method = context.method;
      }
      if (context.requestId !== undefined) {
        baseMetric.requestId = context.requestId;
      }
      if (context.userId !== undefined) {
        baseMetric.userId = context.userId;
      }
    }

    this.recordMetric(baseMetric);
  }

  /**
   * 집계된 메트릭 반환
   */
  public getAggregatedMetrics(
    window: '1m' | '5m' | '1h' | '1d'
  ): IAggregatedMetrics {
    const metrics = this.getMetricsForWindow(window);
    return this.aggregateMetrics(metrics, window);
  }

  /**
   * SLA 위반 현황 반환
   */
  public getSLABreaches(): ISLABreach[] {
    return Array.from(this.activeBreachers.values());
  }

  /**
   * SLA 설정 업데이트
   */
  public updateSLAConfig(config: Readonly<Partial<ISLAConfig>>): void {
    this.slaConfig = { ...this.slaConfig, ...config };
    typedLogger.info('SLA 설정 업데이트', { slaConfig: this.slaConfig });
    this.emit('slaConfigUpdated', this.slaConfig);
  }

  /**
   * 경고 설정 업데이트
   */
  public updateAlertConfig(config: Readonly<Partial<IAlertConfig>>): void {
    this.alertConfig = { ...this.alertConfig, ...config };
    typedLogger.info('경고 설정 업데이트', { alertConfig: this.alertConfig });
    this.emit('alertConfigUpdated', this.alertConfig);
  }

  /**
   * 현재 시스템 상태 반환
   */
  public getSystemStatus(): {
    status: 'HEALTHY' | 'DEGRADED' | 'CRITICAL';
    uptime: number;
    activeBreaches: number;
    lastUpdateTime: number;
    metrics: IAggregatedMetrics;
  } {
    const metrics = this.getAggregatedMetrics('5m');
    const activeBreaches = this.getSLABreaches();

    let status: 'HEALTHY' | 'DEGRADED' | 'CRITICAL' = 'HEALTHY';

    if (activeBreaches.length > 0) {
      const hasCritical = activeBreaches.some(b => b.severity === 'CRITICAL');
      const hasHigh = activeBreaches.some(b => b.severity === 'HIGH');

      if (hasCritical) {
        status = 'CRITICAL';
      } else if (hasHigh || activeBreaches.length >= 3) {
        status = 'DEGRADED';
      }
    }

    return {
      status,
      uptime: Date.now() - this.startTime,
      activeBreaches: activeBreaches.length,
      lastUpdateTime: Date.now(),
      metrics,
    };
  }

  /**
   * 히스토리 데이터 반환
   */
  public getHistoricalData(
    type: 'hourly' | 'daily',
    count?: number
  ): IAggregatedMetrics[] {
    const buffer =
      type === 'hourly' ? this.hourlyAggregates : this.dailyAggregates;
    return count != null && count > 0
      ? buffer.getRecent(count)
      : buffer.getAll();
  }

  /**
   * 대시보드 데이터 반환
   */
  public getDashboardData(): {
    currentStatus: ReturnType<PerformanceMonitoringService['getSystemStatus']>;
    metrics: {
      oneMinute: IAggregatedMetrics;
      fiveMinute: IAggregatedMetrics;
      oneHour: IAggregatedMetrics;
      oneDay: IAggregatedMetrics;
    };
    trends: {
      hourly: IAggregatedMetrics[];
      daily: IAggregatedMetrics[];
    };
    topErrors: Array<{ type: string; count: number; percentage: number }>;
    slowestEndpoints: Array<{
      endpoint: string;
      avgResponseTime: number;
      count: number;
    }>;
  } {
    const currentStatus = this.getSystemStatus();
    const oneDayMetrics = this.getAggregatedMetrics('1d');

    // 최다 에러 유형
    const topErrors = Object.entries(oneDayMetrics.errorsByType)
      .map(([type, count]) => ({
        type,
        count,
        percentage: (count / oneDayMetrics.totalRequests) * 100,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // 느린 엔드포인트 분석
    const slowestEndpoints = this.analyzeSlowEndpoints();

    return {
      currentStatus,
      metrics: {
        oneMinute: this.getAggregatedMetrics('1m'),
        fiveMinute: this.getAggregatedMetrics('5m'),
        oneHour: this.getAggregatedMetrics('1h'),
        oneDay: oneDayMetrics,
      },
      trends: {
        hourly: this.getHistoricalData('hourly', 24),
        daily: this.getHistoricalData('daily', 30),
      },
      topErrors,
      slowestEndpoints,
    };
  }

  /**
   * 서비스 정리
   */
  public cleanup(): void {
    if (this.resourceMonitor) {
      clearInterval(this.resourceMonitor);
      this.resourceMonitor = null;
    }

    this.oneMinuteWindow.clear();
    this.fiveMinuteWindow.clear();
    this.oneHourWindow.clear();
    this.oneDayWindow.clear();

    this.activeBreachers.clear();
    this.lastAlertTime.clear();

    this.removeAllListeners();

    typedLogger.info('PerformanceMonitoringService 정리 완료');
  }

  /**
   * 특정 윈도우의 메트릭 반환
   */
  private getMetricsForWindow(
    window: '1m' | '5m' | '1h' | '1d'
  ): IPerformanceMetric[] {
    switch (window) {
      case '1m':
        return this.oneMinuteWindow.getMetricsInWindow();
      case '5m':
        return this.fiveMinuteWindow.getMetricsInWindow();
      case '1h':
        return this.oneHourWindow.getMetricsInWindow();
      case '1d':
        return this.oneDayWindow.getMetricsInWindow();
      default:
        return [];
    }
  }

  /**
   * 메트릭 집계
   */
  private aggregateMetrics(
    metrics: IPerformanceMetric[],
    window: string
  ): IAggregatedMetrics {
    if (metrics.length === 0) {
      return this.createEmptyAggregatedMetrics(window);
    }

    const now = Date.now();
    const windowMs = this.getWindowMs(window);
    const startTime = now - windowMs;

    // 기본 통계 계산
    const totalRequests = metrics.length;
    const successfulRequests = metrics.filter(
      m => m.statusCode == null || m.statusCode < 400
    ).length;
    const failedRequests = totalRequests - successfulRequests;

    // 응답 시간 통계
    const responseTimes = metrics
      .map(m => m.responseTime)
      .sort((a, b) => a - b);
    const averageResponseTime =
      responseTimes.reduce((sum, time) => sum + time, 0) / totalRequests;
    const medianResponseTime = this.calculatePercentile(responseTimes, 50);
    const p95ResponseTime = this.calculatePercentile(responseTimes, 95);
    const p99ResponseTime = this.calculatePercentile(responseTimes, 99);

    // 에러 분석
    const errorsByType: Record<string, number> = {};
    const errorsByEndpoint: Record<string, number> = {};

    metrics
      .filter(m => m.errorType != null)
      .forEach(m => {
        if (m.errorType != null) {
          errorsByType[m.errorType] = (errorsByType[m.errorType] ?? 0) + 1;
        }
        if (m.endpoint != null && m.errorType != null) {
          errorsByEndpoint[m.endpoint] =
            (errorsByEndpoint[m.endpoint] ?? 0) + 1;
        }
      });

    // 리소스 사용량
    const memoryMetrics = metrics
      .filter(m => m.memoryUsage !== undefined)
      .map(m => m.memoryUsage!);
    const cpuMetrics = metrics
      .filter(m => m.cpuUsage !== undefined)
      .map(m => m.cpuUsage!);

    const averageMemoryUsage =
      memoryMetrics.length > 0
        ? memoryMetrics.reduce((sum, mem) => sum + mem, 0) /
          memoryMetrics.length
        : 0;
    const peakMemoryUsage =
      memoryMetrics.length > 0 ? Math.max(...memoryMetrics) : 0;

    const averageCpuUsage =
      cpuMetrics.length > 0
        ? cpuMetrics.reduce((sum, cpu) => sum + cpu, 0) / cpuMetrics.length
        : 0;
    const peakCpuUsage = cpuMetrics.length > 0 ? Math.max(...cpuMetrics) : 0;

    // 처리량 계산
    const windowMinutes = windowMs / (60 * 1000);
    const windowSeconds = windowMs / 1000;
    const requestsPerMinute = totalRequests / windowMinutes;
    const requestsPerSecond = totalRequests / windowSeconds;

    // 가용성 계산
    const availabilityPercentage =
      totalRequests > 0 ? successfulRequests / totalRequests : 1;

    // 활성 SLA 위반
    const slaBreaches = Array.from(this.activeBreachers.values());

    return {
      timeWindow: window,
      startTime,
      endTime: now,
      totalRequests,
      successfulRequests,
      failedRequests,
      averageResponseTime,
      medianResponseTime,
      p95ResponseTime,
      p99ResponseTime,
      errorRate: totalRequests > 0 ? failedRequests / totalRequests : 0,
      errorsByType,
      errorsByEndpoint,
      averageMemoryUsage,
      peakMemoryUsage,
      averageCpuUsage,
      peakCpuUsage,
      requestsPerMinute,
      requestsPerSecond,
      availabilityPercentage,
      slaBreaches,
    };
  }

  /**
   * SLA 위반 확인
   */
  private checkSLABreaches(metric: Readonly<IPerformanceMetric>): void {
    const checks = [
      this.checkResponseTimeBreach(metric),
      this.checkErrorRateBreach(),
      this.checkMemoryBreach(metric),
      this.checkCpuBreach(metric),
    ];

    checks.forEach(breach => {
      if (breach != null) {
        this.handleSLABreach(breach);
      }
    });
  }

  /**
   * 응답 시간 SLA 위반 확인
   */
  private checkResponseTimeBreach(
    metric: IPerformanceMetric
  ): ISLABreach | null {
    if (metric.responseTime > this.slaConfig.responseTimeTarget) {
      const severity = this.calculateSeverity(
        'RESPONSE_TIME',
        metric.responseTime,
        this.slaConfig.responseTimeTarget
      );

      return {
        type: 'RESPONSE_TIME',
        timestamp: metric.timestamp,
        value: metric.responseTime,
        threshold: this.slaConfig.responseTimeTarget,
        severity,
      };
    }
    return null;
  }

  /**
   * 에러율 SLA 위반 확인
   */
  private checkErrorRateBreach(): ISLABreach | null {
    const fiveMinuteMetrics = this.getAggregatedMetrics('5m');

    if (fiveMinuteMetrics.errorRate > this.slaConfig.errorRateThreshold) {
      const severity = this.calculateSeverity(
        'ERROR_RATE',
        fiveMinuteMetrics.errorRate,
        this.slaConfig.errorRateThreshold
      );

      return {
        type: 'ERROR_RATE',
        timestamp: Date.now(),
        value: fiveMinuteMetrics.errorRate,
        threshold: this.slaConfig.errorRateThreshold,
        severity,
      };
    }
    return null;
  }

  /**
   * 메모리 SLA 위반 확인
   */
  private checkMemoryBreach(
    metric: Readonly<IPerformanceMetric>
  ): ISLABreach | null {
    if (
      metric.memoryUsage != null &&
      metric.memoryUsage > this.slaConfig.memoryThreshold
    ) {
      const severity = this.calculateSeverity(
        'MEMORY',
        metric.memoryUsage,
        this.slaConfig.memoryThreshold
      );

      return {
        type: 'MEMORY',
        timestamp: metric.timestamp,
        value: metric.memoryUsage,
        threshold: this.slaConfig.memoryThreshold,
        severity,
      };
    }
    return null;
  }

  /**
   * CPU SLA 위반 확인
   */
  private checkCpuBreach(
    metric: Readonly<IPerformanceMetric>
  ): ISLABreach | null {
    if (
      metric.cpuUsage != null &&
      metric.cpuUsage > this.slaConfig.cpuThreshold
    ) {
      const severity = this.calculateSeverity(
        'CPU',
        metric.cpuUsage,
        this.slaConfig.cpuThreshold
      );

      return {
        type: 'CPU',
        timestamp: metric.timestamp,
        value: metric.cpuUsage,
        threshold: this.slaConfig.cpuThreshold,
        severity,
      };
    }
    return null;
  }

  /**
   * SLA 위반 처리
   */
  private handleSLABreach(breach: Readonly<ISLABreach>): void {
    const breachKey = `${breach.type}_${Math.floor(breach.timestamp / 60000)}`; // 1분 단위로 그룹화

    // 기존 위반이 있는지 확인
    const existingBreach = this.activeBreachers.get(breachKey);

    if (existingBreach != null) {
      // 기존 위반 업데이트
      existingBreach.duration = breach.timestamp - existingBreach.timestamp;
      if (breach.severity > existingBreach.severity) {
        existingBreach.severity = breach.severity;
      }
    } else {
      // 새로운 위반 추가
      this.activeBreachers.set(breachKey, breach);

      // 경고 전송
      this.sendAlert(breach);

      // 이벤트 방출
      this.emit('slaBreached', breach);
    }
  }

  /**
   * 경고 전송
   */
  private sendAlert(breach: Readonly<ISLABreach>): void {
    if (this.alertConfig.enabled !== true) {
      return;
    }

    // 심각도 필터링
    if (!this.shouldSendAlert(breach.severity)) {
      return;
    }

    // 쿨다운 확인
    const alertKey = `${breach.type}_${breach.severity}`;
    const lastAlert = this.lastAlertTime.get(alertKey) ?? 0;
    const now = Date.now();

    if (now - lastAlert < this.alertConfig.cooldownPeriod * 1000) {
      return; // 쿨다운 중
    }

    // 경고 전송
    this.alertConfig.channels.forEach(channel => {
      switch (channel) {
        case 'LOG':
          this.sendLogAlert(breach);
          break;
        case 'WEBHOOK':
          this.sendWebhookAlert(breach);
          break;
        case 'EMAIL':
          this.sendEmailAlert(breach);
          break;
      }
    });

    this.lastAlertTime.set(alertKey, now);
  }

  /**
   * 로그 경고 전송
   */
  private sendLogAlert(breach: Readonly<ISLABreach>): void {
    const message = `SLA 위반 발생: ${breach.type}`;
    const meta = {
      breach,
      threshold: breach.threshold,
      value: breach.value,
      severity: breach.severity,
    };

    switch (breach.severity) {
      case 'CRITICAL':
        typedLogger.error(message, meta);
        break;
      case 'HIGH':
        typedLogger.error(message, meta);
        break;
      case 'MEDIUM':
        typedLogger.warn(message, meta);
        break;
      case 'LOW':
        typedLogger.info(message, meta);
        break;
    }
  }

  /**
   * 웹훅 경고 전송
   */
  private async sendWebhookAlert(breach: Readonly<ISLABreach>): Promise<void> {
    if (this.alertConfig.webhookUrl == null) {
      return;
    }

    try {
      const payload = {
        type: 'SLA_BREACH',
        breach,
        timestamp: Date.now(),
        service: 'TruthLens',
      };

      // 실제 구현에서는 fetch 또는 axios 사용
      typedLogger.info('웹훅 경고 전송', {
        url: this.alertConfig.webhookUrl,
        payload,
      });
    } catch (error: unknown) {
      const errorObj =
        error instanceof Error ? error : new Error(String(error));
      typedLogger.error('웹훅 경고 전송 실패', { error: errorObj, breach });
    }
  }

  /**
   * 이메일 경고 전송
   */
  private async sendEmailAlert(breach: Readonly<ISLABreach>): Promise<void> {
    if (
      this.alertConfig.emailRecipients == null ||
      this.alertConfig.emailRecipients.length === 0
    ) {
      return;
    }

    try {
      // 실제 구현에서는 이메일 서비스 사용
      typedLogger.info('이메일 경고 전송', {
        recipients: this.alertConfig.emailRecipients,
        breach,
      });
    } catch (error: unknown) {
      const errorObj =
        error instanceof Error ? error : new Error(String(error));
      typedLogger.error('이메일 경고 전송 실패', { error: errorObj, breach });
    }
  }

  /**
   * 경고 전송 여부 결정
   */
  private shouldSendAlert(severity: Readonly<ISLABreach['severity']>): boolean {
    const severityLevels = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
    const thresholdIndex = severityLevels.indexOf(
      this.alertConfig.severityThreshold
    );
    const breachIndex = severityLevels.indexOf(severity);

    return breachIndex >= thresholdIndex;
  }

  /**
   * 심각도 계산
   */
  private calculateSeverity(
    type: ISLABreach['type'],
    value: number,
    threshold: number
  ): ISLABreach['severity'] {
    const ratio = value / threshold;

    switch (type) {
      case 'RESPONSE_TIME':
        if (ratio >= 5) return 'CRITICAL';
        if (ratio >= 3) return 'HIGH';
        if (ratio >= 2) return 'MEDIUM';
        return 'LOW';

      case 'ERROR_RATE':
        if (ratio >= 10) return 'CRITICAL';
        if (ratio >= 5) return 'HIGH';
        if (ratio >= 2) return 'MEDIUM';
        return 'LOW';

      case 'MEMORY':
      case 'CPU':
        if (ratio >= 1.5) return 'CRITICAL';
        if (ratio >= 1.3) return 'HIGH';
        if (ratio >= 1.1) return 'MEDIUM';
        return 'LOW';

      default:
        return 'LOW';
    }
  }

  /**
   * 리소스 모니터링 초기화
   */
  private initializeResourceMonitoring(): void {
    // 5초마다 시스템 리소스 체크
    this.resourceMonitor = setInterval(() => {
      const memUsage = process.memoryUsage();
      const cpuUsage = process.cpuUsage();

      // 메모리 사용량 (MB)
      const memoryUsage = memUsage.heapUsed / 1024 / 1024;

      // CPU 사용량 추정 (간단한 방법)
      const cpuPercent = (cpuUsage.user + cpuUsage.system) / 1000000 / 5; // 5초 간격

      // 리소스 메트릭 기록
      this.recordMetric({
        timestamp: Date.now(),
        responseTime: 0,
        memoryUsage,
        cpuUsage: Math.min(cpuPercent, 1), // 1을 초과하지 않도록
      });
    }, 5000);
  }

  /**
   * 집계 스케줄러 시작
   */
  private startAggregationScheduler(): void {
    // 1시간마다 시간별 집계 생성
    setInterval(
      () => {
        const hourlyMetrics = this.getAggregatedMetrics('1h');
        this.hourlyAggregates.push(hourlyMetrics);
      },
      60 * 60 * 1000
    );

    // 1일마다 일별 집계 생성
    setInterval(
      () => {
        const dailyMetrics = this.getAggregatedMetrics('1d');
        this.dailyAggregates.push(dailyMetrics);
      },
      24 * 60 * 60 * 1000
    );

    // 1시간마다 오래된 SLA 위반 정리
    setInterval(
      () => {
        this.cleanupOldBreaches();
      },
      60 * 60 * 1000
    );
  }

  /**
   * 오래된 SLA 위반 정리
   */
  private cleanupOldBreaches(): void {
    const now = Date.now();
    const maxAge = 24 * 60 * 60 * 1000; // 24시간

    for (const [key, breach] of this.activeBreachers.entries()) {
      if (now - breach.timestamp > maxAge) {
        this.activeBreachers.delete(key);
      }
    }
  }

  /**
   * HTTP 에러 분류
   */
  private categorizeHttpError(statusCode: Readonly<number>): string {
    if (statusCode >= 400 && statusCode < 500) {
      return 'CLIENT_ERROR';
    } else if (statusCode >= 500) {
      return 'SERVER_ERROR';
    }
    return 'UNKNOWN_ERROR';
  }

  /**
   * 에러 분류
   */
  private categorizeError(error: Readonly<Error>): string {
    const message = error.message.toLowerCase();

    if (message.includes('timeout')) {
      return 'TIMEOUT_ERROR';
    } else if (message.includes('connection')) {
      return 'CONNECTION_ERROR';
    } else if (message.includes('validation')) {
      return 'VALIDATION_ERROR';
    } else if (message.includes('authentication')) {
      return 'AUTH_ERROR';
    } else if (
      message.includes('permission') ||
      message.includes('authorization')
    ) {
      return 'PERMISSION_ERROR';
    }

    return 'UNKNOWN_ERROR';
  }

  /**
   * 퍼센타일 계산
   */
  private calculatePercentile(
    sortedArray: number[],
    percentile: number
  ): number {
    if (sortedArray.length === 0) return 0;

    const calculatedIndex = (percentile / 100) * (sortedArray.length - 1);
    const lower = Math.floor(calculatedIndex);
    const upper = Math.ceil(calculatedIndex);

    if (lower === upper || lower < 0 || upper >= sortedArray.length) {
      // 경계 조건 처리
      if (lower < 0) return sortedArray[0] ?? 0;
      if (lower >= sortedArray.length)
        return sortedArray[sortedArray.length - 1] ?? 0;
      return sortedArray[lower] ?? 0;
    }

    const lowerValue = sortedArray[lower];
    const upperValue = sortedArray[upper];

    if (lowerValue === undefined || upperValue === undefined) {
      return 0;
    }

    const weight = calculatedIndex - lower;
    return lowerValue * (1 - weight) + upperValue * weight;
  }

  /**
   * 윈도우 크기를 밀리초로 변환
   */
  private getWindowMs(window: Readonly<string>): number {
    switch (window) {
      case '1m':
        return 60 * 1000;
      case '5m':
        return 5 * 60 * 1000;
      case '1h':
        return 60 * 60 * 1000;
      case '1d':
        return 24 * 60 * 60 * 1000;
      default:
        return 60 * 1000;
    }
  }

  /**
   * 빈 집계 메트릭 생성
   */
  private createEmptyAggregatedMetrics(
    window: Readonly<string>
  ): IAggregatedMetrics {
    const now = Date.now();
    const windowMs = this.getWindowMs(window);

    return {
      timeWindow: window,
      startTime: now - windowMs,
      endTime: now,
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      averageResponseTime: 0,
      medianResponseTime: 0,
      p95ResponseTime: 0,
      p99ResponseTime: 0,
      errorRate: 0,
      errorsByType: {},
      errorsByEndpoint: {},
      averageMemoryUsage: 0,
      peakMemoryUsage: 0,
      averageCpuUsage: 0,
      peakCpuUsage: 0,
      requestsPerMinute: 0,
      requestsPerSecond: 0,
      availabilityPercentage: 1,
      slaBreaches: [],
    };
  }

  /**
   * 느린 엔드포인트 분석
   */
  private analyzeSlowEndpoints(): Array<{
    endpoint: string;
    avgResponseTime: number;
    count: number;
  }> {
    const oneDayMetrics = this.oneDayWindow.getMetricsInWindow();
    const endpointStats: Record<string, { totalTime: number; count: number }> =
      {};

    oneDayMetrics.forEach(metric => {
      if (metric.endpoint != null) {
        const existingStats = endpointStats[metric.endpoint];
        if (!existingStats) {
          endpointStats[metric.endpoint] = { totalTime: 0, count: 0 };
        }

        // null safety 확보 후 업데이트
        const currentStats = endpointStats[metric.endpoint];
        if (currentStats) {
          currentStats.totalTime += metric.responseTime;
          currentStats.count += 1;
        }
      }
    });

    return Object.entries(endpointStats)
      .map(([endpoint, stats]) => ({
        endpoint,
        avgResponseTime: stats.totalTime / stats.count,
        count: stats.count,
      }))
      .sort((a, b) => b.avgResponseTime - a.avgResponseTime)
      .slice(0, 10);
  }
}

// 싱글톤 인스턴스 내보내기
export const performanceMonitor = PerformanceMonitoringService.getInstance();
