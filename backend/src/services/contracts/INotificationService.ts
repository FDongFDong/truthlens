/**
 * NotificationService 계약 인터페이스
 * T029: 알림 서비스의 프라이버시, 보안, 성능, 신뢰성 계약 정의
 */
import { z } from 'zod';
import type {
  IPrivacyContract,
  ISecurityContract,
  IPerformanceContract,
  IReliabilityContract,
} from '../../types/index.js';

/**
 * 알림 타입 열거형
 */
export const NotificationTypeSchema = z.enum([
  'ANALYSIS_COMPLETE', // 분석 완료 알림
  'SYSTEM_MAINTENANCE', // 시스템 점검 알림
  'SECURITY_ALERT', // 보안 경고
  'FEATURE_UPDATE', // 기능 업데이트 알림
  'FEEDBACK_RESPONSE', // 피드백 응답
  'ACCOUNT_ACTIVITY', // 계정 활동 알림
  'SERVICE_NOTIFICATION', // 서비스 공지사항
  'ERROR_ALERT', // 오류 경고
  'PROMOTIONAL', // 프로모션 알림 (옵트인)
  'REMINDER', // 리마인더
]);

export type NotificationType = z.infer<typeof NotificationTypeSchema>;

/**
 * 알림 채널 열거형
 */
export const NotificationChannelSchema = z.enum([
  'EMAIL', // 이메일
  'IN_APP', // 인앱 알림
  'PUSH', // 푸시 알림
  'SMS', // 문자메시지 (중요 알림만)
  'WEBHOOK', // 웹훅
]);

export type NotificationChannel = z.infer<typeof NotificationChannelSchema>;

/**
 * 알림 우선순위 열거형
 */
export const NotificationPrioritySchema = z.enum([
  'LOW', // 낮음 (일반 정보)
  'NORMAL', // 보통 (기본)
  'HIGH', // 높음 (중요)
  'URGENT', // 긴급 (즉시 전달)
  'CRITICAL', // 치명적 (시스템 중단)
]);

export type NotificationPriority = z.infer<typeof NotificationPrioritySchema>;

/**
 * 알림 생성 요청 스키마
 */
export const NotificationRequestSchema = z.object({
  userId: z.string().uuid('유효한 사용자 ID여야 합니다').optional(),
  type: NotificationTypeSchema,
  priority: NotificationPrioritySchema.default('NORMAL'),
  channels: z
    .array(NotificationChannelSchema)
    .min(1, '최소 하나의 채널이 필요합니다'),
  title: z.string().min(1).max(200, '제목은 200자를 초과할 수 없습니다'),
  message: z.string().min(1).max(2000, '메시지는 2000자를 초과할 수 없습니다'),
  data: z.record(z.unknown()).optional(),
  scheduledAt: z.date().optional(),
  expiresAt: z.date().optional(),
  actionUrl: z.string().url().optional(),
  imageUrl: z.string().url().optional(),
  tags: z
    .array(z.string())
    .max(10, '태그는 최대 10개까지 가능합니다')
    .optional(),
  requiresConsent: z.boolean().default(false),
  isPersonalized: z.boolean().default(false),
});

export type NotificationRequest = z.infer<typeof NotificationRequestSchema>;

/**
 * 알림 정보 스키마
 */
export const NotificationInfoSchema = z.object({
  notificationId: z.string().uuid(),
  userId: z.string().uuid().optional(),
  type: NotificationTypeSchema,
  priority: NotificationPrioritySchema,
  channels: z.array(NotificationChannelSchema),
  title: z.string(),
  message: z.string(),
  data: z.record(z.unknown()).optional(),
  status: z.enum([
    'PENDING',
    'SENT',
    'DELIVERED',
    'FAILED',
    'EXPIRED',
    'CANCELLED',
  ]),
  createdAt: z.date(),
  scheduledAt: z.date().optional(),
  sentAt: z.date().optional(),
  deliveredAt: z.date().optional(),
  expiresAt: z.date().optional(),
  actionUrl: z.string().url().optional(),
  imageUrl: z.string().url().optional(),
  tags: z.array(z.string()).optional(),
  deliveryAttempts: z.number().int().min(0),
  lastError: z.string().optional(),
});

export type NotificationInfo = z.infer<typeof NotificationInfoSchema>;

/**
 * 사용자 알림 설정 스키마
 */
