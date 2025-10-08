/**
 * UserFeedback 모델
 *
 * 목적: 사용자 피드백을 수집하고 관리하는 모델 (익명화된 데이터만 저장)
 *
 * 헌법 준수:
 * - 프라이버시: 개인 식별 정보 저장 금지, 텍스트 해시만 보관
 * - 데이터 보호: 민감한 메타데이터 필터링
 * - 한글 주석: 각 필드의 역할과 제약사항 명시
 *
 * 관계:
 * - TextMetrics와 연관: textHash로 분석 결과 참조 가능 (직접 관계 없음)
 * - AnalysisResult와 연관: 동일한 textHash로 피드백 대상 분석 추적 가능
 */

import { z } from 'zod';

/**
 * 피드백 유형 열거형
 * - ACCURACY: 분석 정확도 관련 피드백
 * - USABILITY: 사용성 관련 피드백
 * - PERFORMANCE: 성능 관련 피드백
 * - BUG_REPORT: 버그 신고
 * - FEATURE_REQUEST: 기능 요청
 */
export const feedbackType = z.enum([
  'ACCURACY',
  'USABILITY',
  'PERFORMANCE',
  'BUG_REPORT',
  'FEATURE_REQUEST',
]);

export type FeedbackTypeType = z.infer<typeof feedbackType>;

/**
 * UserFeedback 스키마 정의
 * Zod를 사용한 런타임 검증과 타입 안전성 보장
 */
export const userFeedbackSchema = z.object({
  /** 피드백 고유 ID (fb_ 접두사 필수) */
  id: z.string().regex(/^fb_/, '피드백 ID는 fb_ 접두사가 필요합니다'),

  /** 피드백 유형 */
  feedbackType,

  /** 평점 (1-5점) */
  rating: z.number().int().min(1).max(5),

  /**
   * 분석 대상 텍스트의 SHA-256 해시 (64자 헥사)
   * 프라이버시 보호: 원문 텍스트 대신 해시만 저장
   */
  textHash: z
    .string()
    .regex(/^[a-f0-9]{64}$/, 'SHA-256 해시 형식이어야 합니다'),

  /** 피드백 댓글 (선택적, 500자 제한) */
  comment: z.string().max(500).optional(),

  /**
   * 메타데이터 (선택적)
   * 분석 모드, 사용자 에이전트 등 비식별 정보
   */
  metadata: z.record(z.unknown()).optional(),

  /** 피드백 해결 여부 */
  isResolved: z.boolean(),

  /** 피드백 생성 시간 */
  createdAt: z.date(),
});

/**
 * UserFeedback 타입 정의
 */
export type IUserFeedbackType = z.infer<typeof userFeedbackSchema>;

/**
 * 피드백 요약 정보 타입
 * 관리자 대시보드나 통계용으로 사용
 */
export interface FeedbackSummary {
  id: string;
  type: FeedbackTypeType;
  rating: number;
  hasComment: boolean;
  isResolved: boolean;
  createdAt: Date;
  analysisMode?: string;
}

/**
 * UserFeedback 클래스
 * 비즈니스 로직과 유틸리티 메서드 제공
 */
export class UserFeedback implements IUserFeedbackType {
  readonly id: string;
  readonly feedbackType: FeedbackTypeType;
  readonly rating: number;
  readonly textHash: string;
  readonly comment?: string;
  readonly metadata?: Record<string, unknown>;
  public isResolved: boolean;
  readonly createdAt: Date;

  constructor(data: Readonly<IUserFeedbackType>) {
    // 스키마 검증
    const validatedData = userFeedbackSchema.parse(data);

    this.id = validatedData.id;
    this.feedbackType = validatedData.feedbackType;
    this.rating = validatedData.rating;
    this.textHash = validatedData.textHash;
    if (validatedData.comment !== undefined) {
      this.comment = validatedData.comment;
    }
    if (validatedData.metadata !== undefined) {
      this.metadata = validatedData.metadata;
    }
    this.isResolved = validatedData.isResolved;
    this.createdAt = validatedData.createdAt;
  }

  /**
   * 피드백을 해결됨 상태로 변경
   *
   * 의도: 관리자가 피드백을 처리한 후 상태 업데이트
   */
  markAsResolved(): void {
    this.isResolved = true;
  }

  /**
   * 피드백을 미해결 상태로 변경
   *
   * 의도: 추가 조치가 필요한 경우 상태 되돌리기
   */
  markAsUnresolved(): void {
    this.isResolved = false;
  }

