/**
 * Results/Cache API 라우터
 * 분석 결과 캐싱 및 조회 엔드포인트
 */

import { Router } from 'express';
import { z } from 'zod';
import { promises as fs } from 'fs';
import { join } from 'path';
import { typedLogger } from '../utils/logger.js';
import { performanceMonitor } from '../services/PerformanceMonitoringService.js';
import type { ApiResponse } from '../types/index.js';

const router = Router();

/**
 * 캐시 파일 경로 (개발 환경에서 서버 재시작 시 캐시 유지)
 */
const CACHE_FILE_PATH = join(process.cwd(), '.cache', 'results-cache.json');

/**
 * 지속적 캐시 (서버 재시작에도 유지)
 * 분석 서비스에서 결과를 저장할 수 있도록 export
 */
export const resultCache = new Map<
  string,
  {
    result: unknown;
    timestamp: number;
    expiresAt: number;
  }
>();

/**
 * 파일에서 캐시 로드
 */
async function loadCacheFromFile(): Promise<void> {
  try {
    await fs.mkdir(join(process.cwd(), '.cache'), { recursive: true });
    const data = await fs.readFile(CACHE_FILE_PATH, 'utf-8');
    const cacheData = JSON.parse(data);

    // 만료되지 않은 캐시만 로드
    const now = Date.now();
    for (const [key, value] of Object.entries(cacheData)) {
      const entry = value as {
        result: unknown;
        timestamp: number;
        expiresAt: number;
      };
      if (now < entry.expiresAt) {
        resultCache.set(key, entry);
      }
    }

    typedLogger.info('캐시 파일에서 로드 완료', {
      loadedEntries: resultCache.size,
      cacheFile: CACHE_FILE_PATH,
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      typedLogger.warn('캐시 파일 로드 실패', { error: error as Error });
    }
  }
}

/**
 * 캐시를 파일에 저장
 */
async function saveCacheToFile(): Promise<void> {
  try {
    const cacheObject = Object.fromEntries(resultCache.entries());
    await fs.writeFile(CACHE_FILE_PATH, JSON.stringify(cacheObject, null, 2));

    typedLogger.info('캐시 파일 저장 완료', {
      cacheSize: resultCache.size,
      cacheKeys: Object.keys(cacheObject),
      filePath: CACHE_FILE_PATH,
    });
  } catch (error) {
    typedLogger.error('캐시 파일 저장 실패', { error: error as Error });
  }
}

/**
 * 캐시에 항목 추가 (파일에도 저장)
 * @param textHash - 텍스트 해시
 * @param mode - 분석 모드 (lite/pro)
 * @param value - 캐시 값
 */
export function setCacheEntry(
  textHash: string,
  mode: string,
  value: { result: unknown; timestamp: number; expiresAt: number }
): void {
  const compositeKey = `${textHash}-${mode}`;
  resultCache.set(compositeKey, value);

  typedLogger.info('캐시 항목 추가', {
    textHash,
    mode,
    compositeKey,
    timestamp: new Date(value.timestamp).toISOString(),
    expiresAt: new Date(value.expiresAt).toISOString(),
    cacheSize: resultCache.size,
  });

  // 비동기로 파일 저장 (응답 속도에 영향 주지 않음)
  saveCacheToFile().catch(error => {
    typedLogger.error('캐시 저장 실패', { error });
  });
}

/**
 * 캐시에서 항목 조회 (모드 고려)
 * @param textHash - 텍스트 해시
 * @param mode - 분석 모드 (lite/pro)
 * @returns 캐시된 항목 또는 null
 */
export function getCacheEntry(
  textHash: string,
  mode: string
): { result: unknown; timestamp: number; expiresAt: number } | null {
  const compositeKey = `${textHash}-${mode}`;
  const cachedEntry = resultCache.get(compositeKey);

  if (!cachedEntry) {
    return null;
  }

  // 만료 확인
  if (Date.now() > cachedEntry.expiresAt) {
    resultCache.delete(compositeKey);
    return null;
  }

  return cachedEntry;
}

// 서버 시작 시 캐시 로드
loadCacheFromFile().catch(error =>
  typedLogger.error('초기 캐시 로드 실패', { error })
);

/**
 * 해시 파라미터 스키마
 */
const hashParamSchema = z.object({
  hash: z.string().min(1, 'Hash is required'),
});

/**
 * 모드 쿼리 파라미터 스키마
 */
const modeQuerySchema = z.object({
  mode: z.enum(['lite', 'pro']).default('lite').optional(),
});

/**
 * 캐시된 분석 결과 조회
 * GET /api/v1/results/:hash?mode=lite|pro
 */
router.get('/:hash', async (req, res): Promise<void> => {
  const startTime = Date.now();

  try {
    const parseResult = hashParamSchema.safeParse(req.params);
    if (!parseResult.success) {
      const response: ApiResponse = {
        success: false,
        error: 'Invalid hash parameter',
        message: '유효하지 않은 해시 값입니다.',
        timestamp: new Date().toISOString(),
        requestId: req.requestId,
      };
      res.status(400).json(response);
      return;
    }

    const queryResult = modeQuerySchema.safeParse(req.query);
    if (!queryResult.success) {
      const response: ApiResponse = {
        success: false,
        error: 'Invalid query parameters',
        message: '유효하지 않은 쿼리 파라미터입니다.',
        timestamp: new Date().toISOString(),
        requestId: req.requestId,
      };
      res.status(400).json(response);
      return;
    }

    const { hash } = parseResult.data;
    const { mode = 'lite' } = queryResult.data;

    typedLogger.info('캐시된 결과 조회 요청', {
      requestId: req.requestId,
      hash,
      mode,
      userId: req.user?.id,
    });

    // 캐시에서 결과 조회 (mode 포함)
    const cachedEntry = getCacheEntry(hash, mode);

    if (!cachedEntry) {
      typedLogger.warn('캐시된 결과를 찾을 수 없음', {
        requestId: req.requestId,
        hash,
        userId: req.user?.id,
      });

      const response: ApiResponse = {
        success: false,
        error: 'Result not found',
        message: '해당 분석 결과를 찾을 수 없습니다.',
        timestamp: new Date().toISOString(),
        requestId: req.requestId,
      };
      res.status(404).json(response);
      return;
    }

    // 만료 확인
    if (Date.now() > cachedEntry.expiresAt) {
      resultCache.delete(hash);

      typedLogger.warn('캐시된 결과가 만료됨', {
        requestId: req.requestId,
        hash,
        userId: req.user?.id,
      });

      const response: ApiResponse = {
        success: false,
        error: 'Result expired',
        message: '분석 결과가 만료되었습니다.',
        timestamp: new Date().toISOString(),
        requestId: req.requestId,
      };
      res.status(410).json(response);
      return;
    }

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
      req.path,
      req.method,
      200,
      Date.now() - startTime,
      options
    );

    const response: ApiResponse = {
      success: true,
      data: {
        result: cachedEntry.result,
        cachedAt: new Date(cachedEntry.timestamp).toISOString(),
        expiresAt: new Date(cachedEntry.expiresAt).toISOString(),
      },
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
    };

    res.json(response);
    return;
  } catch (error) {
    const errorObj = error instanceof Error ? error : new Error(String(error));

    typedLogger.error('캐시된 결과 조회 실패', {
      error: errorObj,
      requestId: req.requestId,
      userId: req.user?.id,
    });

    // 에러 메트릭 기록
    performanceMonitor.recordError(errorObj, {
      endpoint: req.path,
      method: req.method,
    });

    const response: ApiResponse = {
      success: false,
      error: 'Cache retrieval failed',
      message: '캐시된 결과 조회 중 오류가 발생했습니다.',
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
    };

    res.status(500).json(response);
    return;
  }
});

