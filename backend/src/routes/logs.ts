/**
 * 로그 수집 API
 * 클라이언트 측 에러 및 이벤트 로깅
 */

import { Router } from 'express';
import { z } from 'zod';
import { typedLogger, createLogMetadata } from '../utils/logger.js';
import { performanceMonitor } from '../services/PerformanceMonitoringService.js';
import type { IApiResponse } from '../types/index.js';

const router = Router();

/**
 * 클라이언트 에러 로그 스키마
 */
const errorLogSchema = z.object({
  message: z.string().min(1).max(1000),
  level: z.enum(['error', 'warn', 'info']),
  error: z
    .object({
      name: z.string().optional(),
      message: z.string().optional(),
      stack: z.string().optional(),
      code: z.string().optional(),
    })
    .optional(),
  context: z
    .object({
      url: z.string().optional(),
      userAgent: z.string().optional(),
      timestamp: z.string().optional(),
      userId: z.string().optional(),
      sessionId: z.string().optional(),
      component: z.string().optional(),
      action: z.string().optional(),
    })
    .optional(),
  fingerprint: z.string().optional(),
  tags: z.array(z.string()).optional(),
});

/**
 * 클라이언트 에러 로깅
 * POST /api/v1/logs/errors
 */
// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
router.post('/errors', async (req, res): Promise<void> => {
  const startTime = Date.now();

  try {
    // 요청 검증
    const parseResult = errorLogSchema.safeParse(req.body);
    if (!parseResult.success) {
      const fieldErrors = parseResult.error.flatten().fieldErrors;
      const firstError =
        fieldErrors.message?.[0] ??
        fieldErrors.level?.[0] ??
        'Invalid error log data';

      const response: IApiResponse<null> = {
        success: false,
        error: firstError,
        message: '에러 로그 데이터가 유효하지 않습니다.',
        timestamp: new Date().toISOString(),
        requestId: req.requestId,
      };
      res.status(400).json(response);
      return;
    }

    const errorLogData = parseResult.data;

    // 로그 메타데이터 구성 (ILooseLogMetadata 호환)
    const logMeta = createLogMetadata({
      requestId: req.requestId,
      userId: req.user?.id ?? errorLogData.context?.userId,
      userAgent: req.get('User-Agent'),
      endpoint: errorLogData.context?.url,
      method: 'CLIENT_LOG',
    });

    // 에러 객체가 있는 경우 실제 Error 인스턴스 생성
    let clientError: Error | undefined;
    if (errorLogData.error) {
      clientError = new Error(
        errorLogData.error.message ?? errorLogData.message
      );
      if (
        errorLogData.error.name != null &&
        errorLogData.error.name.length > 0
      ) {
        clientError.name = errorLogData.error.name;
      }
      if (
        errorLogData.error.stack != null &&
        errorLogData.error.stack.length > 0
      ) {
        clientError.stack = errorLogData.error.stack;
      }
    }

    // 심각도에 따른 로깅
    switch (errorLogData.level) {
      case 'error':
        if (clientError) {
          const errorLogMeta = createLogMetadata({
            ...logMeta,
            error: clientError,
          });
          typedLogger.error(
            `[CLIENT ERROR] ${errorLogData.message}`,
            errorLogMeta
          );

          // 심각한 클라이언트 에러의 경우 성능 모니터링에도 기록
          performanceMonitor.recordError(clientError, {
            endpoint: errorLogData.context?.url ?? 'client',
            method: 'CLIENT_ERROR',
            requestId: req.requestId,
          });
        } else {
          typedLogger.error(`[CLIENT ERROR] ${errorLogData.message}`, logMeta);
        }
        break;

      case 'warn':
        typedLogger.warn(`[CLIENT WARNING] ${errorLogData.message}`, logMeta);
        break;

      case 'info':
        typedLogger.info(`[CLIENT INFO] ${errorLogData.message}`, logMeta);
        break;
    }

    const responseTime = Date.now() - startTime;

    // 응답
    const response: IApiResponse<{
      timestamp: string;
      id: string;
      message: string;
    }> = {
      success: true,
      message: '로그가 성공적으로 기록되었습니다.',
      data: {
        timestamp: new Date().toISOString(),
        id: req.requestId,
        message: 'Log recorded successfully',
      },
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
    };

    res.status(200).json(response);

    // 성능 메트릭 기록
    performanceMonitor.recordHttpMetric(
      '/api/logs/errors',
      'POST',
      200,
      responseTime,
      {
        requestId: req.requestId,
      }
    );

    // 로깅 완료 로그
    const completionLogMeta = createLogMetadata({
      requestId: req.requestId,
      userId: req.user?.id,
      responseTime,
      endpoint: '/api/logs/errors',
      method: 'POST',
    });

    typedLogger.info(
      `클라이언트 로그 기록 완료: ${errorLogData.level} - ${errorLogData.message}`,
      completionLogMeta
    );
  } catch (error) {
    const responseTime = Date.now() - startTime;
    const errorLogMeta = createLogMetadata({
      requestId: req.requestId,
      userId: req.user?.id,
      responseTime,
      endpoint: '/api/logs/errors',
      method: 'POST',
      error: error as Error,
    });

    typedLogger.error('클라이언트 로그 처리 중 오류 발생', errorLogMeta);

    const response: IApiResponse<null> = {
      success: false,
      message: '로그 처리 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : '알 수 없는 오류',
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
    };

    res.status(500).json(response);
  }
});

