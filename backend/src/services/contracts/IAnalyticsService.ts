/**
 * AnalyticsService 계약 인터페이스
 * T028: 사용자 행동 분석 서비스의 프라이버시, 보안, 성능 계약 정의
 */
import { z } from 'zod';
import type {
  IPrivacyContract,
  ISecurityContract,
  IPerformanceContract,
} from '../../types/index.js';

/**
 * 이벤트 타입 열거형
 */
export const EventTypeSchema = z.enum([
  'USER_SESSION_START', // 사용자 세션 시작
  'USER_SESSION_END', // 사용자 세션 종료
  'TEXT_ANALYSIS_REQUEST', // 텍스트 분석 요청
  'TEXT_ANALYSIS_COMPLETE', // 텍스트 분석 완료
  'FEEDBACK_SUBMITTED', // 피드백 제출
  'FEATURE_USED', // 기능 사용
  'ERROR_OCCURRED', // 오류 발생
  'PERFORMANCE_METRIC', // 성능 메트릭
  'USER_ACTION', // 사용자 액션
  'SYSTEM_EVENT', // 시스템 이벤트
]);

export type EventType = z.infer<typeof EventTypeSchema>;

/**
 * 분석 이벤트 스키마
 */
export const AnalyticsEventSchema = z.object({
  eventType: EventTypeSchema,
  userId: z.string().uuid('유효한 사용자 ID여야 합니다').optional(),
  sessionId: z.string().uuid('유효한 세션 ID여야 합니다').optional(),
  timestamp: z.date(),
  properties: z.record(z.unknown()).optional(),
  metrics: z.record(z.number()).optional(),
  userAgent: z.string().max(500).optional(),
  ipAddress: z.string().ip().optional(),
  referrer: z.string().url().optional(),
  isAnonymous: z.boolean().default(true),
});

export type AnalyticsEvent = z.infer<typeof AnalyticsEventSchema>;

/**
 * 사용자 행동 패턴 스키마
 */
export const UserBehaviorPatternSchema = z.object({
  userId: z.string().uuid().optional(),
  sessionId: z.string().uuid(),
  duration: z.number().positive(),
  pageViews: z.number().int().min(0),
  actionsPerformed: z.array(z.string()),
  featureUsage: z.record(z.string(), z.number()),
  errorRate: z.number().min(0).max(1),
  completionRate: z.number().min(0).max(1),
  satisfactionScore: z.number().min(1).max(5).optional(),
  bounceRate: z.number().min(0).max(1),
  conversionEvents: z.array(z.string()),
});

export type UserBehaviorPattern = z.infer<typeof UserBehaviorPatternSchema>;

/**
 * 분석 리포트 스키마
 */
export const AnalyticsReportSchema = z.object({
  reportId: z.string().uuid(),
  reportType: z.enum([
    'USAGE',
    'PERFORMANCE',
    'USER_BEHAVIOR',
    'CONVERSION',
    'ERROR_ANALYSIS',
  ]),
  period: z.object({
    startDate: z.date(),
    endDate: z.date(),
  }),
  metrics: z.record(z.string(), z.number()),
  insights: z.array(
    z.object({
      category: z.string(),
      description: z.string(),
      impact: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
      recommendation: z.string(),
    })
  ),
  trends: z.array(
    z.object({
      metric: z.string(),
      direction: z.enum(['INCREASING', 'DECREASING', 'STABLE']),
      changePercentage: z.number(),
    })
  ),
  generatedAt: z.date(),
});

export type AnalyticsReport = z.infer<typeof AnalyticsReportSchema>;

/**
 * 실시간 메트릭 스키마
 */
export const RealTimeMetricsSchema = z.object({
  timestamp: z.date(),
  activeUsers: z.number().int().min(0),
  activeSessions: z.number().int().min(0),
  requestsPerMinute: z.number().min(0),
  averageResponseTime: z.number().positive(),
  errorRate: z.number().min(0).max(1),
  systemLoad: z.object({
    cpu: z.number().min(0).max(100),
    memory: z.number().min(0).max(100),
    disk: z.number().min(0).max(100),
  }),
});

