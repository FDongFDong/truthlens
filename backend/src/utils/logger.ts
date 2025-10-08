/**
 * 로거 유틸리티
 * Winston을 사용한 구조화된 로깅
 * 보안을 고려한 민감 정보 필터링
 */

import winston from 'winston';
import { config, isDevelopment, isTest } from './config';

/**
 * 로그 레벨 타입 정의
 */
export type LogLevelType = 'error' | 'warn' | 'info' | 'debug';

/**
 * 기본 로그 메타데이터 인터페이스
 * exactOptionalPropertyTypes 호환성을 위해 모든 필드를 선택적으로 정의
 */
export interface LogMetadata {
  userId?: string;
  requestId?: string;
  ip?: string;
  userAgent?: string;
  endpoint?: string;
  method?: string;
  statusCode?: number;
  responseTime?: number;
  error?: Error;
  [key: string]: unknown;
}

/**
 * 느슨한 로그 메타데이터 인터페이스 (undefined 허용)
 * 외부에서 전달되는 데이터를 위한 인터페이스
 */
export interface LooseLogMetadata {
  userId?: string | undefined;
  requestId?: string | undefined;
  ip?: string | undefined;
  userAgent?: string | undefined;
  endpoint?: string | undefined;
  method?: string | undefined;
  statusCode?: number | undefined;
  responseTime?: number | undefined;
  error?: Error | undefined;
  [key: string]: unknown;
}

/**
 * HTTP 요청 전용 메타데이터 인터페이스
 */
export interface HttpLogMetadata {
  method: string;
  endpoint: string;
  statusCode: number;
  responseTime: number;
  requestId: string;
  userId?: string;
  ip: string;
  userAgent: string;
  browser?: string;
  os?: string;
  device?: string;
  responseSize?: number;
  [key: string]: unknown;
}

/**
 * 성능 로그 전용 메타데이터 인터페이스
 */
export interface PerformanceLogMetadata {
  responseTime: number;
  method: string;
  endpoint: string;
  statusCode: number;
  requestId: string;
  userAgent: string;
  memoryUsage: number;
  userId?: string;
  ip?: string;
  [key: string]: unknown;
}

/**
 * 타입 가드 함수들
 */
const isString = (value: Readonly<unknown>): value is string => {
  return typeof value === 'string';
};

const isNumber = (value: Readonly<unknown>): value is number => {
  return typeof value === 'number';
};

const isError = (value: Readonly<unknown>): value is Error => {
  return value instanceof Error;
};

const isObject = (
  value: Readonly<unknown>
): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
};

/**
 * 로그 오브젝트 인터페이스
 */
interface LogObject {
  timestamp: string;
  level: string;
  message: string;
  meta?: Record<string, unknown>;
}

/**
 * 민감 정보 필터링 함수
 * 로그에서 비밀번호, 토큰 등 민감한 정보를 제거
 */
const sanitizeLogData = (data: Readonly<unknown>): unknown => {
  if (!isObject(data)) {
    if (Array.isArray(data)) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return data.map((item: any) => sanitizeLogData(item));
    }
    return data;
  }

  const sanitized: Record<string, unknown> = {};
  const sensitiveFields = [
    'password',
    'token',
    'secret',
    'key',
    'authorization',
    'cookie',
    'session',
  ];

  Object.entries(data).forEach(([key, value]) => {
    const lowerKey = key.toLowerCase();
    const isSensitive = sensitiveFields.some(field => lowerKey.includes(field));

    if (isSensitive) {
      sanitized[key] = '[REDACTED]';
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } else if (isObject(value as any) || Array.isArray(value)) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      sanitized[key] = sanitizeLogData(value as any);
    } else {
      sanitized[key] = value;
    }
  });

  return sanitized;
};

/**
 * 안전한 문자열 변환 함수
 */
const safeStringify = (value: Readonly<unknown>): string => {
  if (value === null || value === undefined) {
    return '';
  }
  if (isString(value)) {
    return value;
  }
  if (isNumber(value) || typeof value === 'boolean') {
    return String(value);
  }
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
};

/**
 * 커스텀 로그 포맷 정의
 */
const logFormat = winston.format.combine(
  winston.format.timestamp({
    format: 'YYYY-MM-DD HH:mm:ss.SSS',
  }),
  winston.format.errors({ stack: true }),
  winston.format.json(),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sanitizedMeta = sanitizeLogData(meta as any);
    const logObject: LogObject = {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      timestamp: safeStringify(timestamp as any),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      level: safeStringify(level as any),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      message: safeStringify(message as any),
    };

    if (
      sanitizedMeta !== null &&
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      isObject(sanitizedMeta as any) &&
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      Object.keys(sanitizedMeta as any).length > 0
    ) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      logObject.meta = sanitizedMeta as any;
    }
    return JSON.stringify(logObject);
  })
);

