/**
 * 전역 에러 핸들러 미들웨어
 * Express.js 애플리케이션의 모든 에러를 중앙에서 처리
 * 보안을 고려한 에러 응답 및 상세 로깅
 * 성능 모니터링 통합
 */

import type {
  Request,
  Response,
  NextFunction,
  ErrorRequestHandler,
} from 'express';
import { ZodError } from 'zod';
import {
  typedLogger,
  createLogMetadata,
  createPerformanceLogMetadata,
} from '../utils/logger.js';
import { isProduction } from '../utils/config.js';
import { recordErrorMetric } from './performanceMonitoring.js';
// Express 타입 확장 적용
import '../types/express.js';

/**
 * 커스텀 에러 클래스
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly details?: unknown;

  constructor(
    message: string,
    statusCode: number = 500,
    isOperational: boolean = true,
    details?: unknown
  ) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.details = details;

    // 스택 트레이스에서 이 생성자 제거
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * HTTP 상태 코드별 에러 생성 헬퍼
 */
export class HttpErrors {
  static badRequest(
    message: string = '잘못된 요청입니다',
    details?: unknown
  ): AppError {
    return new AppError(message, 400, true, details);
  }

  static unauthorized(message = '인증이 필요합니다'): AppError {
    return new AppError(message, 401, true);
  }

  static forbidden(message = '권한이 없습니다'): AppError {
    return new AppError(message, 403, true);
  }

  static notFound(
    message: string = '요청한 리소스를 찾을 수 없습니다'
  ): AppError {
    return new AppError(message, 404, true);
  }

  static conflict(message = '리소스 충돌이 발생했습니다'): AppError {
    return new AppError(message, 409, true);
  }

  static unprocessableEntity(
    message: string = '처리할 수 없는 요청입니다',
    details?: unknown
  ): AppError {
    return new AppError(message, 422, true, details);
  }

  static tooManyRequests(message = '요청이 너무 많습니다'): AppError {
    return new AppError(message, 429, true);
  }

  static internalServerError(
    message: string = '서버 내부 오류가 발생했습니다'
  ): AppError {
    return new AppError(message, 500, false);
  }

  static notImplemented(
    message: string = '구현되지 않은 기능입니다'
  ): AppError {
    return new AppError(message, 501, true);
  }

  static serviceUnavailable(
    message: string = '서비스를 사용할 수 없습니다'
  ): AppError {
    return new AppError(message, 503, true);
  }
}

/**
 * 에러 타입 판별 및 표준화
 */
const normalizeError = (error: Readonly<unknown>): AppError => {
  // 이미 AppError인 경우
  if (error instanceof AppError) {
    return error;
  }

  // Zod 검증 에러
  if (error instanceof ZodError) {
    const details = error.errors.map(err => ({
      field: err.path.join('.'),
      message: err.message,
      code: err.code,
    }));

    return new AppError('입력 데이터 검증에 실패했습니다', 400, true, details);
  }

  // 일반 Error 객체
  if (error instanceof Error) {
    // 특정 에러 메시지 패턴 매칭
    if (error.message.includes('Cast to ObjectId failed')) {
      return HttpErrors.badRequest('잘못된 ID 형식입니다');
    }

    if (error.message.includes('duplicate key error')) {
      return HttpErrors.conflict('이미 존재하는 데이터입니다');
    }

    if (error.message.includes('validation failed')) {
      return HttpErrors.unprocessableEntity('데이터 검증에 실패했습니다');
    }

    if (error.message.includes('timeout')) {
      return new AppError('요청 시간이 초과되었습니다', 408, true);
    }

    if (
      error.message.includes('ECONNREFUSED') ||
      error.message.includes('ENOTFOUND')
    ) {
      return HttpErrors.serviceUnavailable('외부 서비스에 연결할 수 없습니다');
    }

    if (error.message.includes('EMFILE') || error.message.includes('ENFILE')) {
      return HttpErrors.serviceUnavailable('시스템 리소스가 부족합니다');
    }

    // 기본 서버 에러로 처리
    return new AppError(
      isProduction() ? '서버 내부 오류가 발생했습니다' : error.message,
      500,
      false
    );
  }

  // 알 수 없는 에러 타입
  return HttpErrors.internalServerError('알 수 없는 오류가 발생했습니다');
};