export type RealTimeMetrics = z.infer<typeof RealTimeMetricsSchema>;

/**
 * 프라이버시 계약 정의
 */
export interface PrivacyContract {
  /** 기본 익명 추적 */
  readonly DEFAULT_ANONYMOUS_TRACKING: true;
  /** IP 주소 해시 저장 */
  readonly HASH_IP_ADDRESSES: true;
  /** 개인 식별 정보 수집 금지 */
  readonly NO_PII_COLLECTION: true;
  /** 데이터 보존 기간 (일) */
  readonly DATA_RETENTION_DAYS: 90;
  /** 사용자 옵트아웃 지원 */
  readonly SUPPORT_OPT_OUT: true;
  /** 쿠키 최소화 */
  readonly MINIMIZE_COOKIES: true;
}

/**
 * 보안 계약 정의
 */
export interface SecurityContract {
  /** 데이터 전송 암호화 */
  readonly ENCRYPT_DATA_TRANSMISSION: true;
  /** 저장 데이터 암호화 */
  readonly ENCRYPT_DATA_AT_REST: true;
  /** 접근 로그 기록 */
  readonly LOG_DATA_ACCESS: true;
  /** 민감 데이터 마스킹 */
  readonly MASK_SENSITIVE_DATA: true;
  /** 데이터 접근 권한 제어 */
  readonly ACCESS_CONTROL_ENABLED: true;
}

/**
 * 성능 계약 정의
 */
export interface PerformanceContract {
  /** 이벤트 기록 최대 응답 시간 (밀리초) */
  readonly TRACK_EVENT_MAX_RESPONSE_TIME: 50;
  /** 분석 쿼리 최대 응답 시간 (밀리초) */
  readonly QUERY_MAX_RESPONSE_TIME: 1000;
  /** 리포트 생성 최대 응답 시간 (밀리초) */
  readonly REPORT_GENERATION_MAX_TIME: 5000;
  /** 실시간 메트릭 업데이트 간격 (밀리초) */
  readonly REALTIME_UPDATE_INTERVAL: 5000;
}

/**
 * AnalyticsService 계약 인터페이스
 */