/**
 * 특정 캐시 삭제
 * DELETE /api/v1/cache/:hash
 */
router.delete('/cache/:hash', async (req, res): Promise<void> => {
  const startTime = Date.now();

  try {
    const parseResult = hashParamSchema.safeParse(req.params);
    if (!parseResult.success) {
      const response: ApiResponse = {
        success: false,
        error: 'Invalid hash parameter',
        message: '유효하지 않은 해시 값입니다.',
        timestamp: new Date().toISOString(),
        requestId: req.requestId,
      };
      res.status(400).json(response);
      return;
    }

    const { hash } = parseResult.data;

    typedLogger.info('캐시 삭제 요청', {
      requestId: req.requestId,
      hash,
      userId: req.user?.id,
    });

    const existed = resultCache.has(hash);
    resultCache.delete(hash);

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
      req.path,
      req.method,
      200,
      Date.now() - startTime,
      options
    );

    const response: ApiResponse = {
      success: true,
      data: {
        deleted: existed,
        hash,
      },
      message: existed
        ? '캐시가 삭제되었습니다.'
        : '해당 캐시가 존재하지 않습니다.',
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
    };

    res.json(response);
    return;
  } catch (error) {
    const errorObj = error instanceof Error ? error : new Error(String(error));

    typedLogger.error('캐시 삭제 실패', {
      error: errorObj,
      requestId: req.requestId,
      userId: req.user?.id,
    });

    // 에러 메트릭 기록
    performanceMonitor.recordError(errorObj, {
      endpoint: req.path,
      method: req.method,
    });

    const response: ApiResponse = {
      success: false,
      error: 'Cache deletion failed',
      message: '캐시 삭제 중 오류가 발생했습니다.',
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
    };

    res.status(500).json(response);
    return;
  }
});