  /**
   * 민감한 정보 포함 여부 검사
   *
   * 의도: 댓글에 이메일, 전화번호 등 개인정보가 포함되었는지 확인
   * 프라이버시 보호: 민감한 정보 탐지로 추가 처리 필요 여부 판단
   *
   * @returns 민감한 정보 포함 시 true
   */
  hasSensitiveInfo(): boolean {
    if (this.comment == null || this.comment.length === 0) return false;

    // 이메일 패턴 검사
    const emailPattern = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;

    // 전화번호 패턴 검사 (한국 형식)
    const phonePattern = /(\d{2,3}[-.]?\d{3,4}[-.]?\d{4})|(\d{10,11})/;

    // URL 패턴 검사 (개인 블로그, SNS 등)
    const urlPattern = /https?:\/\/[^\s]+/;

    return (
      emailPattern.test(this.comment) ||
      phonePattern.test(this.comment) ||
      urlPattern.test(this.comment)
    );
  }

  /**
   * 필터링된 메타데이터 반환
   *
   * 의도: 민감한 정보를 제거한 안전한 메타데이터 제공
   * 프라이버시 보호: IP 주소, 세션 토큰 등 제거
   *
   * @returns 필터링된 메타데이터
   */
  getFilteredMetadata(): Record<string, unknown> {
    if (!this.metadata) return {};

    // 허용되는 메타데이터 키 목록
    const allowedKeys = [
      'analysisMode', // 분석 모드 (lite/pro)
      'userAgent', // 사용자 에이전트 (브라우저 정보)
      'viewport', // 화면 크기
      'language', // 브라우저 언어
      'timestamp', // 타임스탬프
      'deviceType', // 디바이스 타입
      'referrer', // 리퍼러 (개인정보 없는 경우만)
    ];

    const filtered: Record<string, unknown> = {};

    for (const key of allowedKeys) {
      if (key in this.metadata) {
        filtered[key] = this.metadata[key];
      }
    }

    return filtered;
  }

  /**
   * 피드백 요약 정보 생성
   *
   * 의도: 관리자 대시보드나 통계 분석용 요약 데이터 제공
   *
   * @returns 피드백 요약 정보
   */
  getSummary(): IFeedbackSummary {
    const summary: IFeedbackSummary = {
      id: this.id,
      type: this.feedbackType,
      rating: this.rating,
      hasComment: Boolean(this.comment),
      isResolved: this.isResolved,
      createdAt: this.createdAt,
    };

    if (this.metadata?.['analysisMode'] != null) {
      summary.analysisMode = this.metadata['analysisMode'] as string;
    }

    return summary;
  }

  /**
   * 정적 메서드: 새 피드백 ID 생성
   *
   * 의도: 일관된 ID 형식 보장 (fb_ 접두사 + UUID)
   *
   * @returns fb_ 접두사가 있는 새 피드백 ID
   */
  static generateId(): string {
    // 간단한 UUID 생성 (실제로는 crypto.randomUUID() 사용 권장)
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2);
    return `fb_${timestamp}_${random}`;
  }

  /**
   * 정적 메서드: 텍스트 해시 생성
   *
   * 의도: 일관된 해시 생성 방식 제공
   * 프라이버시 보호: 원문 대신 해시 저장
   *
   * @param text - 해시를 생성할 원본 텍스트
   * @returns SHA-256 해시 문자열
   */
  static async generateTextHash(text: Readonly<string>): Promise<string> {
    // Node.js 환경에서 crypto 모듈 사용
    const crypto = await import('crypto');
    return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
  }

  /**
   * 정적 메서드: 피드백 데이터 검증
   *
   * 의도: 외부에서 받은 데이터가 유효한 피드백 형식인지 검증
   *
   * @param data - 검증할 데이터
   * @returns 검증된 피드백 데이터
   * @throws 검증 실패 시 ZodError
   */
  static validate(data: Readonly<unknown>): IUserFeedbackType {
    return userFeedbackSchema.parse(data);
  }

  /**
   * JSON 직렬화
   *
   * 의도: API 응답이나 저장 시 일관된 형식 제공
   * 프라이버시 보호: 필터링된 메타데이터 사용
   */
  toJSON(): Record<string, unknown> {
    return {
      id: this.id,
      feedbackType: this.feedbackType,
      rating: this.rating,
      textHash: this.textHash,
      comment: this.comment,
      metadata: this.getFilteredMetadata(),
      isResolved: this.isResolved,
      createdAt: this.createdAt.toISOString(),
    };
  }
}

// 기본 내보내기
export default UserFeedback;

// ===== I-prefix 타입 별칭들 (하위 호환성) =====
export type IFeedbackSummary = FeedbackSummary;
