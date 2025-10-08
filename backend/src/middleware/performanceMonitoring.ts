/**
 * 성능 모니터링 미들웨어
 * Express 요청/응답 성능을 자동으로 추적하고 기록
 */

import type { Request, Response, NextFunction } from 'express';
import { performanceMonitor } from '../services/PerformanceMonitoringService.js';
import { typedLogger, createPerformanceLogMetadata } from '../utils/logger.js';
import type { SLAConfig } from '../types/index.js';
// Express 타입 확장 적용
import '../types/express.js';

/**
 * 성능 모니터링 미들웨어
 * 모든 HTTP 요청의 성능을 자동으로 추적
 */
export function performanceMonitoringMiddleware(
  req: Readonly<Request>,
  res: Readonly<Response>,
  next: NextFunction
): void {
  const startTime = process.hrtime.bigint();

  // 요청 시작 시간 저장
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (req as any).startTime = Date.now();

  // 응답 완료 시 성능 메트릭 기록
  const originalSend = res.send;
  const originalJson = res.json;

  // res.send 오버라이드
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (res as any).send = function (
    this: Response,
    body: Readonly<unknown>
  ): Response {
    recordMetrics();
    return originalSend.call(this, body);
  };

  // res.json 오버라이드
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (res as any).json = function (
    this: Response,
    body: Readonly<unknown>
  ): Response {
    recordMetrics();
    return originalJson.call(this, body);
  };

  // 응답 완료 이벤트 리스너
  res.on('finish', recordMetrics);

  let metricsRecorded = false;

  function recordMetrics(): void {
    if (metricsRecorded) return;
    metricsRecorded = true;

    try {
      const endTime = process.hrtime.bigint();
      const durationNs = Number(endTime - startTime);
      const responseTime = durationNs / 1_000_000; // 나노초를 밀리초로 변환

      // 시스템 리소스 정보 추가
      const memUsage = process.memoryUsage();
      const memoryUsage = memUsage.heapUsed / 1024 / 1024; // MB

      // 성능 메트릭 기록
      const options: {
        requestId?: string;
        userId?: string;
        userAgent?: string;
      } = {
        requestId: req.requestId,
      };
      const userId = req.user?.id;
      if (userId != null) options.userId = userId;
      const userAgent = req.get('User-Agent');
      if (userAgent != null) options.userAgent = userAgent;

      performanceMonitor.recordHttpMetric(
        req.route?.path ?? req.path ?? req.url,
        req.method,
        res.statusCode,
        responseTime,
        options
      );

      // 느린 요청 로깅 (1초 이상)
      if (responseTime > 1000) {
        const perfMeta = createPerformanceLogMetadata({
          method: req.method,
          endpoint: req.path,
          responseTime,
          statusCode: res.statusCode,
          requestId: req.requestId,
          userAgent: req.get('User-Agent'),
          memoryUsage,
          ...(req.user?.id != null && { userId: req.user.id }),
        });

        typedLogger.performance('느린 HTTP 요청 감지', perfMeta);
      }

      // 에러 상태 코드 추가 로깅
      if (res.statusCode >= 400) {
        typedLogger.warn('HTTP 에러 응답', {
          method: req.method,
          endpoint: req.path,
          statusCode: res.statusCode,
          responseTime,
          requestId: req.requestId,
          userAgent: req.get('User-Agent'),
        });
      }
    } catch (error) {
      typedLogger.error('성능 메트릭 기록 중 오류 발생', {
        error: error as Error,
        method: req.method,
        endpoint: req.path,
        requestId: req.requestId,
      });
    }
  }

  next();
}

/**
 * 에러 핸들링 미들웨어와 연동되는 에러 메트릭 기록
 */
export function recordErrorMetric(
  error: Readonly<Error>,
  req: Readonly<Request>
): void {
  try {
    performanceMonitor.recordError(error, {
      endpoint: req.route?.path ?? req.path ?? req.url,
      method: req.method,
      requestId: req.requestId,
      ...(req.user?.id != null && { userId: req.user.id }),
    });
  } catch (recordError) {
    typedLogger.error('에러 메트릭 기록 실패', {
      originalError: error,
      recordError: recordError as Error,
      requestId: req.requestId,
    });
  }
}

