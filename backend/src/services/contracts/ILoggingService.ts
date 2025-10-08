/**
 * Logging Service Contract
 * T031: 로깅 및 모니터링 계약 테스트
 *
 * 헌법 준수:
 * - 운영 안정성: 모니터링, 로깅 강화
 * - 보안 설정: 보안 이벤트 로깅, 민감 정보 보호
 * - 성능 목표: 비동기 로깅, 버퍼링
 */

export type LogLevel =
  | 'error'
  | 'warn'
  | 'info'
  | 'http'
  | 'verbose'
  | 'debug'
  | 'silly';

export interface LogContext {
  /** 사용자 ID */
  userId?: string;
  /** 세션 ID */
  sessionId?: string;
  /** 요청 ID */
  requestId?: string;
  /** IP 주소 */
  ipAddress?: string;
  /** 사용자 에이전트 */
  userAgent?: string;
  /** 추가 컨텍스트 */
  [key: string]: unknown;
}

export interface SecurityEvent {
  /** 이벤트 타입 */
  type:
    | 'authentication'
    | 'authorization'
    | 'data_access'
    | 'suspicious_activity'
    | 'security_violation';
  /** 심각도 수준 */
  severity: 'low' | 'medium' | 'high' | 'critical';
  /** 이벤트 설명 */
  description: string;
  /** 위험 점수 (0-10) */
  riskScore: number;
  /** 연관 사용자 */
  userId?: string;
  /** 연관 IP 주소 */
  ipAddress?: string;
  /** 추가 메타데이터 */
  metadata?: Record<string, unknown>;
}

export interface PerformanceMetric {
  /** 메트릭 이름 */
  name: string;
  /** 메트릭 타입 */
  type: 'counter' | 'gauge' | 'histogram' | 'summary';
  /** 메트릭 값 */
  value: number;
  /** 측정 단위 */
  unit?: string;
  /** 태그들 */
  tags?: Record<string, string>;
  /** 타임스탬프 */
  timestamp?: Date;
}

export interface LoggingOptions {
  /** 로그 레벨 */
  level: LogLevel;
  /** 출력 형식 (json, pretty) */
  format: 'json' | 'pretty';
  /** 파일 출력 활성화 */
  enableFile?: boolean;
  /** 콘솔 출력 활성화 */
  enableConsole?: boolean;
  /** 원격 전송 활성화 */
  enableRemote?: boolean;
  /** 로그 파일 경로 */
  filePath?: string;
  /** 파일 로테이션 설정 */
  rotation?: {
    maxSize: string;
    maxFiles: number;
    maxAge: string;
  };
  /** 원격 엔드포인트 */
  remoteEndpoint?: string;
  /** 버퍼 크기 */
  bufferSize?: number;
  /** 플러시 간격 (ms) */
  flushInterval?: number;
}

export interface LoggingMetrics {
  /** 총 로그 수 */
  totalLogs: number;
  /** 레벨별 로그 수 */
  logsByLevel: Record<LogLevel, number>;
  /** 초당 로그 수 */
  logsPerSecond: number;
  /** 에러 로그 비율 */
  errorRate: number;
  /** 보안 이벤트 수 */
  securityEvents: number;
  /** 성능 메트릭 수 */
  performanceMetrics: number;
  /** 버퍼 사용률 */
  bufferUtilization: number;
  /** 원격 전송 성공률 */
  remoteSuccessRate: number;
  /** 마지막 플러시 시간 */
  lastFlush: Date;
}

export interface LoggingEvents {
  /** 로그 레벨 변경 */
  'log:level-changed': (oldLevel: LogLevel, newLevel: LogLevel) => void;
  /** 보안 이벤트 발생 */
  'log:security-event': (event: SecurityEvent) => void;
  /** 성능 임계값 초과 */
  'log:performance-threshold': (
    metric: PerformanceMetric,
    threshold: number
  ) => void;
  /** 로그 전송 실패 */
  'log:transmission-failed': (error: Error, logCount: number) => void;
  /** 버퍼 용량 초과 */
  'log:buffer-overflow': (droppedLogs: number) => void;
}

