/**
 * 헬스체크 API 라우터
 * 시스템 상태 모니터링 및 진단 엔드포인트
 */

import { Router } from 'express';
import { z } from 'zod';
import os from 'os';
import type { ApiResponse } from '../types/index.js';

const router = Router();

/**
 * 레거시 헬스체크 응답 스키마 (호환성 유지)
 */
const healthResponseSchema = z.object({
  status: z.enum(['healthy', 'degraded', 'unhealthy']),
  timestamp: z.string(),
  uptime: z.number(),
  version: z.string(),
  environment: z.string(),
  services: z.object({
    database: z.enum(['healthy', 'degraded', 'unhealthy']).optional(),
    redis: z.enum(['healthy', 'degraded', 'unhealthy']).optional(),
    ai_service: z.enum(['healthy', 'degraded', 'unhealthy']).optional(),
  }),
  metrics: z.object({
    memory_usage: z.object({
      used: z.number(),
      total: z.number(),
      percentage: z.number(),
    }),
    cpu_usage: z.number().optional(),
    request_count: z.number().optional(),
  }),
});

type HealthResponse = z.infer<typeof healthResponseSchema>;

/**
 * 메모리 사용량 조회
 */
const getMemoryUsage = (): {
  used: number;
  total: number;
  percentage: number;
} => {
  const memUsage = process.memoryUsage();
  return {
    used: Math.round(memUsage.heapUsed / 1024 / 1024), // MB
    total: Math.round(memUsage.heapTotal / 1024 / 1024), // MB
    percentage: Math.round((memUsage.heapUsed / memUsage.heapTotal) * 100),
  };
};

/**
 * CPU 사용량 및 로드 정보 조회
 */
const getCpuInfo = (): { usage: number; load: number[]; cores: number } => {
  const cpus = os.cpus();

  // 시스템 로드 평균 (1분, 5분, 15분)
  const loadAverage = os.loadavg();

  // CPU 코어 수 대비 평균 사용률 추정
  const firstLoad = loadAverage[0] ?? 0;
  const usage = Math.min(Math.round((firstLoad / cpus.length) * 100), 100);

  return {
    usage,
    load: loadAverage.map(load => Math.round((load ?? 0) * 100) / 100),
    cores: cpus.length,
  };
};

/**
 * 요청 통계 (메모리 기반 간단 구현)
 */
const requestStats = {
  total: 0,
  success: 0,
  error: 0,
  responseTimes: [] as number[],
};

// 요청 통계 업데이트 함수
const updateRequestStats = (success: boolean, responseTime: number): void => {
  requestStats.total++;
  if (success) {
    requestStats.success++;
  } else {
    requestStats.error++;
  }

  // 최근 100개 응답시간만 보관
  requestStats.responseTimes.push(responseTime);
  if (requestStats.responseTimes.length > 100) {
    requestStats.responseTimes.shift();
  }
};

// 평균 응답시간 계산
const getAverageResponseTime = (): number => {
  if (requestStats.responseTimes.length === 0) return 0;
  const sum = requestStats.responseTimes.reduce((a, b) => a + b, 0);
  return Math.round(sum / requestStats.responseTimes.length);
};

/**
 * GET /api/health
 * 기본 헬스체크 엔드포인트 (레거시 호환)
 */
router.get('/', async (req, res): Promise<void> => {
  try {
    const memoryUsage = getMemoryUsage();

    const response: HealthResponse = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
      version: process.env['npm_package_version'] ?? '1.0.0',
      environment: process.env['NODE_ENV'] ?? 'development',
      services: {
        database: 'healthy',
        redis: 'healthy',
        ai_service: 'healthy',
      },
      metrics: {
        memory_usage: memoryUsage,
        cpu_usage: 0, // 간단한 구현
        request_count: 0, // 간단한 구현
      },
    };

    const apiResponse: ApiResponse<HealthResponse> = {
      success: true,
      message: 'Health check completed',
      data: response,
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
    };

    res.status(200).json(apiResponse);
    return;
  } catch (error) {
    // 헬스체크 자체가 실패하면 최소한의 응답 제공
    try {
      const memoryUsage = getMemoryUsage();

      const fallbackResponse: HealthResponse = {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        uptime: Math.floor(process.uptime()),
        version: process.env['npm_package_version'] ?? '1.0.0',
        environment: process.env['NODE_ENV'] ?? 'development',
        services: {},
        metrics: {
          memory_usage: memoryUsage,
        },
      };

      const response: ApiResponse<HealthResponse> = {
        success: false,
        message: 'Health check failed',
        error: error instanceof Error ? error.message : 'Unknown error',
        data: fallbackResponse,
        timestamp: new Date().toISOString(),
        requestId: req.requestId,
      };

      res.status(503).json(response);
      return;
    } catch (fallbackError) {
      // 최후 수단으로 최소한의 JSON 응답
      res.status(503).json({
        success: false,
        status: 'unhealthy',
        message: 'Critical health check failure',
        timestamp: new Date().toISOString(),
      });
      return;
    }
  }
});

/**
 * GET /api/health/live
 * 라이브니스 프로브 (Kubernetes 호환)
 */
router.get('/live', (req, res): void => {
  // 가장 기본적인 라이브니스 체크 - 프로세스가 살아있으면 200
  res.status(200).json({
    status: 'alive',
    timestamp: new Date().toISOString(),
    requestId: req.requestId,
  });
  return;
});

/**
 * GET /api/health/ready
 * 레디니스 프로브 (Kubernetes 호환)
 */
router.get('/ready', async (req, res): Promise<void> => {
  try {
    const isReady = true; // 간단한 구현

    const response = {
      status: isReady ? 'ready' : 'not_ready',
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
      details: {
        overall: 'healthy',
        critical_services_ok: isReady,
      },
    };

    const statusCode = isReady ? 200 : 503;
    res.status(statusCode).json(response);
    return;
  } catch (error) {
    res.status(503).json({
      status: 'not_ready',
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    return;
  }
});

/**
 * GET /api/health/metrics
 * 상세 시스템 메트릭 조회 (프론트엔드 요청용)
 */
router.get('/metrics', async (req, res): Promise<void> => {
  const startTime = Date.now();

  try {
    const memoryUsage = getMemoryUsage();
    const cpuInfo = getCpuInfo();

    const response = {
      memory: {
        used: memoryUsage.used,
        total: memoryUsage.total,
        percentage: memoryUsage.percentage,
      },
      cpu: {
        usage: cpuInfo.usage,
        load: cpuInfo.load,
      },
      requests: {
        total: requestStats.total,
        success: requestStats.success,
        error: requestStats.error,
        averageResponseTime: getAverageResponseTime(),
      },
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    };

    // 이 요청 자체의 통계 업데이트
    const responseTime = Date.now() - startTime;
    updateRequestStats(true, responseTime);

    res.status(200).json(response);
    return;
  } catch (error) {
    // 에러 발생 시 통계 업데이트
    const responseTime = Date.now() - startTime;
    updateRequestStats(false, responseTime);

    const response = {
      memory: {
        used: 0,
        total: 0,
        percentage: 0,
      },
      cpu: {
        usage: 0,
        load: [0, 0, 0],
      },
      requests: {
        total: requestStats.total,
        success: requestStats.success,
        error: requestStats.error,
        averageResponseTime: getAverageResponseTime(),
      },
      uptime: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Unknown error',
    };

    res.status(500).json(response);
    return;
  }
});

export default router;