/**
 * 성능 통계 라우트 핸들러
 * GET /api/v1/performance/stats
 */
export function getPerformanceStats(
  req: Readonly<Request>,
  res: Readonly<Response>
): void {
  try {
    const { window = '5m' } = req.query as {
      window?: '1m' | '5m' | '1h' | '1d';
    };

    if (!['1m', '5m', '1h', '1d'].includes(window)) {
      res.status(400).json({
        success: false,
        error: 'Invalid window parameter. Must be one of: 1m, 5m, 1h, 1d',
        timestamp: new Date().toISOString(),
      });
      return;
    }

    const stats = performanceMonitor.getAggregatedMetrics(window);

    res.json({
      success: true,
      data: stats,
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
    });
  } catch (error) {
    typedLogger.error('성능 통계 조회 실패', {
      error: error as Error,
      requestId: req.requestId,
    });

    res.status(500).json({
      success: false,
      error: 'Failed to retrieve performance statistics',
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
    });
  }
}

/**
 * 시스템 상태 라우트 핸들러
 * GET /api/v1/performance/status
 */
export function getSystemStatus(
  req: Readonly<Request>,
  res: Readonly<Response>
): void {
  try {
    const status = performanceMonitor.getSystemStatus();

    res.json({
      success: true,
      data: status,
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
    });
  } catch (error) {
    typedLogger.error('시스템 상태 조회 실패', {
      error: error as Error,
      requestId: req.requestId,
    });

    res.status(500).json({
      success: false,
      error: 'Failed to retrieve system status',
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
    });
  }
}

/**
 * SLA 위반 현황 라우트 핸들러
 * GET /api/v1/performance/sla-breaches
 */
export function getSLABreaches(
  req: Readonly<Request>,
  res: Readonly<Response>
): void {
  try {
    const breaches = performanceMonitor.getSLABreaches();

    res.json({
      success: true,
      data: breaches,
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
    });
  } catch (error) {
    typedLogger.error('SLA 위반 조회 실패', {
      error: error as Error,
      requestId: req.requestId,
    });

    res.status(500).json({
      success: false,
      error: 'Failed to retrieve SLA breaches',
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
    });
  }
}

/**
 * 대시보드 데이터 라우트 핸들러
 * GET /api/v1/performance/dashboard
 */
export function getDashboardData(
  req: Readonly<Request>,
  res: Readonly<Response>
): void {
  try {
    const dashboardData = performanceMonitor.getDashboardData();

    res.json({
      success: true,
      data: dashboardData,
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
    });
  } catch (error) {
    typedLogger.error('대시보드 데이터 조회 실패', {
      error: error as Error,
      requestId: req.requestId,
    });

    res.status(500).json({
      success: false,
      error: 'Failed to retrieve dashboard data',
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
    });
  }
}

/**
 * SLA 설정 업데이트 라우트 핸들러
 * PUT /api/v1/performance/sla-config
 */
