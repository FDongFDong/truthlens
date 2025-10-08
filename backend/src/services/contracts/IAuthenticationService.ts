/**
 * AuthenticationService 계약 인터페이스
 * T026: 인증/인가 서비스의 핵심 보안 계약 정의
 */
import { z } from 'zod';
import type {
  IPrivacyContract,
  ISecurityContract,
  IPerformanceContract,
} from '../../types/index.js';

/**
 * 사용자 로그인 요청 스키마
 */
export const LoginRequestSchema = z.object({
  email: z.string().email('유효한 이메일 주소여야 합니다'),
  password: z.string().min(8, '비밀번호는 최소 8자여야 합니다').max(128),
  mfaCode: z.string().length(6, 'MFA 코드는 6자리여야 합니다').optional(),
  deviceFingerprint: z.string().optional(),
  ipAddress: z.string().ip('유효한 IP 주소여야 합니다'),
  userAgent: z.string().min(1).max(500),
});

export type LoginRequest = z.infer<typeof LoginRequestSchema>;

/**
 * 사용자 등록 요청 스키마
 */
export const RegisterRequestSchema = z
  .object({
    email: z.string().email('유효한 이메일 주소여야 합니다'),
    password: z
      .string()
      .min(12, '비밀번호는 최소 12자여야 합니다')
      .max(128)
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
        '비밀번호는 대문자, 소문자, 숫자, 특수문자를 포함해야 합니다'
      ),
    confirmPassword: z.string(),
    firstName: z.string().min(1).max(50).optional(),
    lastName: z.string().min(1).max(50).optional(),
    acceptTerms: z
      .boolean()
      .refine(val => val === true, '이용약관 동의는 필수입니다'),
    acceptPrivacy: z
      .boolean()
      .refine(val => val === true, '개인정보 처리방침 동의는 필수입니다'),
  })
  .refine(data => data.password === data.confirmPassword, {
    message: '비밀번호 확인이 일치하지 않습니다',
    path: ['confirmPassword'],
  });

export type RegisterRequest = z.infer<typeof RegisterRequestSchema>;

/**
 * JWT 토큰 정보 스키마
 */
export const TokenInfoSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  tokenType: z.literal('Bearer'),
  expiresIn: z.number().positive(),
  scope: z.array(z.string()),
  issuedAt: z.date(),
});

export type TokenInfo = z.infer<typeof TokenInfoSchema>;

/**
 * 인증 결과 스키마
 */
export const AuthenticationResultSchema = z.object({
  success: z.boolean(),
  userId: z.string().uuid().optional(),
  tokens: TokenInfoSchema.optional(),
  mfaRequired: z.boolean(),
  mfaToken: z.string().optional(),
  reason: z
    .enum([
      'SUCCESS',
      'INVALID_CREDENTIALS',
      'ACCOUNT_LOCKED',
      'MFA_REQUIRED',
      'EMAIL_NOT_VERIFIED',
      'TOO_MANY_ATTEMPTS',
      'SUSPICIOUS_ACTIVITY',
    ])
    .optional(),
  lockoutExpiresAt: z.date().optional(),
});

export type AuthenticationResult = z.infer<typeof AuthenticationResultSchema>;

/**
 * 사용자 권한 스키마
 */
export const UserPermissionsSchema = z.object({
  userId: z.string().uuid(),
  roles: z.array(z.string()),
  permissions: z.array(z.string()),
  scopes: z.array(z.string()),
  isEmailVerified: z.boolean(),
  isMfaEnabled: z.boolean(),
  accountStatus: z.enum(['ACTIVE', 'SUSPENDED', 'LOCKED', 'PENDING']),
});

export type UserPermissions = z.infer<typeof UserPermissionsSchema>;

/**
 * 보안 계약 정의
 */
export interface SecurityContract {
  /** JWT 액세스 토큰 만료 시간 (밀리초) */
  readonly ACCESS_TOKEN_EXPIRE_TIME: 900000; // 15분
  /** JWT 리프레시 토큰 만료 시간 (밀리초) */
  readonly REFRESH_TOKEN_EXPIRE_TIME: 604800000; // 7일
  /** 비밀번호 해시 라운드 수 */
  readonly BCRYPT_ROUNDS: 12;
  /** 로그인 실패 최대 시도 횟수 */
  readonly MAX_LOGIN_ATTEMPTS: 5;
  /** 계정 잠금 시간 (밀리초) */
  readonly ACCOUNT_LOCKOUT_TIME: 1800000; // 30분
  /** MFA 설정 강제 여부 */
  readonly REQUIRE_MFA_FOR_ADMIN: true;
  /** JWT 서명 알고리즘 */
  readonly JWT_ALGORITHM: 'RS256';
}

/**
 * 프라이버시 계약 정의
 */
