/**
 * 공통 타입 정의
 * 프로젝트 전반에서 사용되는 TypeScript 타입들
 */

/**
 * API 응답 기본 형식
 */
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  timestamp: string;
  requestId?: string;
}

/**
 * 페이지네이션 메타데이터
 */
export interface PaginationMeta {
  page: number;
  limit: number;
  totalCount: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

/**
 * 페이지네이션된 응답
 */
export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  meta: PaginationMeta;
}

/**
 * 에러 응답
 */
export interface ErrorResponse extends ApiResponse {
  error: string;
  statusCode: number;
  details?: unknown;
  stack?: string;
}

/**
 * 검증 결과 인터페이스 (팩트체킹용)
 */
export interface FactCheckResult {
  id: string;
  claim: string;
  verdict: 'TRUE' | 'FALSE' | 'MIXED' | 'UNVERIFIED' | 'DISPUTED';
  confidence: number; // 0-1 사이
  sources: Source[];
  reasoning: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * 소스 정보
 */
export interface Source {
  id: string;
  title: string;
  url: string;
  publishedAt?: Date;
  credibility: number; // 0-1 사이
  relevance: number; // 0-1 사이
  type: 'NEWS' | 'ACADEMIC' | 'GOVERNMENT' | 'NGO' | 'OTHER';
}

/**
 * 사용자 정보 (향후 인증 기능용)
 */
export interface User {
  id: string;
  email: string;
  name?: string;
  role: 'USER' | 'MODERATOR' | 'ADMIN';
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Express Request 확장 인터페이스
 */
export interface ExpressRequest {
  user?: User;
  requestId: string;
  startTime: number;
}

/**
 * Express Request 확장
 */
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request extends ExpressRequest {}
  }

  // Node.js 환경변수 타입 정의
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace NodeJS {
    interface ProcessEnv {
      NODE_ENV: NodeEnvType;
      PORT?: string;
      LOG_LEVEL?: LogLevelType;
      TRUTHLENS_VERSION?: string;
      API_KEY?: string;
      JWT_SECRET?: string;
      DATABASE_URL?: string;
      REDIS_URL?: string;
      CACHE_TTL?: string;
      RATE_LIMIT_WINDOW?: string;
      RATE_LIMIT_MAX?: string;
      CORS_ORIGIN?: string;
      WEBHOOK_SECRET?: string;
      EMAIL_SERVICE_URL?: string;
      MONITORING_ENABLED?: string;
      ANALYTICS_ENABLED?: string;
      DEBUG?: string;
    }
  }
}

/**
 * SLA 설정 인터페이스
 */
export interface SLAConfig {
  availabilityTarget?: number;
  responseTimeTarget?: number;
  errorRateThreshold?: number;
  throughputMinimum?: number;
  memoryThreshold?: number;
  cpuThreshold?: number;
}

/**
 * 환경별 설정 타입
 */
export type NodeEnvType = 'development' | 'production' | 'test';
export type LogLevelType = 'error' | 'warn' | 'info' | 'debug' | 'silent';

// ===== I-prefix 타입 별칭들 (하위 호환성) =====
export type IApiResponse<T = unknown> = ApiResponse<T>;

/**
 * 보안 계약 인터페이스
 */
export interface SecurityContract {
  readonly ENCRYPTION_REQUIRED: true;
  readonly ACCESS_CONTROL_ENABLED: true;
  readonly AUDIT_LOGGING_ENABLED: true;
  readonly DATA_VALIDATION_REQUIRED: true;
  readonly SECURE_COMMUNICATION_ONLY: true;
  readonly SESSION_TIMEOUT_ENFORCED: true;
}

/**
 * 개인정보 보호 계약 인터페이스
 */
export interface PrivacyContract {
  readonly DATA_MINIMIZATION: true;
  readonly CONSENT_REQUIRED: true;
  readonly RIGHT_TO_DELETION: true;
  readonly DATA_PORTABILITY: true;
  readonly PRIVACY_BY_DESIGN: true;
  readonly RETENTION_LIMITS_ENFORCED: true;
}

/**
 * 성능 계약 인터페이스
 */
export interface PerformanceContract {
  readonly RESPONSE_TIME_SLA: number; // ms
  readonly THROUGHPUT_MINIMUM: number; // requests/minute
  readonly AVAILABILITY_TARGET: number; // percentage (0.999 = 99.9%)
  readonly ERROR_RATE_THRESHOLD: number; // percentage (0.01 = 1%)
  readonly RESOURCE_UTILIZATION_LIMIT: number; // percentage (0.8 = 80%)
  readonly SCALABILITY_GUARANTEED: true;
}

/**
 * 품질 계약 인터페이스
 */
export interface QualityContract {
  readonly CODE_COVERAGE_MINIMUM: number; // percentage (0.8 = 80%)
  readonly TEST_AUTOMATION_REQUIRED: true;
  readonly DOCUMENTATION_REQUIRED: true;
  readonly PEER_REVIEW_REQUIRED: true;
  readonly STANDARDS_COMPLIANCE: true;
  readonly CONTINUOUS_MONITORING: true;
}

/**
 * 신뢰성 계약 인터페이스
 */
export interface ReliabilityContract {
  readonly UPTIME_TARGET: number; // percentage (0.999 = 99.9%)
  readonly MTBF_MINIMUM: number; // Mean Time Between Failures (hours)
  readonly MTTR_MAXIMUM: number; // Mean Time To Recovery (minutes)
  readonly BACKUP_FREQUENCY: number; // hours
  readonly DISASTER_RECOVERY_ENABLED: true;
  readonly FAILOVER_AUTOMATIC: true;
}

// I-prefix 타입 별칭들
export type ISecurityContract = SecurityContract;
export type IPrivacyContract = PrivacyContract;
export type IPerformanceContract = PerformanceContract;
export type IQualityContract = QualityContract;
export type IReliabilityContract = ReliabilityContract;