export const UserNotificationPreferencesSchema = z.object({
  userId: z.string().uuid(),
  preferences: z.record(
    NotificationTypeSchema,
    z.object({
      enabled: z.boolean(),
      channels: z.array(NotificationChannelSchema),
      quietHours: z
        .object({
          start: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/), // HH:MM 형식
          end: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/),
          timezone: z.string(),
        })
        .optional(),
    })
  ),
  globalSettings: z.object({
    enableEmailNotifications: z.boolean(),
    enablePushNotifications: z.boolean(),
    enableSmsNotifications: z.boolean(),
    marketingConsent: z.boolean(),
    language: z.string().default('ko'),
  }),
  updatedAt: z.date(),
});

export type UserNotificationPreferences = z.infer<
  typeof UserNotificationPreferencesSchema
>;

/**
 * 알림 전송 결과 스키마
 */
export const DeliveryResultSchema = z.object({
  notificationId: z.string().uuid(),
  channel: NotificationChannelSchema,
  success: z.boolean(),
  deliveredAt: z.date().optional(),
  errorMessage: z.string().optional(),
  retryCount: z.number().int().min(0),
  nextRetryAt: z.date().optional(),
});

export type DeliveryResult = z.infer<typeof DeliveryResultSchema>;

/**
 * 프라이버시 계약 정의
 */
export interface PrivacyContract {
  /** 마케팅 알림 옵트인 필수 */
  readonly MARKETING_OPT_IN_REQUIRED: true;
  /** 개인화 알림 동의 필요 */
  readonly PERSONALIZATION_CONSENT_REQUIRED: true;
  /** 알림 내용 암호화 저장 */
  readonly ENCRYPT_NOTIFICATION_CONTENT: true;
  /** 알림 기록 보존 기간 (일) */
  readonly NOTIFICATION_RETENTION_DAYS: 30;
  /** 사용자 데이터 최소화 */
  readonly MINIMIZE_USER_DATA: true;
}

/**
 * 보안 계약 정의
 */
export interface SecurityContract {
  /** 알림 내용 검증 */
  readonly VALIDATE_NOTIFICATION_CONTENT: true;
  /** 악의적 링크 차단 */
  readonly BLOCK_MALICIOUS_LINKS: true;
  /** 전송 암호화 */
  readonly ENCRYPT_TRANSMISSION: true;
  /** 접근 로그 기록 */
  readonly LOG_ACCESS_ATTEMPTS: true;
  /** 스팸 방지 */
  readonly SPAM_PROTECTION_ENABLED: true;
}

/**
 * 성능 계약 정의
 */
export interface PerformanceContract {
  /** 알림 생성 최대 응답 시간 (밀리초) */
  readonly CREATE_NOTIFICATION_MAX_TIME: 200;
  /** 즉시 전송 최대 응답 시간 (밀리초) */
  readonly SEND_IMMEDIATE_MAX_TIME: 1000;
  /** 대량 전송 처리 시간 (알림/초) */
  readonly BULK_SEND_RATE: 1000;
  /** 재시도 간격 (밀리초) */
  readonly RETRY_INTERVAL: 300000; // 5분
}

/**
 * 신뢰성 계약 정의
 */
export interface ReliabilityContract {
  /** 전송 성공률 목표 */
  readonly DELIVERY_SUCCESS_RATE_TARGET: 0.95;
  /** 최대 재시도 횟수 */
  readonly MAX_RETRY_ATTEMPTS: 3;
  /** 긴급 알림 전송 보장 시간 (밀리초) */
  readonly URGENT_DELIVERY_SLA: 60000; // 1분
  /** 시스템 가용성 목표 */
  readonly AVAILABILITY_TARGET: 0.999;
}

/**
 * NotificationService 계약 인터페이스
 */
