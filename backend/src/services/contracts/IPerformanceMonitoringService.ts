/**
 * 성능 모니터링 서비스 계약 인터페이스
 * 실시간 성능 추적, SLA 모니터링, 경고 시스템
 */

import type { EventEmitter } from 'events';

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
 * SLA 설정 인터페이스
 */
export interface SLAConfig {
  // 가용성 목표 (99.9% = 0.999)
  availabilityTarget: number;
  // 응답 시간 목표 (ms)
  responseTimeTarget: number;
  // 에러율 임계값 (1% = 0.01)
  errorRateThreshold: number;
  // 처리량 최소값 (requests/minute)
  throughputMinimum: number;
  // 메모리 사용량 임계값 (MB)
  memoryThreshold: number;
  // CPU 사용량 임계값 (0-1)
  cpuThreshold: number;
}

/**
 * 집계된 메트릭 인터페이스
 */
export interface AggregatedMetrics {
  timeWindow: string;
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
 * 시스템 상태 인터페이스
 */
export interface SystemStatus {
  status: 'HEALTHY' | 'DEGRADED' | 'CRITICAL';
  uptime: number;
  activeBreaches: number;
  lastUpdateTime: number;
  metrics: IAggregatedMetrics;
}

/**
 * 대시보드 데이터 인터페이스
 */
export interface DashboardData {
  currentStatus: ISystemStatus;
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
}

/**
 * 성능 모니터링 서비스 계약
 */
export interface PerformanceMonitoringService extends EventEmitter {
  /**
   * 성능 메트릭 기록
   * @param metric 기록할 성능 메트릭
   */
  recordMetric(metric: Readonly<IPerformanceMetric>): void;

  /**
   * HTTP 요청 메트릭 기록
   * @param endpoint 엔드포인트 경로
   * @param method HTTP 메서드
   * @param statusCode 응답 상태 코드
   * @param responseTime 응답 시간 (ms)
   * @param requestId 요청 ID (선택사항)
   * @param userId 사용자 ID (선택사항)
   * @param userAgent 사용자 에이전트 (선택사항)
   */
  recordHttpMetric(
    endpoint: string,
    method: string,
    statusCode: number,
    responseTime: number,
    requestId?: string,
    userId?: string,
    userAgent?: string
  ): void;

  /**
   * 에러 기록
   * @param error 에러 객체
   * @param context 추가 컨텍스트 정보
   */
  recordError(
    error: Error,
    context?: {
      endpoint?: string;
      method?: string;
      requestId?: string;
      userId?: string;
    }
  ): void;

  /**
   * 집계된 메트릭 조회
   * @param window 시간 윈도우
   * @returns 집계된 메트릭
   */
  getAggregatedMetrics(
    window: Readonly<'1m' | '5m' | '1h' | '1d'>
  ): IAggregatedMetrics;

  /**
   * SLA 위반 현황 조회
   * @returns 현재 활성 SLA 위반 목록
   */
  getSLABreaches(): ISLABreach[];

  /**
   * SLA 설정 업데이트
   * @param config 새로운 SLA 설정
   */
  updateSLAConfig(config: Readonly<Partial<ISLAConfig>>): void;

  /**
   * 경고 설정 업데이트
   * @param config 새로운 경고 설정
   */
  updateAlertConfig(config: Readonly<Partial<IAlertConfig>>): void;

  /**
   * 시스템 상태 조회
   * @returns 현재 시스템 상태
   */
  getSystemStatus(): ISystemStatus;

  /**
   * 히스토리 데이터 조회
   * @param type 데이터 타입 (시간별/일별)
   * @param count 조회할 데이터 개수
   * @returns 히스토리 메트릭 데이터
   */
  getHistoricalData(
    type: 'hourly' | 'daily',
    count?: number
  ): IAggregatedMetrics[];

  /**
   * 대시보드 데이터 조회
   * @returns 통합 대시보드 데이터
   */
  getDashboardData(): IDashboardData;

  /**
   * 서비스 정리 (리소스 해제)
   */
  cleanup(): void;
}

/**
 * 성능 모니터링 이벤트
 */
export interface PerformanceMonitoringEvents {
  /**
   * 메트릭 기록됨
   */
  metricRecorded: (metric: IPerformanceMetric) => void;

  /**
   * SLA 위반 발생
   */
  slaBreached: (breach: ISLABreach) => void;

  /**
   * SLA 설정 업데이트됨
   */
  slaConfigUpdated: (config: ISLAConfig) => void;

  /**
   * 경고 설정 업데이트됨
   */
  alertConfigUpdated: (config: IAlertConfig) => void;
}

// I-prefix 타입 별칭 (하위 호환성)
export type IPerformanceMetric = PerformanceMetric;
export type ISLAConfig = SLAConfig;
export type IAggregatedMetrics = AggregatedMetrics;
export type ISLABreach = SLABreach;
export type IAlertConfig = AlertConfig;
export type ISystemStatus = SystemStatus;
export type IDashboardData = DashboardData;
export type IPerformanceMonitoringService = PerformanceMonitoringService;
export type IPerformanceMonitoringEvents = PerformanceMonitoringEvents;