/**
 * 모든 캐시 삭제
 * DELETE /api/v1/cache/all
 */
router.delete('/cache/all', async (req, res): Promise<void> => {
  const startTime = Date.now();

  try {
    typedLogger.info('전체 캐시 삭제 요청', {
      requestId: req.requestId,
      userId: req.user?.id,
      currentCacheSize: resultCache.size,
    });

    const deletedCount = resultCache.size;
    resultCache.clear();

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
      req.path,
      req.method,
      200,
      Date.now() - startTime,
      options
    );

    const response: ApiResponse = {
      success: true,
      data: {
        deletedCount,
      },
      message: `${deletedCount}개의 캐시가 삭제되었습니다.`,
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
    };

    res.json(response);
    return;
  } catch (error) {
    const errorObj = error instanceof Error ? error : new Error(String(error));

    typedLogger.error('전체 캐시 삭제 실패', {
      error: errorObj,
      requestId: req.requestId,
      userId: req.user?.id,
    });

    // 에러 메트릭 기록
    performanceMonitor.recordError(errorObj, {
      endpoint: req.path,
      method: req.method,
    });

    const response: ApiResponse = {
      success: false,
      error: 'Cache clear failed',
      message: '전체 캐시 삭제 중 오류가 발생했습니다.',
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
    };

    res.status(500).json(response);
    return;
  }
});

/**
 * 캐시 통계 조회
 * GET /api/v1/cache/stats
 */
router.get('/cache/stats', async (req, res): Promise<void> => {
  const startTime = Date.now();

  try {
    typedLogger.info('캐시 통계 조회 요청', {
      requestId: req.requestId,
      userId: req.user?.id,
    });

    const now = Date.now();
    let expiredCount = 0;
    let validCount = 0;

    for (const entry of resultCache.values()) {
      if (now > entry.expiresAt) {
        expiredCount++;
      } else {
        validCount++;
      }
    }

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
      req.path,
      req.method,
      200,
      Date.now() - startTime,
      options
    );

    const response: ApiResponse = {
      success: true,
      data: {
        totalEntries: resultCache.size,
        validEntries: validCount,
        expiredEntries: expiredCount,
        memoryUsage: process.memoryUsage(),
      },
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
    };

    res.json(response);
    return;
  } catch (error) {
    const errorObj = error instanceof Error ? error : new Error(String(error));

    typedLogger.error('캐시 통계 조회 실패', {
      error: errorObj,
      requestId: req.requestId,
      userId: req.user?.id,
    });

    // 에러 메트릭 기록
    performanceMonitor.recordError(errorObj, {
      endpoint: req.path,
      method: req.method,
    });

    const response: ApiResponse = {
      success: false,
      error: 'Cache stats failed',
      message: '캐시 통계 조회 중 오류가 발생했습니다.',
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
    };

    res.status(500).json(response);
    return;
  }
});

export { router as resultsRouter };