/**
 * 개발 환경용 간단한 포맷
 */
const devFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({
    format: 'HH:mm:ss',
  }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sanitizedMeta = sanitizeLogData(meta as any);
    const metaStr =
      sanitizedMeta !== null &&
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      isObject(sanitizedMeta as any) &&
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      Object.keys(sanitizedMeta as any).length > 0
        ? ` ${JSON.stringify(sanitizedMeta)}`
        : '';
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return `${safeStringify(timestamp as any)} [${safeStringify(level as any)}]: ${safeStringify(message as any)}${metaStr}`;
  })
);

/**
 * 로거 인스턴스 생성
 */
export const createLogger = (): winston.Logger => {
  const transports: winston.transport[] = [];

  // 테스트 환경이 아닌 경우에만 콘솔 출력
  if (!isTest()) {
    transports.push(
      new winston.transports.Console({
        format: isDevelopment() ? devFormat : logFormat,
      })
    );
  }

  // 프로덕션 환경에서는 파일 로그 추가
  if (!isDevelopment() && !isTest()) {
    transports.push(
      new winston.transports.File({
        filename: 'logs/error.log',
        level: 'error',
        format: logFormat,
        maxsize: 5242880, // 5MB
        maxFiles: 5,
      }),
      new winston.transports.File({
        filename: 'logs/combined.log',
        format: logFormat,
        maxsize: 5242880, // 5MB
        maxFiles: 5,
      })
    );
  }

  return winston.createLogger({
    level: config.logLevel,
    format: logFormat,
    transports,
    // 처리되지 않은 예외 및 Promise 거부 처리
    exceptionHandlers: !isTest()
      ? [
          new winston.transports.File({
            filename: 'logs/exceptions.log',
            format: logFormat,
          }),
        ]
      : [],
    rejectionHandlers: !isTest()
      ? [
          new winston.transports.File({
            filename: 'logs/rejections.log',
            format: logFormat,
          }),
        ]
      : [],
  });
};

/**
 * 메인 로거 인스턴스
 */
export const logger = createLogger();

/**
 * 타입 안전한 로그 메타데이터 생성 함수
 * exactOptionalPropertyTypes를 고려한 안전한 메타데이터 생성
 */
export const createLogMetadata = (
  metadata: Readonly<LooseLogMetadata> = {}
): LogMetadata => {
  const result: LogMetadata = {};

  // 정의된 값만 조건부로 추가
  if (metadata.userId !== undefined && isString(metadata.userId)) {
    result.userId = metadata.userId;
  }
  if (metadata.requestId !== undefined && isString(metadata.requestId)) {
    result.requestId = metadata.requestId;
  }
  if (metadata.ip !== undefined && isString(metadata.ip)) {
    result.ip = metadata.ip;
  }
  if (metadata.userAgent !== undefined && isString(metadata.userAgent)) {
    result.userAgent = metadata.userAgent;
  }
  if (metadata.endpoint !== undefined && isString(metadata.endpoint)) {
    result.endpoint = metadata.endpoint;
  }
  if (metadata.method !== undefined && isString(metadata.method)) {
    result.method = metadata.method;
  }
  if (metadata.statusCode !== undefined && isNumber(metadata.statusCode)) {
    result.statusCode = metadata.statusCode;
  }
  if (metadata.responseTime !== undefined && isNumber(metadata.responseTime)) {
    result.responseTime = metadata.responseTime;
  }
  if (metadata.error !== undefined && isError(metadata.error)) {
    result.error = metadata.error;
  }

  // 나머지 필드들 추가 (타입 가드 적용)
  const knownFields = new Set([
    'userId',
    'requestId',
    'ip',
    'userAgent',
    'endpoint',
    'method',
    'statusCode',
    'responseTime',
    'error',
  ]);

  Object.entries(metadata).forEach(([key, value]) => {
    if (!knownFields.has(key) && value !== undefined) {
      result[key] = value;
    }
  });

  return result;
};

/**
 * HTTP 메타데이터 생성 함수
 */
