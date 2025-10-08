/**
 * 요청 로깅 미들웨어
 * 모든 HTTP 요청/응답을 구조화된 형태로 로깅
 * 성능 모니터링 및 보안 감사를 위한 상세 정보 수집
 */

import type { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { typedLogger, createHttpLogMetadata } from '../utils/logger.js';
import { isTest } from '../utils/config.js';
// Express 타입 확장 적용
import '../types/express.js';

/**
 * 민감한 헤더 필터링
 * 로그에 포함하지 않을 헤더들
 */
const SENSITIVE_HEADERS = new Set([
  'authorization',
  'cookie',
  'x-api-key',
  'x-auth-token',
  'x-access-token',
  'authentication',
]);

/**
 * 헤더 정보 정화 함수
 */
const sanitizeHeaders = (
  headers: Readonly<Record<string, unknown>>
): Record<string, unknown> => {
  const sanitized: Record<string, unknown> = {};

  Object.entries(headers).forEach(([key, value]) => {
    const lowerKey = key.toLowerCase();

    if (SENSITIVE_HEADERS.has(lowerKey)) {
      sanitized[key] = '[REDACTED]';
    } else {
      sanitized[key] = value;
    }
  });

  return sanitized;
};

/**
 * 민감한 쿼리 매개변수 필터링
 */
const SENSITIVE_QUERY_PARAMS = new Set([
  'token',
  'key',
  'secret',
  'password',
  'pass',
  'pwd',
  'auth',
]);

/**
 * 쿼리 매개변수 정화 함수
 */
const sanitizeQuery = (
  query: Readonly<Record<string, unknown>>
): Record<string, unknown> => {
  const sanitized: Record<string, unknown> = {};

  Object.entries(query).forEach(([key, value]) => {
    const lowerKey = key.toLowerCase();

    if (SENSITIVE_QUERY_PARAMS.has(lowerKey)) {
      sanitized[key] = '[REDACTED]';
    } else {
      sanitized[key] = value;
    }
  });

  return sanitized;
};

/**
 * 응답 크기 계산 함수
 */
const getResponseSize = (res: Readonly<Response>): number => {
  const contentLength = res.get('content-length');
  return contentLength != null && contentLength.length > 0
    ? parseInt(contentLength, 10)
    : 0;
};

/**
 * 사용자 에이전트 파싱
 */
const parseUserAgent = (
  userAgent?: Readonly<string>
): {
  browser?: string;
  os?: string;
  device?: string;
} => {
  if (userAgent == null || userAgent.length === 0) return {};

  // 간단한 사용자 에이전트 파싱 (실제 환경에서는 ua-parser-js 등 사용 권장)
  const browser = userAgent.includes('Chrome')
    ? 'Chrome'
    : userAgent.includes('Firefox')
      ? 'Firefox'
      : userAgent.includes('Safari')
        ? 'Safari'
        : userAgent.includes('Edge')
          ? 'Edge'
          : 'Unknown';

  const os = userAgent.includes('Windows')
    ? 'Windows'
    : userAgent.includes('Mac')
      ? 'macOS'
      : userAgent.includes('Linux')
        ? 'Linux'
        : userAgent.includes('Android')
          ? 'Android'
          : userAgent.includes('iOS')
            ? 'iOS'
            : 'Unknown';

  const device =
    userAgent.includes('Mobile') || userAgent.includes('Android')
      ? 'Mobile'
      : 'Desktop';

  return { browser, os, device };
};

/**
 * 요청 로깅 미들웨어
 */
export const requestLogger = (
  req: Readonly<Request>,
  res: Readonly<Response>,
  next: NextFunction
): void => {
  // 테스트 환경에서는 로깅 건너뛰기
  if (isTest()) {
    return next();
  }

  // 요청 ID 생성 및 시작 시간 기록
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (req as any).requestId = uuidv4();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (req as any).startTime = Date.now();

  // 응답 헤더에 요청 ID 추가
  res.set('X-Request-ID', req.requestId);

  // 사용자 에이전트 정보 파싱
  const userAgentInfo = parseUserAgent(req.get('User-Agent'));

  // 요청 시작 로그
  typedLogger.info('HTTP 요청 시작', {
    requestId: req.requestId,
    method: req.method,
    endpoint: req.originalUrl,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    ...userAgentInfo,
    headers: sanitizeHeaders(req.headers),
    query: sanitizeQuery(req.query as Record<string, unknown>),
    timestamp: new Date().toISOString(),
  });

  // 응답 완료 시 로깅
  res.on('finish', () => {
    try {
      // 응답 시간 계산
      const responseTime = Date.now() - req.startTime;
      const responseSize = getResponseSize(res);

      // 응답 완료 로그
      const logLevel = res.statusCode >= 400 ? 'warn' : 'info';
      const message = `HTTP 요청 완료 - ${req.method} ${req.originalUrl} - ${res.statusCode}`;

      const httpMeta = createHttpLogMetadata({
        requestId: req.requestId,
        method: req.method,
        endpoint: req.originalUrl,
        statusCode: res.statusCode,
        responseTime,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        responseSize,
        ...userAgentInfo,
        ...(req.user?.id != null && { userId: req.user.id }),
      });

      if (logLevel === 'warn') {
        typedLogger.warn(message, httpMeta);
      } else {
        typedLogger.http(message, httpMeta);
      }

      // 성능 이슈 감지 및 로깅
      if (responseTime > 1000) {
        // 1초 이상
        typedLogger.performance(
          `느린 응답 감지: ${req.method} ${req.originalUrl}`,
          {
            responseTime,
            endpoint: req.originalUrl,
            method: req.method,
            statusCode: res.statusCode,
            requestId: req.requestId,
            userAgent: req.get('User-Agent') ?? 'unknown',
            memoryUsage: 0, // 메모리 사용량은 performanceMonitoring에서 처리
          }
        );
      }

      // 보안 이벤트 감지
      if (res.statusCode === 401 || res.statusCode === 403) {
        typedLogger.security(
          `인증/권한 실패: ${req.method} ${req.originalUrl}`,
          {
            statusCode: res.statusCode,
            ip: req.ip,
            userAgent: req.get('User-Agent'),
            endpoint: req.originalUrl,
            requestId: req.requestId,
          }
        );
      }
    } catch (error) {
      // 로깅 에러가 서버 운영을 방해하지 않도록
      console.error('Request logging error:', error);
    }
  });

  next();
};