export interface PrivacyContract {
  /** 비밀번호 평문 저장 금지 */
  readonly NO_PLAINTEXT_PASSWORDS: true;
  /** 로그인 시도 로그 보존 기간 (일) */
  readonly LOGIN_LOG_RETENTION_DAYS: 90;
  /** 개인정보 최소 수집 */
  readonly MINIMAL_DATA_COLLECTION: true;
  /** 이메일 검증 필수 */
  readonly REQUIRE_EMAIL_VERIFICATION: true;
}

/**
 * 성능 계약 정의
 */
export interface PerformanceContract {
  /** 로그인 최대 응답 시간 (밀리초) */
  readonly LOGIN_MAX_RESPONSE_TIME: 500;
  /** 토큰 검증 최대 응답 시간 (밀리초) */
  readonly TOKEN_VERIFY_MAX_RESPONSE_TIME: 100;
  /** 권한 확인 최대 응답 시간 (밀리초) */
  readonly PERMISSION_CHECK_MAX_RESPONSE_TIME: 50;
}

/**
 * AuthenticationService 계약 인터페이스
 */
export interface AuthenticationService
  extends ISecurityContract,
    IPrivacyContract,
    IPerformanceContract {
  /**
   * 사용자 로그인
   * @param request 로그인 요청 데이터
   * @returns 인증 결과
   * @throws {ValidationError} 입력 데이터 검증 실패 시
   * @throws {SecurityError} 보안 위험 감지 시
   * @throws {RateLimitError} 요청 제한 초과 시
   */
  login(request: Readonly<LoginRequest>): Promise<AuthenticationResult>;

  /**
   * 사용자 등록
   * @param request 등록 요청 데이터
   * @returns 등록 결과 (이메일 검증 필요)
   * @throws {ValidationError} 입력 데이터 검증 실패 시
   * @throws {ConflictError} 이메일 중복 시
   */
  register(request: Readonly<RegisterRequest>): Promise<{
    success: boolean;
    userId?: string;
    emailVerificationRequired: boolean;
  }>;

  /**
   * JWT 토큰 검증
   * @param token JWT 액세스 토큰
   * @returns 토큰 유효성 및 사용자 정보
   * @throws {TokenError} 토큰 오류 시
   */
  verifyToken(token: Readonly<string>): Promise<{
    valid: boolean;
    userId?: string;
    permissions?: UserPermissions;
    reason?: string;
  }>;

  /**
   * 토큰 갱신
   * @param refreshToken 리프레시 토큰
   * @returns 새로운 토큰 정보
   * @throws {TokenError} 토큰 갱신 실패 시
   */
  refreshToken(refreshToken: Readonly<string>): Promise<TokenInfo>;

  /**
   * 로그아웃
   * @param userId 사용자 ID
   * @param tokenJti 토큰 JTI (블랙리스트용)
   * @returns 로그아웃 성공 여부
   */
  logout(userId: string, tokenJti?: string): Promise<boolean>;

  /**
   * 사용자 권한 확인
   * @param userId 사용자 ID
   * @param permission 확인할 권한
   * @returns 권한 보유 여부
   */
  hasPermission(userId: string, permission: string): Promise<boolean>;

  /**
   * 비밀번호 변경
   * @param userId 사용자 ID
   * @param currentPassword 현재 비밀번호
   * @param newPassword 새 비밀번호
   * @returns 변경 성공 여부
   * @throws {ValidationError} 비밀번호 정책 위반 시
   */
  changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<boolean>;

  /**
   * 이메일 검증
   * @param token 이메일 검증 토큰
   * @returns 검증 결과
   */
  verifyEmail(token: Readonly<string>): Promise<{
    success: boolean;
    userId?: string;
  }>;

  /**
   * MFA 설정
   * @param userId 사용자 ID
   * @returns MFA 설정 정보 (QR 코드 등)
   */
  setupMFA(userId: Readonly<string>): Promise<{
    secret: string;
    qrCodeUrl: string;
    backupCodes: string[];
  }>;

  /**
   * MFA 검증
   * @param userId 사용자 ID
   * @param code MFA 코드
   * @returns 검증 결과
   */
  verifyMFA(userId: string, code: string): Promise<boolean>;

  /**
   * 인증 통계 조회
   * @returns 인증 관련 통계
   */
  getAuthStats(): Promise<{
    totalLogins: number;
    failedAttempts: number;
    lockedAccounts: number;
    mfaAdoption: number;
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

export class RateLimitError extends Error {
  constructor(
    message: string,
    public retryAfter?: number
  ) {
    super(message);
    this.name = 'RateLimitError';
  }
}

export class ConflictError extends Error {
  constructor(
    message: string,
    public conflictField?: string
  ) {
    super(message);
    this.name = 'ConflictError';
  }
}

export class TokenError extends Error {
  constructor(
    message: string,
    public tokenType?: 'ACCESS' | 'REFRESH' | 'EMAIL' | 'MFA'
  ) {
    super(message);
    this.name = 'TokenError';
  }
}
