/**
 * FeedbackService 계약 인터페이스
 * T027: 피드백 수집 서비스의 프라이버시, 보안, 품질 계약 정의
 */
import { z } from 'zod';
import type {
  IPrivacyContract,
  IQualityContract,
  IPerformanceContract,
} from '../../types/index.js';

/**
 * 피드백 타입 열거형
 */
export const FeedbackTypeSchema = z.enum([
  'ACCURACY_RATING', // 분석 정확도 평가
  'SUGGESTION_QUALITY', // 개선 제안 품질 평가
  'USER_EXPERIENCE', // 사용자 경험 피드백
  'BUG_REPORT', // 버그 신고
  'FEATURE_REQUEST', // 기능 요청
  'GENERAL_FEEDBACK', // 일반 피드백
]);

export type FeedbackType = z.infer<typeof FeedbackTypeSchema>;

/**
 * 피드백 제출 요청 스키마
 */
export const FeedbackSubmissionSchema = z
  .object({
    type: FeedbackTypeSchema,
    rating: z.number().int().min(1).max(5).optional(),
    textFeedback: z
      .string()
      .max(2000, '피드백은 2000자를 초과할 수 없습니다')
      .optional(),
    analysisId: z.string().uuid('유효한 분석 ID여야 합니다').optional(),
    sessionId: z.string().uuid('유효한 세션 ID여야 합니다').optional(),
    userId: z.string().uuid('유효한 사용자 ID여야 합니다').optional(),
    isAnonymous: z.boolean().default(true),
    metadata: z.record(z.any()).optional(),
    tags: z
      .array(z.string())
      .max(10, '태그는 최대 10개까지 가능합니다')
      .optional(),
  })
  .refine(
    data => data.rating !== undefined || data.textFeedback !== undefined,
    {
      message: '평점 또는 텍스트 피드백 중 하나는 필수입니다',
    }
  );

export type FeedbackSubmission = z.infer<typeof FeedbackSubmissionSchema>;

/**
 * 피드백 정보 스키마
 */
export const FeedbackInfoSchema = z.object({
  feedbackId: z.string().uuid(),
  type: FeedbackTypeSchema,
  rating: z.number().int().min(1).max(5).optional(),
  textFeedback: z.string().optional(),
  analysisId: z.string().uuid().optional(),
  sessionId: z.string().uuid().optional(),
  userId: z.string().uuid().optional(),
  isAnonymous: z.boolean(),
  status: z.enum(['PENDING', 'REVIEWED', 'ADDRESSED', 'DISMISSED']),
  submittedAt: z.date(),
  reviewedAt: z.date().optional(),
  tags: z.array(z.string()).optional(),
  sentiment: z.enum(['POSITIVE', 'NEUTRAL', 'NEGATIVE']).optional(),
});

export type FeedbackInfo = z.infer<typeof FeedbackInfoSchema>;

/**
 * 피드백 분석 결과 스키마
 */
export const FeedbackAnalysisSchema = z.object({
  totalFeedbacks: z.number().int().min(0),
  averageRating: z.number().min(0).max(5),
  ratingDistribution: z.record(z.string(), z.number()),
  sentimentAnalysis: z.object({
    positive: z.number().min(0).max(1),
    neutral: z.number().min(0).max(1),
    negative: z.number().min(0).max(1),
  }),
  commonThemes: z.array(
    z.object({
      theme: z.string(),
      frequency: z.number().int().min(0),
      sentiment: z.enum(['POSITIVE', 'NEUTRAL', 'NEGATIVE']),
    })
  ),
  improvementAreas: z.array(z.string()),
  responseRate: z.number().min(0).max(1),
});

export type FeedbackAnalysis = z.infer<typeof FeedbackAnalysisSchema>;

/**
 * 프라이버시 계약 정의
 */
export interface PrivacyContract {
  /** 익명 피드백 기본 설정 */
  readonly DEFAULT_ANONYMOUS: true;
  /** 개인 식별 정보 자동 제거 */
  readonly AUTO_REMOVE_PII: true;
  /** 피드백 텍스트 암호화 저장 */
  readonly ENCRYPT_FEEDBACK_TEXT: true;
  /** 데이터 보존 기간 (일) */
  readonly DATA_RETENTION_DAYS: 365;
  /** 사용자 데이터 삭제 권리 지원 */
  readonly SUPPORT_DATA_DELETION: true;
}

/**
 * 품질 계약 정의
 */