export interface AnalyticsService
  extends IPrivacyContract,
    ISecurityContract,
    IPerformanceContract {
  /**
   * 이벤트 추적
   * @param event 추적할 이벤트 데이터
   * @returns 추적 성공 여부
   * @throws {ValidationError} 이벤트 데이터 검증 실패 시
   * @throws {RateLimitError} 이벤트 제한 초과 시
   */
  trackEvent(event: Readonly<AnalyticsEvent>): Promise<boolean>;

  /**
   * 배치 이벤트 추적
   * @param events 추적할 이벤트 배열
   * @returns 성공적으로 추적된 이벤트 수
   */
  trackBatchEvents(events: Readonly<AnalyticsEvent[]>): Promise<number>;

  /**
   * 사용자 행동 패턴 분석
   * @param userId 사용자 ID (옵셔널, 익명 분석 지원)
   * @param timeRange 분석 기간
   * @returns 사용자 행동 패턴
   */
  analyzeUserBehavior(
    userId?: string,
    timeRange?: { startDate: Date; endDate: Date }
  ): Promise<UserBehaviorPattern>;

  /**
   * 분석 리포트 생성
   * @param reportType 리포트 타입
   * @param filters 필터 조건
   * @returns 생성된 분석 리포트
   */
  generateReport(
    reportType:
      | 'USAGE'
      | 'PERFORMANCE'
      | 'USER_BEHAVIOR'
      | 'CONVERSION'
      | 'ERROR_ANALYSIS',
    filters: {
      startDate: Date;
      endDate: Date;
      userId?: string;
      eventTypes?: EventType[];
      groupBy?: string;
    }
  ): Promise<AnalyticsReport>;

  /**
   * 실시간 메트릭 조회
   * @returns 현재 실시간 메트릭
   */
  getRealTimeMetrics(): Promise<RealTimeMetrics>;

  /**
   * 기능 사용 통계
   * @param timeRange 분석 기간
   * @returns 기능별 사용 통계
   */
  getFeatureUsageStats(
    timeRange: Readonly<{ startDate: Date; endDate: Date }>
  ): Promise<{
    features: Array<{
      featureName: string;
      usageCount: number;
      uniqueUsers: number;
      averageUsageTime: number;
      satisfactionScore: number;
    }>;
    totalFeatureUsage: number;
  }>;

  /**
   * 성능 메트릭 조회
   * @param timeRange 분석 기간
   * @returns 성능 관련 메트릭
   */
  getPerformanceMetrics(timeRange: {
    startDate: Date;
    endDate: Date;
  }): Promise<{
    averageResponseTime: number;
    responseTimeP95: number;
    responseTimeP99: number;
    errorRate: number;
    throughput: number;
    availability: number;
  }>;

  /**
   * 사용자 세그멘테이션
   * @param criteria 세그멘테이션 기준
   * @returns 사용자 세그먼트
   */
  segmentUsers(criteria: {
    usageFrequency?: 'HIGH' | 'MEDIUM' | 'LOW';
    featurePreference?: string[];
    behaviorPattern?: string[];
  }): Promise<{
    segments: Array<{
      segmentName: string;
      userCount: number;
      characteristics: Record<string, unknown>;
      growthRate: number;
    }>;
  }>;

  /**
   * A/B 테스트 분석
   * @param testId A/B 테스트 ID
   * @returns 테스트 결과 분석
   */
  analyzeABTest(testId: Readonly<string>): Promise<{
    testId: string;
    variants: Array<{
      variantName: string;
      participantCount: number;
      conversionRate: number;
      confidenceLevel: number;
    }>;
    winner?: string;
    statisticalSignificance: boolean;
  }>;

  /**
   * 이상 탐지
   * @param metricName 모니터링할 메트릭
   * @returns 이상 패턴 감지 결과
   */
  detectAnomalies(metricName: Readonly<string>): Promise<{
    anomalies: Array<{
      timestamp: Date;
      value: number;
      expectedValue: number;
      anomalyScore: number;
      description: string;
    }>;
    threshold: number;
  }>;

  /**
   * 사용자 데이터 삭제 (GDPR 준수)
   * @param userId 사용자 ID
   * @returns 삭제된 이벤트 수
   */
  deleteUserData(userId: Readonly<string>): Promise<number>;

  /**
   * 데이터 익명화
   * @param userId 사용자 ID
   * @returns 익명화 성공 여부
   */
  anonymizeUserData(userId: Readonly<string>): Promise<boolean>;

  /**
   * 옵트아웃 처리
   * @param userId 사용자 ID
   * @returns 옵트아웃 처리 결과
   */
  optOutUser(userId: Readonly<string>): Promise<boolean>;

  /**
   * 분석 서비스 상태 확인
   * @returns 서비스 상태
   */
  getServiceHealth(): Promise<{
    status: 'HEALTHY' | 'DEGRADED' | 'DOWN';
    eventProcessingDelay: number;
    dataQuality: number;
    storageUsage: number;
  }>;
}

/**
 * 서비스 에러 타입들
 */
export class ValidationError extends Error {
  constructor(
    message: string,
    public field?: string
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class RateLimitError extends Error {
  constructor(
    message: string,
    public limit?: number
  ) {
    super(message);
    this.name = 'RateLimitError';
  }
}

export class ProcessingError extends Error {
  constructor(
    message: string,
    public eventCount?: number
  ) {
    super(message);
    this.name = 'ProcessingError';
  }
}

export class PrivacyError extends Error {
  constructor(
    message: string,
    public dataType?: string
  ) {
    super(message);
    this.name = 'PrivacyError';
  }
}