export function updateSLAConfig(
  req: Readonly<Request>,
  res: Readonly<Response>
): void {
  try {
    const {
      availabilityTarget,
      responseTimeTarget,
      errorRateThreshold,
      throughputMinimum,
      memoryThreshold,
      cpuThreshold,
    } = req.body as {
      availabilityTarget?: number;
      responseTimeTarget?: number;
      errorRateThreshold?: number;
      throughputMinimum?: number;
      memoryThreshold?: number;
      cpuThreshold?: number;
    };

    // 기본 검증
    const config: Partial<SLAConfig> = {};

    if (availabilityTarget !== undefined) {
      if (
        typeof availabilityTarget !== 'number' ||
        availabilityTarget < 0 ||
        availabilityTarget > 1
      ) {
        res.status(400).json({
          success: false,
          error: 'availabilityTarget must be a number between 0 and 1',
          timestamp: new Date().toISOString(),
        });
        return;
      }
      config.availabilityTarget = availabilityTarget;
    }

    if (responseTimeTarget !== undefined) {
      if (typeof responseTimeTarget !== 'number' || responseTimeTarget <= 0) {
        res.status(400).json({
          success: false,
          error: 'responseTimeTarget must be a positive number',
          timestamp: new Date().toISOString(),
        });
        return;
      }
      config.responseTimeTarget = responseTimeTarget;
    }

    if (errorRateThreshold !== undefined) {
      if (
        typeof errorRateThreshold !== 'number' ||
        errorRateThreshold < 0 ||
        errorRateThreshold > 1
      ) {
        res.status(400).json({
          success: false,
          error: 'errorRateThreshold must be a number between 0 and 1',
          timestamp: new Date().toISOString(),
        });
        return;
      }
      config.errorRateThreshold = errorRateThreshold;
    }

    if (throughputMinimum !== undefined) {
      if (typeof throughputMinimum !== 'number' || throughputMinimum <= 0) {
        res.status(400).json({
          success: false,
          error: 'throughputMinimum must be a positive number',
          timestamp: new Date().toISOString(),
        });
        return;
      }
      config.throughputMinimum = throughputMinimum;
    }

    if (memoryThreshold !== undefined) {
      if (typeof memoryThreshold !== 'number' || memoryThreshold <= 0) {
        res.status(400).json({
          success: false,
          error: 'memoryThreshold must be a positive number',
          timestamp: new Date().toISOString(),
        });
        return;
      }
      config.memoryThreshold = memoryThreshold;
    }

    if (cpuThreshold !== undefined) {
      if (
        typeof cpuThreshold !== 'number' ||
        cpuThreshold < 0 ||
        cpuThreshold > 1
      ) {
        res.status(400).json({
          success: false,
          error: 'cpuThreshold must be a number between 0 and 1',
          timestamp: new Date().toISOString(),
        });
        return;
      }
      config.cpuThreshold = cpuThreshold;
    }

    // SLA 설정 업데이트
    performanceMonitor.updateSLAConfig(config);

    typedLogger.info('SLA 설정 업데이트', {
      config,
      requestId: req.requestId,
      updatedBy: req.user?.id,
    });

    res.json({
      success: true,
      message: 'SLA configuration updated successfully',
      data: config,
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
    });
  } catch (error) {
    typedLogger.error('SLA 설정 업데이트 실패', {
      error: error as Error,
      requestId: req.requestId,
    });

    res.status(500).json({
      success: false,
      error: 'Failed to update SLA configuration',
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
    });
  }
}

/**
 * 히스토리 데이터 라우트 핸들러
 * GET /api/v1/performance/history
 */
export function getHistoricalData(
  req: Readonly<Request>,
  res: Readonly<Response>
): void {
  try {
    const { type = 'hourly', count } = req.query as {
      type?: 'hourly' | 'daily';
      count?: string;
    };

    if (!['hourly', 'daily'].includes(type)) {
      res.status(400).json({
        success: false,
        error: 'Invalid type parameter. Must be either "hourly" or "daily"',
        timestamp: new Date().toISOString(),
      });
      return;
    }

    let parsedCount: number | undefined;
    if (count !== undefined) {
      parsedCount = parseInt(count, 10);
      if (isNaN(parsedCount) || parsedCount <= 0) {
        res.status(400).json({
          success: false,
          error: 'Count parameter must be a positive integer',
          timestamp: new Date().toISOString(),
        });
        return;
      }
    }

    const historicalData = performanceMonitor.getHistoricalData(
      type,
      parsedCount
    );

    res.json({
      success: true,
      data: {
        type,
        count: historicalData.length,
        metrics: historicalData,
      },
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
    });
  } catch (error) {
    typedLogger.error('히스토리 데이터 조회 실패', {
      error: error as Error,
      requestId: req.requestId,
    });

    res.status(500).json({
      success: false,
      error: 'Failed to retrieve historical data',
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
    });
  }
}