export interface LoggingService {
  /**
   * 로깅 서비스 초기화
   */
  initialize(options: Readonly<LoggingOptions>): Promise<void>;

  /**
   * 에러 로그
   */
  error(message: string, error?: Error, context?: LogContext): void;

  /**
   * 경고 로그
   */
  warn(message: string, context?: LogContext): void;

  /**
   * 정보 로그
   */
  info(message: string, context?: LogContext): void;

  /**
   * HTTP 요청 로그
   */
  http(message: string, context?: LogContext): void;

  /**
   * 디버그 로그
   */
  debug(message: string, context?: LogContext): void;

  /**
   * 구조화된 로그
   */
  log(
    level: LogLevel,
    message: string,
    data?: Record<string, unknown>,
    context?: LogContext
  ): void;

  /**
   * 보안 이벤트 로그
   */
  logSecurityEvent(event: SecurityEvent, context?: LogContext): void;

  /**
   * 성능 메트릭 로그
   */
  logPerformanceMetric(metric: PerformanceMetric, context?: LogContext): void;

  /**
   * 사용자 활동 로그
   */
  logUserActivity(
    action: string,
    userId: string,
    details?: Record<string, unknown>,
    context?: LogContext
  ): void;

  /**
   * API 응답 시간 로그
   */
  logApiResponse(
    method: string,
    endpoint: string,
    statusCode: number,
    responseTime: number,
    context?: LogContext
  ): void;

  /**
   * 데이터베이스 쿼리 로그
   */
  logDatabaseQuery(
    query: string,
    executionTime: number,
    affectedRows?: number,
    context?: LogContext
  ): void;

  /**
   * 로그 레벨 동적 변경
   */
  setLevel(level: Readonly<LogLevel>): void;

  /**
   * 현재 로그 레벨 조회
   */
  getLevel(): LogLevel;

  /**
   * 로그 검색
   * @param query 검색 쿼리
   * @param options 검색 옵션 (시간 범위, 레벨 등)
   */
  searchLogs(
    query: string,
    options?: {
      startTime?: Date;
      endTime?: Date;
      level?: LogLevel;
      limit?: number;
    }
  ): Promise<unknown[]>;

  /**
   * 로그 통계 조회
   * @param timeRange 시간 범위 (시간 단위)
   */
  getLogStatistics(
    timeRange: Readonly<number>
  ): Promise<Record<string, number>>;

  /**
   * 버퍼 강제 플러시
   */
  flush(): Promise<void>;

  /**
   * 로그 파일 아카이브
   * @param archivePath 아카이브 경로
   */
  archive(archivePath: Readonly<string>): Promise<void>;

  /**
   * 로그 파일 정리
   * @param retentionDays 보존 기간 (일)
   */
  cleanup(retentionDays: Readonly<number>): Promise<void>;

  /**
   * 서비스 메트릭 조회
   */
  getMetrics(): LoggingMetrics;

  /**
   * 이벤트 구독
   */
  on<K extends keyof LoggingEvents>(event: K, listener: LoggingEvents[K]): void;

  /**
   * 이벤트 구독 해제
   */
  off<K extends keyof LoggingEvents>(
    event: K,
    listener: LoggingEvents[K]
  ): void;

  /**
   * 서비스 종료
   */
  shutdown(): Promise<void>;
}

// I-prefix 타입 별칭 (하위 호환성)
export type ILoggingService = LoggingService;
export type ILogContext = LogContext;
export type ISecurityEvent = SecurityEvent;
export type IPerformanceMetric = PerformanceMetric;
export type ILoggingOptions = LoggingOptions;
export type ILoggingMetrics = LoggingMetrics;
export type ILoggingEvents = LoggingEvents;
