/**
 * UserSessionService 계약 인터페이스
 * T025: 세션 관리 서비스의 핵심 보안 계약 정의
 */
import { z } from 'zod';

/**
 * 세션 생성 요청 스키마
 */
export const SessionCreateRequestSchema = z.object({
  userId: z.string().uuid('유효한 UUID 형식이어야 합니다'),
  userAgent: z.string().min(1, 'User Agent는 필수입니다').max(500),
  ipAddress: z.string().ip('유효한 IP 주소여야 합니다'),
  csrfToken: z.string().min(32, 'CSRF 토큰은 최소 32자여야 합니다'),
  fingerprint: z.string().optional(),
});

export type SessionCreateRequest = z.infer<typeof SessionCreateRequestSchema>;

/**
 * 세션 정보 스키마
 */
export const SessionInfoSchema = z.object({
  sessionId: z.string().uuid('유효한 세션 ID여야 합니다'),
  userId: z.string().uuid('유효한 사용자 ID여야 합니다'),
  createdAt: z.date(),
  lastAccessedAt: z.date(),
  expiresAt: z.date(),
  isActive: z.boolean(),
  ipAddress: z.string().ip(),
  userAgent: z.string(),
  csrfToken: z.string(),
  refreshCount: z.number().int().min(0),
});

export type SessionInfo = z.infer<typeof SessionInfoSchema>;

/**
 * 세션 검증 결과 스키마
 */
export const SessionValidationResultSchema = z.object({
  isValid: z.boolean(),
  sessionInfo: SessionInfoSchema.optional(),
  reason: z
    .enum([
      'VALID',
      'EXPIRED',
      'NOT_FOUND',
      'INVALID_CSRF',
      'IP_MISMATCH',
      'CONCURRENT_LIMIT',
      'SUSPICIOUS_ACTIVITY',
    ])
    .optional(),
});

export type SessionValidationResult = z.infer<
  typeof SessionValidationResultSchema
>;

/**
 * 보안 계약 정의
 */
export interface SecurityContract {
  /** 세션 만료 시간 (밀리초) */
  readonly SESSION_EXPIRE_TIME: 3600000; // 1시간
  /** 세션 갱신 임계 시간 (밀리초) */
  readonly SESSION_REFRESH_THRESHOLD: 1800000; // 30분
  /** 최대 동시 세션 수 */
  readonly MAX_CONCURRENT_SESSIONS: 3;
  /** CSRF 토큰 길이 */
  readonly CSRF_TOKEN_LENGTH: 64;
  /** 의심 활동 임계값 */
  readonly SUSPICIOUS_ACTIVITY_THRESHOLD: 10;
}

/**
 * 프라이버시 계약 정의
 */
export interface PrivacyContract {
  /** IP 주소 해싱 저장 */
  readonly HASH_IP_ADDRESSES: true;
  /** User Agent 단축 저장 */
  readonly TRUNCATE_USER_AGENT: true;
  /** 세션 로그 보존 기간 (일) */
  readonly LOG_RETENTION_DAYS: 30;
  /** 개인 식별 정보 최소화 */
  readonly MINIMIZE_PII: true;
}

/**
 * 성능 계약 정의
 */
export interface PerformanceContract {
  /** 세션 생성 최대 응답 시간 (밀리초) */
  readonly CREATE_MAX_RESPONSE_TIME: 200;
  /** 세션 검증 최대 응답 시간 (밀리초) */
  readonly VALIDATE_MAX_RESPONSE_TIME: 100;
  /** 세션 새로고침 최대 응답 시간 (밀리초) */
  readonly REFRESH_MAX_RESPONSE_TIME: 150;
}

// I-prefix 타입 별칭 (하위 호환성)
export type ISecurityContract = SecurityContract;
export type IPrivacyContract = PrivacyContract;
export type IPerformanceContract = PerformanceContract;

/**
 * UserSessionService 계약 인터페이스
 */
export interface UserSessionService
  extends ISecurityContract,
    IPrivacyContract,
    IPerformanceContract {
  /**
   * 새 세션 생성
   * @param request 세션 생성 요청
   * @returns 생성된 세션 정보
   * @throws {ValidationError} 입력 데이터 검증 실패 시
   * @throws {SecurityError} 보안 정책 위반 시
   * @throws {ConcurrencyError} 동시 세션 제한 초과 시
   */
  createSession(request: Readonly<SessionCreateRequest>): Promise<SessionInfo>;

  /**
   * 세션 유효성 검증
   * @param sessionId 세션 ID
   * @param csrfToken CSRF 토큰
   * @param ipAddress 클라이언트 IP
   * @returns 검증 결과
   * @throws {SecurityError} 보안 위험 감지 시
   */
  validateSession(
    sessionId: string,
    csrfToken: string,
    ipAddress: string
  ): Promise<SessionValidationResult>;

  /**
   * 세션 새로고침
   * @param sessionId 기존 세션 ID
   * @returns 갱신된 세션 정보
   * @throws {SessionError} 세션 갱신 실패 시
   */
  refreshSession(sessionId: Readonly<string>): Promise<SessionInfo>;

  /**
   * 세션 종료
   * @param sessionId 세션 ID
   * @returns 종료 성공 여부
   */
  destroySession(sessionId: Readonly<string>): Promise<boolean>;

  /**
   * 사용자 모든 세션 종료
   * @param userId 사용자 ID
   * @returns 종료된 세션 수
   */
  destroyAllUserSessions(userId: Readonly<string>): Promise<number>;

  /**
   * 만료된 세션 정리
   * @returns 정리된 세션 수
   */
  cleanupExpiredSessions(): Promise<number>;

  /**
   * 세션 통계 조회
   * @returns 세션 관련 통계
   */
  getSessionStats(): Promise<{
    activeSessions: number;
    totalSessions: number;
    averageSessionDuration: number;
    securityIncidents: number;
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

export class SecurityError extends Error {
  constructor(
    message: string,
    public threatLevel?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
  ) {
    super(message);
    this.name = 'SecurityError';
  }
}

export class ConcurrencyError extends Error {
  constructor(
    message: string,
    public currentSessions?: number
  ) {
    super(message);
    this.name = 'ConcurrencyError';
  }
}

export class SessionError extends Error {
  constructor(
    message: string,
    public sessionId?: string
  ) {
    super(message);
    this.name = 'SessionError';
  }
}

// I-prefix 타입 별칭 추가 (하위 호환성)
export type IUserSessionService = UserSessionService;
export type ISessionCreateRequest = SessionCreateRequest;
export type ISessionInfo = SessionInfo;
export type ISessionValidationResult = SessionValidationResult;