/**
 * 에러 응답 형식 인터페이스
 */
interface ErrorResponse {
  error: string;
  message: string;
  statusCode: number;
  timestamp: string;
  requestId?: string;
  details?: unknown;
  stack?: string;
}

// ===== I-prefix 타입 별칭들 (하위 호환성) =====
export type IErrorResponse = ErrorResponse;

/**
 * 에러 응답 생성
 */
const createErrorResponse = (
  error: Readonly<AppError>,
  requestId?: Readonly<string>
): IErrorResponse => {
  const response: IErrorResponse = {
    error: getErrorName(error.statusCode),
    message: error.message,
    statusCode: error.statusCode,
    timestamp: new Date().toISOString(),
  };

  if (requestId != null && requestId !== '') {
    response.requestId = requestId;
  }

  if (error.details != null && !isProduction()) {
    response.details = error.details;
  }

  if (!isProduction() && error.stack != null && error.stack !== '') {
    response.stack = error.stack;
  }

  return response;
};

/**
 * HTTP 상태 코드에서 에러 이름 추출
 */
const getErrorName = (statusCode: Readonly<number>): string => {
  const errorNames: Record<number, string> = {};
  errorNames[400] = 'Bad Request';
  errorNames[401] = 'Unauthorized';
  errorNames[403] = 'Forbidden';
  errorNames[404] = 'Not Found';
  errorNames[408] = 'Request Timeout';
  errorNames[409] = 'Conflict';
  errorNames[422] = 'Unprocessable Entity';
  errorNames[429] = 'Too Many Requests';
  errorNames[500] = 'Internal Server Error';
  errorNames[501] = 'Not Implemented';
  errorNames[503] = 'Service Unavailable';

  return errorNames[statusCode] ?? 'Unknown Error';
};

/**
 * 에러 심각도 분류
 */
const getErrorSeverity = (
  statusCode: Readonly<number>
): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' => {
  if (statusCode >= 500) {
    return statusCode === 503 ? 'HIGH' : 'CRITICAL'; // 서비스 불가는 HIGH, 나머지 서버 에러는 CRITICAL
  } else if (statusCode === 429) {
    return 'HIGH'; // 레이트 리밋은 HIGH
  } else if (statusCode >= 400) {
    return 'MEDIUM'; // 클라이언트 에러는 MEDIUM
  }
  return 'LOW';
};

/**
 * 전역 에러 핸들러 미들웨어
 */