export const createHttpLogMetadata = (
  metadata: Readonly<{
    method: string;
    endpoint: string;
    statusCode: number;
    responseTime: number;
    requestId: string;
    ip?: string | undefined;
    userAgent?: string | undefined;
    browser?: string;
    os?: string;
    device?: string;
    responseSize?: number;
    userId?: string;
  }>
): HttpLogMetadata => {
  const result: HttpLogMetadata = {
    method: metadata.method,
    endpoint: metadata.endpoint,
    statusCode: metadata.statusCode,
    responseTime: metadata.responseTime,
    requestId: metadata.requestId,
    ip: metadata.ip ?? 'unknown',
    userAgent: metadata.userAgent ?? 'unknown',
  };

  if (metadata.browser !== undefined) result.browser = metadata.browser;
  if (metadata.os !== undefined) result.os = metadata.os;
  if (metadata.device !== undefined) result.device = metadata.device;
  if (metadata.responseSize !== undefined)
    result.responseSize = metadata.responseSize;
  if (metadata.userId !== undefined) result.userId = metadata.userId;

  return result;
};

/**
 * 성능 메타데이터 생성 함수
 */
export const createPerformanceLogMetadata = (
  metadata: Readonly<{
    responseTime: number;
    method: string;
    endpoint: string;
    statusCode: number;
    requestId: string;
    userAgent?: string | undefined;
    memoryUsage: number;
    userId?: string;
    ip?: string;
  }>
): PerformanceLogMetadata => {
  return {
    responseTime: metadata.responseTime,
    method: metadata.method,
    endpoint: metadata.endpoint,
    statusCode: metadata.statusCode,
    requestId: metadata.requestId,
    userAgent: metadata.userAgent ?? 'unknown',
    memoryUsage: metadata.memoryUsage,
    ...(metadata.userId != null && { userId: metadata.userId }),
    ...(metadata.ip != null && { ip: metadata.ip }),
  };
};

/**
 * 타입 안전한 로깅 헬퍼 클래스
 */
class Logger {
  private readonly _winston: winston.Logger;

  constructor(winstonLogger: Readonly<winston.Logger>) {
    this._winston = winstonLogger;
  }

  /**
   * 에러 로그
   */
  error(message: Readonly<string>, meta?: Readonly<LooseLogMetadata>): void {
    const safeMetadata = meta != null ? createLogMetadata(meta) : undefined;
    this._winston.error(message, safeMetadata);
  }

  /**
   * 경고 로그
   */
  warn(message: Readonly<string>, meta?: Readonly<LooseLogMetadata>): void {
    const safeMetadata = meta != null ? createLogMetadata(meta) : undefined;
    this._winston.warn(message, safeMetadata);
  }

  /**
   * 정보 로그
   */
  info(message: Readonly<string>, meta?: Readonly<LooseLogMetadata>): void {
    const safeMetadata = meta != null ? createLogMetadata(meta) : undefined;
    this._winston.info(message, safeMetadata);
  }

  /**
   * 디버그 로그
   */
  debug(message: Readonly<string>, meta?: Readonly<LooseLogMetadata>): void {
    const safeMetadata = meta != null ? createLogMetadata(meta) : undefined;
    this._winston.debug(message, safeMetadata);
  }

  /**
   * HTTP 요청 로그
   */
  http(message: Readonly<string>, meta: Readonly<HttpLogMetadata>): void {
    const safeMetadata = createLogMetadata(meta);
    this._winston.info(message, safeMetadata);
  }

  /**
   * 보안 관련 로그 (항상 기록)
   */
  security(message: Readonly<string>, meta?: Readonly<LooseLogMetadata>): void {
    const safeMetadata = meta != null ? createLogMetadata(meta) : undefined;
    this._winston.error(`[SECURITY] ${message}`, safeMetadata);
  }

  /**
   * 성능 관련 로그
   */
  performance(
    message: Readonly<string>,
    meta: Readonly<PerformanceLogMetadata>
  ): void {
    if (meta.responseTime > 1000) {
      // 1초 이상인 경우만 로그
      const safeMetadata = createLogMetadata(meta);
      this._winston.warn(`[PERFORMANCE] ${message}`, safeMetadata);
    }
  }
}

/**
 * 타입 안전한 로거 내보내기
 */
export const typedLogger = new Logger(logger);

// 기본 로거도 함께 내보내기 (호환성)
export default logger;

// ===== I-prefix 타입 별칭들 (하위 호환성) =====
export type ILogObject = LogObject;
export type ILogMetadata = LogMetadata;
export type ILooseLogMetadata = LooseLogMetadata;
export type IHttpLogMetadata = HttpLogMetadata;
export type IPerformanceLogMetadata = PerformanceLogMetadata;