export interface QualityContract {
  /** 피드백 처리 SLA (시간) */
  readonly FEEDBACK_PROCESSING_SLA: 24;
  /** 중요 피드백 에스컬레이션 시간 (시간) */
  readonly CRITICAL_ESCALATION_TIME: 2;
  /** 피드백 응답률 목표 */
  readonly TARGET_RESPONSE_RATE: 0.8;
  /** 감정 분석 정확도 목표 */
  readonly SENTIMENT_ACCURACY_TARGET: 0.85;
}

/**
 * 성능 계약 정의
 */
export interface PerformanceContract {
  /** 피드백 제출 최대 응답 시간 (밀리초) */
  readonly SUBMIT_MAX_RESPONSE_TIME: 300;
  /** 피드백 조회 최대 응답 시간 (밀리초) */
  readonly QUERY_MAX_RESPONSE_TIME: 500;
  /** 분석 생성 최대 응답 시간 (밀리초) */
  readonly ANALYSIS_MAX_RESPONSE_TIME: 2000;
}

/**
 * FeedbackService 계약 인터페이스
 */
export interface FeedbackService
  extends IPrivacyContract,
    IQualityContract,
    IPerformanceContract {
  /**
   * 피드백 제출
   * @param submission 피드백 제출 데이터
   * @returns 제출 결과
   * @throws {ValidationError} 입력 데이터 검증 실패 시
   * @throws {RateLimitError} 제출 제한 초과 시
   */
  submitFeedback(submission: Readonly<FeedbackSubmission>): Promise<{
    feedbackId: string;
    success: boolean;
    message: string;
  }>;

  /**
   * 피드백 조회
   * @param filters 조회 필터 조건
   * @returns 피드백 목록
   * @throws {AuthorizationError} 권한 부족 시
   */
  getFeedbacks(filters: {
    type?: FeedbackType[];
    dateFrom?: Date;
    dateTo?: Date;
    rating?: number[];
    status?: string[];
    userId?: string;
    analysisId?: string;
    limit?: number;
    offset?: number;
  }): Promise<{
    feedbacks: FeedbackInfo[];
    total: number;
    hasMore: boolean;
  }>;

  /**
   * 피드백 분석 생성
   * @param filters 분석 필터 조건
   * @returns 피드백 분석 결과
   */
  analyzeFeedback(filters: {
    type?: FeedbackType[];
    dateFrom?: Date;
    dateTo?: Date;
    groupBy?: 'type' | 'date' | 'rating';
  }): Promise<FeedbackAnalysis>;

  /**
   * 피드백 상태 업데이트
   * @param feedbackId 피드백 ID
   * @param status 새로운 상태
   * @param reviewNote 검토 노트
   * @returns 업데이트 성공 여부
   * @throws {NotFoundError} 피드백을 찾을 수 없을 시
   */
  updateFeedbackStatus(
    feedbackId: string,
    status: 'PENDING' | 'REVIEWED' | 'ADDRESSED' | 'DISMISSED',
    reviewNote?: string
  ): Promise<boolean>;

  /**
   * 사용자 피드백 삭제 (GDPR 준수)
   * @param userId 사용자 ID
   * @returns 삭제된 피드백 수
   */
  deleteUserFeedback(userId: Readonly<string>): Promise<number>;

  /**
   * 피드백 내용 익명화
   * @param feedbackId 피드백 ID
   * @returns 익명화 성공 여부
   */
  anonymizeFeedback(feedbackId: Readonly<string>): Promise<boolean>;

  /**
   * 실시간 피드백 트렌드
   * @param timeWindow 시간 창 (분)
   * @returns 실시간 트렌드 데이터
   */
  getRealTimeTrends(timeWindow: Readonly<number>): Promise<{
    submissionRate: number;
    averageRating: number;
    sentimentTrend: 'IMPROVING' | 'STABLE' | 'DECLINING';
    criticalIssues: number;
  }>;

  /**
   * 피드백 품질 점수
   * @returns 피드백 품질 메트릭
   */
  getQualityMetrics(): Promise<{
    responseRate: number;
    completionRate: number;
    satisfactionScore: number;
    processingEfficiency: number;
  }>;

  /**
   * 피드백 서비스 상태 확인
   * @returns 서비스 상태
   */
  getHealthStatus(): Promise<{
    status: 'HEALTHY' | 'DEGRADED' | 'DOWN';
    processingDelay: number;
    errorRate: number;
    queueSize: number;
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
    public retryAfter?: number
  ) {
    super(message);
    this.name = 'RateLimitError';
  }
}

export class AuthorizationError extends Error {
  constructor(
    message: string,
    public requiredPermission?: string
  ) {
    super(message);
    this.name = 'AuthorizationError';
  }
}

export class NotFoundError extends Error {
  constructor(
    message: string,
    public resourceId?: string
  ) {
    super(message);
    this.name = 'NotFoundError';
  }
}