export const errorHandler: ErrorRequestHandler = (
  error: Readonly<unknown>,
  req: Readonly<Request>,
  res: Readonly<Response>,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void => {
  const normalizedError = normalizeError(error);
  const requestId = req.requestId || (req.headers['x-request-id'] as string);

  // 성능 모니터링에 에러 기록
  try {
    if (normalizedError instanceof Error) {
      recordErrorMetric(normalizedError, req);
    }
  } catch (perfError) {
    // 성능 모니터링 실패가 원본 에러 처리를 방해하지 않도록
    typedLogger.warn('성능 모니터링 에러 기록 실패', {
      perfError: perfError as Error,
      originalError: normalizedError.message,
    });
  }

  // 에러 로깅을 위한 메타데이터 준비
  const responseTime = req.startTime ? Date.now() - req.startTime : undefined;

  const logMeta = createLogMetadata({
    requestId,
    ...(req.user?.id != null && { userId: req.user.id }),
    ...(req.ip != null && { ip: req.ip }),
    ...(req.get('User-Agent') != null && { userAgent: req.get('User-Agent') }),
    endpoint: req.originalUrl,
    method: req.method,
    statusCode: normalizedError.statusCode,
    error: normalizedError,
    severity: getErrorSeverity(normalizedError.statusCode),
    isOperational: normalizedError.isOperational,
    ...(responseTime !== undefined && { responseTime }),
  });

  if (normalizedError.statusCode >= 500) {
    // 서버 에러는 error 레벨로 로깅
    typedLogger.error(`서버 에러 발생: ${normalizedError.message}`, logMeta);
  } else if (normalizedError.statusCode >= 400) {
    // 클라이언트 에러는 warn 레벨로 로깅
    typedLogger.warn(`클라이언트 에러: ${normalizedError.message}`, logMeta);
  }

  // 보안 관련 에러는 별도 로깅
  if ([401, 403, 429].includes(normalizedError.statusCode)) {
    typedLogger.security(`보안 이벤트: ${normalizedError.message}`, logMeta);
  }

  // 성능 관련 에러 (타임아웃, 느린 응답 등) 추가 로깅
  if (
    normalizedError.statusCode === 408 ||
    (responseTime !== undefined && responseTime > 10000)
  ) {
    const perfLogMeta = createPerformanceLogMetadata({
      responseTime: typeof responseTime === 'number' ? responseTime : 0,
      method: req.method,
      endpoint: req.originalUrl,
      statusCode: normalizedError.statusCode,
      requestId: requestId ?? 'unknown',
      userAgent: req.get('User-Agent'),
      memoryUsage: 0, // 메모리 사용량 계산 로직 필요시 추가
      ...(req.user?.id != null && { userId: req.user.id }),
      ...(req.ip != null && { ip: req.ip }),
    });

    typedLogger.performance(
      `성능 이슈 감지: ${normalizedError.message}`,
      perfLogMeta
    );
  }

  // 에러 응답 생성 및 전송
  const errorResponse = createErrorResponse(normalizedError, requestId);

  // 응답 헤더 설정 (이미 응답이 시작된 경우 방지)
  if (!res.headersSent) {
    res.status(normalizedError.statusCode).json(errorResponse);
  }
};

/**
 * 404 에러 핸들러
 */
export const notFoundHandler = (
  req: Readonly<Request>,
  _res: Readonly<Response>,
  next: NextFunction
): void => {
  const error = HttpErrors.notFound(
    `경로 ${req.originalUrl}를 찾을 수 없습니다`
  );
  next(error);
};

/**
 * 비동기 라우트 핸들러 래퍼
 * Promise 에러를 자동으로 next()로 전달
 */
export const asyncHandler = (
  fn: (
    req: Readonly<Request>,
    res: Readonly<Response>,
    next: NextFunction
  ) => Promise<void>
) => {
  return (
    req: Readonly<Request>,
    res: Readonly<Response>,
    next: NextFunction
  ): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * 에러 복구 미들웨어
 * 특정 조건에서 에러를 복구하려고 시도
 */
export const errorRecoveryHandler = (
  error: Readonly<unknown>,
  req: Readonly<Request>,
  res: Readonly<Response>,
  next: NextFunction
): void => {
  const normalizedError = normalizeError(error);

  // 일시적인 서비스 오류의 경우 재시도 안내
  if (normalizedError.statusCode === 503) {
    const retryAfter = Math.floor(Math.random() * 60) + 30; // 30-90초 후 재시도
    res.set('Retry-After', retryAfter.toString());
  }

  // CORS 에러의 경우 추가 헤더 설정
  if (normalizedError.message.includes('CORS')) {
    res.set('Access-Control-Allow-Origin', req.headers.origin ?? '*');
    res.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }

  // 레이트 리밋의 경우 남은 시간 안내
  if (normalizedError.statusCode === 429) {
    res.set('X-RateLimit-Reset', (Date.now() + 15 * 60 * 1000).toString());
  }

  next(error);
};