/**
 * 클라이언트 이벤트 로깅 (분석용)
 * POST /api/v1/logs/events
 */
// eslint-disable-next-line @typescript-eslint/prefer-readonly-parameter-types
router.post('/events', async (req, res): Promise<void> => {
  const startTime = Date.now();

  try {
    const eventData = req.body as {
      event: string;
      properties?: Record<string, unknown>;
      timestamp?: string;
    };

    // 기본 검증
    if (!eventData.event || typeof eventData.event !== 'string') {
      const response: IApiResponse<null> = {
        success: false,
        message: '이벤트 이름이 필요합니다.',
        error: 'Event name is required',
        timestamp: new Date().toISOString(),
        requestId: req.requestId,
      };
      res.status(400).json(response);
      return;
    }

    // 이벤트 로깅
    const logMeta = createLogMetadata({
      requestId: req.requestId,
      userId: req.user?.id,
      userAgent: req.get('User-Agent'),
      endpoint: '/api/logs/events',
      method: 'POST',
    });

    typedLogger.info(`[CLIENT EVENT] ${eventData.event}`, logMeta);

    const responseTime = Date.now() - startTime;

    const response: IApiResponse<{
      timestamp: string;
      id: string;
      message: string;
    }> = {
      success: true,
      message: '이벤트가 성공적으로 기록되었습니다.',
      data: {
        timestamp: new Date().toISOString(),
        id: req.requestId,
        message: 'Event recorded successfully',
      },
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
    };

    res.status(200).json(response);

    // 성능 메트릭 기록
    performanceMonitor.recordHttpMetric(
      '/api/logs/events',
      'POST',
      200,
      responseTime,
      {
        requestId: req.requestId,
      }
    );
  } catch (error) {
    const responseTime = Date.now() - startTime;
    const errorLogMeta = createLogMetadata({
      requestId: req.requestId,
      userId: req.user?.id,
      responseTime,
      endpoint: '/api/logs/events',
      method: 'POST',
      error: error as Error,
    });

    typedLogger.error('이벤트 로그 처리 중 오류 발생', errorLogMeta);

    const response: IApiResponse<null> = {
      success: false,
      message: '이벤트 처리 중 오류가 발생했습니다.',
      error: error instanceof Error ? error.message : '알 수 없는 오류',
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
    };

    res.status(500).json(response);
  }
});

export default router;