export interface NotificationService
  extends IPrivacyContract,
    ISecurityContract,
    IPerformanceContract,
    IReliabilityContract {
  /**
   * 알림 생성 및 전송
   * @param request 알림 생성 요청
   * @returns 생성된 알림 정보
   * @throws {ValidationError} 입력 데이터 검증 실패 시
   * @throws {ConsentError} 동의 필요한 알림 시
   * @throws {RateLimitError} 전송 제한 초과 시
   */
  sendNotification(
    request: Readonly<NotificationRequest>
  ): Promise<NotificationInfo>;

  /**
   * 대량 알림 전송
   * @param requests 알림 요청 배열
   * @returns 전송 결과
   */
  sendBulkNotifications(requests: Readonly<NotificationRequest[]>): Promise<{
    successful: number;
    failed: number;
    results: DeliveryResult[];
  }>;

  /**
   * 예약 알림 생성
   * @param request 예약 알림 요청
   * @returns 예약된 알림 정보
   */
  scheduleNotification(
    request: Readonly<NotificationRequest>
  ): Promise<NotificationInfo>;

  /**
   * 알림 취소
   * @param notificationId 알림 ID
   * @returns 취소 성공 여부
   */
  cancelNotification(notificationId: Readonly<string>): Promise<boolean>;

  /**
   * 사용자 알림 목록 조회
   * @param userId 사용자 ID
   * @param filters 필터 조건
   * @returns 알림 목록
   */
  getUserNotifications(
    userId: string,
    filters?: {
      type?: NotificationType[];
      status?: string[];
      dateFrom?: Date;
      dateTo?: Date;
      limit?: number;
      offset?: number;
    }
  ): Promise<{
    notifications: NotificationInfo[];
    total: number;
    unreadCount: number;
  }>;

  /**
   * 알림 읽음 처리
   * @param userId 사용자 ID
   * @param notificationIds 알림 ID 배열
   * @returns 처리 성공 여부
   */
  markAsRead(userId: string, notificationIds: string[]): Promise<boolean>;

  /**
   * 사용자 알림 설정 조회
   * @param userId 사용자 ID
   * @returns 알림 설정
   */
  getUserPreferences(
    userId: Readonly<string>
  ): Promise<UserNotificationPreferences>;

  /**
   * 사용자 알림 설정 업데이트
   * @param userId 사용자 ID
   * @param preferences 새로운 설정
   * @returns 업데이트 성공 여부
   */
  updateUserPreferences(
    userId: string,
    preferences: Partial<UserNotificationPreferences>
  ): Promise<boolean>;

  /**
   * 알림 템플릿 렌더링
   * @param templateId 템플릿 ID
   * @param data 렌더링 데이터
   * @returns 렌더링된 알림 내용
   */
  renderTemplate(
    templateId: string,
    data: Record<string, unknown>
  ): Promise<{
    title: string;
    message: string;
    htmlContent?: string;
  }>;

  /**
   * 전송 상태 추적
   * @param notificationId 알림 ID
   * @returns 전송 상태 정보
   */
  getDeliveryStatus(notificationId: Readonly<string>): Promise<{
    notificationId: string;
    status: string;
    deliveryResults: DeliveryResult[];
    timeline: Array<{
      timestamp: Date;
      event: string;
      details?: string;
    }>;
  }>;

  /**
   * 알림 통계 조회
   * @param timeRange 조회 기간
   * @returns 알림 통계
   */
  getNotificationStats(
    timeRange: Readonly<{ startDate: Date; endDate: Date }>
  ): Promise<{
    totalSent: number;
    deliveryRate: number;
    channelBreakdown: Record<NotificationChannel, number>;
    typeBreakdown: Record<NotificationType, number>;
    errorRate: number;
    averageDeliveryTime: number;
  }>;

  /**
   * 실시간 알림 전송 상태
   * @returns 현재 전송 상태
   */
  getRealTimeStatus(): Promise<{
    queueSize: number;
    processingRate: number;
    errorRate: number;
    systemHealth: 'HEALTHY' | 'DEGRADED' | 'DOWN';
  }>;

  /**
   * 사용자 알림 기록 삭제 (GDPR 준수)
   * @param userId 사용자 ID
   * @returns 삭제된 알림 수
   */
  deleteUserNotifications(userId: Readonly<string>): Promise<number>;

  /**
   * 알림 내용 익명화
   * @param notificationId 알림 ID
   * @returns 익명화 성공 여부
   */
  anonymizeNotification(notificationId: Readonly<string>): Promise<boolean>;

  /**
   * 웹훅 등록
   * @param userId 사용자 ID
   * @param webhookUrl 웹훅 URL
   * @param events 구독할 이벤트 타입
   * @returns 등록 성공 여부
   */
  registerWebhook(
    userId: string,
    webhookUrl: string,
    events: NotificationType[]
  ): Promise<boolean>;

  /**
   * 서비스 상태 확인
   * @returns 서비스 상태
   */
  getHealthStatus(): Promise<{
    status: 'HEALTHY' | 'DEGRADED' | 'DOWN';
    deliveryDelay: number;
    queueLength: number;
    errorRate: number;
    lastProcessedAt: Date;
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

export class ConsentError extends Error {
  constructor(
    message: string,
    public requiredConsent?: string
  ) {
    super(message);
    this.name = 'ConsentError';
  }
}

export class RateLimitError extends Error {
  constructor(
    message: string,
    public limit?: number,
    public resetAt?: Date
  ) {
    super(message);
    this.name = 'RateLimitError';
  }
}

export class DeliveryError extends Error {
  constructor(
    message: string,
    public channel?: NotificationChannel,
    public retryable?: boolean
  ) {
    super(message);
    this.name = 'DeliveryError';
  }
}

export class TemplateError extends Error {
  constructor(
    message: string,
    public templateId?: string
  ) {
    super(message);
    this.name = 'TemplateError';
  }
}
