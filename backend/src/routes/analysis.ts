/**
 * 텍스트 분석 API 라우터
 * - TruthLens 분석 (OpenAPI 스펙 준수)
 * - 텍스트 메트릭 분석 (내부 개발용)
 * - 텍스트 분석 (완전 통합)
 * - 피드백 수집
 */

import { Router } from 'express';
import type { Request, Response } from 'express';

// Extended Request interface with requestId
interface ExtendedRequest extends Request {
  requestId: string;
}
import {
  analyzeRequestSchema,
  feedbackRequestSchema,
} from '../schemas/truthlens-api.js';
import type { ApiResponse } from '../types/index.js';
import { typedLogger } from '../utils/logger.js';
import { performanceMonitor } from '../services/PerformanceMonitoringService.js';
import type { ICachingService } from '../services/contracts/ICachingService.js';
import type { IKoreanTextProcessor } from '../services/contracts/IKoreanTextProcessor.js';
import type { IAIDetectionService } from '../services/contracts/IAIDetectionService.js';
import type { ISuggestionGeneratorService } from '../services/contracts/ISuggestionGeneratorService.js';
import { TruthLensAnalysisService } from '../services/TruthLensAnalysisService.js';
import { TruthLensFeedbackService } from '../services/TruthLensFeedbackService.js';

// 의존성 주입을 위한 타입 정의
interface AnalysisRouterDependencies {
  koreanTextProcessor: IKoreanTextProcessor;
  aiDetectionService: IAIDetectionService;
  suggestionGeneratorService: ISuggestionGeneratorService;
  cachingService?: ICachingService;
}

/**
 * 분석 라우터 팩토리 함수
 */
// eslint-disable-next-line max-lines-per-function
export function createAnalysisRouter(
  deps: Readonly<AnalysisRouterDependencies>
): Router {
  const router = Router();
  const { koreanTextProcessor, aiDetectionService } = deps;

  // 서비스 인스턴스 생성 (의존성 주입)
  console.log('🔧 routes/analysis.ts: TruthLensAnalysisService 생성 시작', {
    hasAIDetectionService: Boolean(aiDetectionService),
    aiDetectionServiceType:
      aiDetectionService?.constructor?.name || 'undefined',
    timestamp: new Date().toISOString(),
  });

  const truthLensAnalysisService = new TruthLensAnalysisService(
    aiDetectionService
  );

  console.log('✅ routes/analysis.ts: TruthLensAnalysisService 생성 완료', {
    truthLensAnalysisServiceType: truthLensAnalysisService?.constructor?.name,
    timestamp: new Date().toISOString(),
  });

  const truthLensFeedbackService = new TruthLensFeedbackService();

  /**
   * POST /api/analysis
   * TruthLens 분석 (OpenAPI 스펙 완전 준수)
   */
  router.post('/', async (req: Request, res: Response) => {
    const startTime = Date.now();

    try {
      // 1. 요청 검증
      const parseResult = analyzeRequestSchema.safeParse(req.body);
      if (!parseResult.success) {
        const response: ApiResponse<null> = {
          success: false,
          message: '유효하지 않은 요청입니다.',
          error: parseResult.error.errors
            .map((err: Readonly<{ message: string }>) => err.message)
            .join(', '),
          timestamp: new Date().toISOString(),
          requestId: (req as ExtendedRequest).requestId ?? 'unknown',
        };
        res.status(400).json(response);
        return;
      }

      const { text, mode } = parseResult.data;

      // 2. TruthLens 분석 실행
      const analysisResult = await truthLensAnalysisService.analyzeText(
        { text, mode },
        (req as ExtendedRequest).requestId ?? 'unknown'
      );

      // 3. 응답 반환
      const response: ApiResponse<typeof analysisResult> = {
        success: true,
        message: '분석이 완료되었습니다.',
        data: analysisResult,
        timestamp: new Date().toISOString(),
        requestId: (req as ExtendedRequest).requestId ?? 'unknown',
      };

      const responseTime = Date.now() - startTime;
      performanceMonitor.recordHttpMetric(
        '/api/analysis',
        'POST',
        200,
        responseTime,
        {
          requestId: (req as ExtendedRequest).requestId ?? 'unknown',
        }
      );

      res.status(200).json(response);
    } catch (error) {
      const errorObj =
        error instanceof Error ? error : new Error(String(error));

      typedLogger.error('분석 API 오류', {
        requestId: (req as ExtendedRequest).requestId ?? 'unknown',
        error: errorObj,
      });

      // 성능 메트릭 기록
      const responseTime = Date.now() - startTime;
      performanceMonitor.recordHttpMetric(
        '/api/analysis',
        'POST',
        500,
        responseTime,
        {
          requestId: (req as ExtendedRequest).requestId ?? 'unknown',
        }
      );

      performanceMonitor.recordError(errorObj, {
        endpoint: '/api/analysis',
        method: 'POST',
        requestId: (req as ExtendedRequest).requestId ?? 'unknown',
      });

      const response: ApiResponse<null> = {
        success: false,
        message: '분석 중 오류가 발생했습니다.',
        error: '내부 서버 오류',
        timestamp: new Date().toISOString(),
        requestId: (req as ExtendedRequest).requestId ?? 'unknown',
      };
      res.status(500).json(response);
    }
  });

  /**
   * POST /api/analysis/detect
   * TruthLens 분석 - /detect 별칭 엔드포인트
   */
  router.post('/detect', async (req: Request, res: Response) => {
    const startTime = Date.now();

    try {
      // 1. 요청 검증
      const parseResult = analyzeRequestSchema.safeParse(req.body);
      if (!parseResult.success) {
        const response: ApiResponse<null> = {
          success: false,
          message: '유효하지 않은 요청입니다.',
          error: parseResult.error.errors
            .map((err: Readonly<{ message: string }>) => err.message)
            .join(', '),
          timestamp: new Date().toISOString(),
          requestId: (req as ExtendedRequest).requestId ?? 'unknown',
        };
        res.status(400).json(response);
        return;
      }

      const { text, mode } = parseResult.data;

      // 2. TruthLens 분석 실행
      const analysisResult = await truthLensAnalysisService.analyzeText(
        { text, mode },
        (req as ExtendedRequest).requestId ?? 'unknown'
      );

      // 3. 응답 반환
      const response: ApiResponse<typeof analysisResult> = {
        success: true,
        message: '분석이 완료되었습니다.',
        data: analysisResult,
        timestamp: new Date().toISOString(),
        requestId: (req as ExtendedRequest).requestId ?? 'unknown',
      };

      const responseTime = Date.now() - startTime;
      performanceMonitor.recordHttpMetric(
        '/api/analysis/detect',
        'POST',
        200,
        responseTime,
        {
          requestId: (req as ExtendedRequest).requestId ?? 'unknown',
        }
      );

      res.status(200).json(response);
    } catch (error) {
      const errorObj =
        error instanceof Error ? error : new Error(String(error));

      typedLogger.error('분석 API 오류 (/detect)', {
        requestId: (req as ExtendedRequest).requestId ?? 'unknown',
        error: errorObj,
      });

      // 성능 메트릭 기록
      const responseTime = Date.now() - startTime;
      performanceMonitor.recordHttpMetric(
        '/api/analysis/detect',
        'POST',
        500,
        responseTime,
        {
          requestId: (req as ExtendedRequest).requestId ?? 'unknown',
        }
      );

      performanceMonitor.recordError(errorObj, {
        endpoint: '/api/analysis/detect',
        method: 'POST',
        requestId: (req as ExtendedRequest).requestId ?? 'unknown',
      });

      const response: ApiResponse<null> = {
        success: false,
        message: '분석 중 오류가 발생했습니다.',
        error: '내부 서버 오류',
        timestamp: new Date().toISOString(),
        requestId: (req as ExtendedRequest).requestId ?? 'unknown',
      };
      res.status(500).json(response);
    }
  });

  /**
   * POST /api/analysis/feedback
   * 피드백 수집 (OpenAPI 스펙 준수)
   */
  router.post('/feedback', async (req: Request, res: Response) => {
    const startTime = Date.now();

    try {
      // 1. 요청 검증
      const parseResult = feedbackRequestSchema.safeParse(req.body);
      if (!parseResult.success) {
        const response: ApiResponse<null> = {
          success: false,
          message: '유효하지 않은 피드백 요청입니다.',
          error: parseResult.error.errors
            .map((err: Readonly<{ message: string }>) => err.message)
            .join(', '),
          timestamp: new Date().toISOString(),
          requestId: (req as ExtendedRequest).requestId ?? 'unknown',
        };
        res.status(400).json(response);
        return;
      }

      // 2. 피드백 수집
      const feedbackResponse = await truthLensFeedbackService.submitFeedback(
        parseResult.data,
        (req as ExtendedRequest).requestId ?? 'unknown',
        req.get('User-Agent'),
        req.ip
      );

      // 3. 응답 반환
      const response: ApiResponse<typeof feedbackResponse> = {
        success: true,
        message: '피드백이 정상적으로 수집되었습니다.',
        data: feedbackResponse,
        timestamp: new Date().toISOString(),
        requestId: (req as ExtendedRequest).requestId ?? 'unknown',
      };

      const responseTime = Date.now() - startTime;
      performanceMonitor.recordHttpMetric(
        '/api/analysis/feedback',
        'POST',
        200,
        responseTime,
        {
          requestId: (req as ExtendedRequest).requestId ?? 'unknown',
        }
      );

      res.status(200).json(response);
    } catch (error) {
      const errorObj =
        error instanceof Error ? error : new Error(String(error));

      typedLogger.error('피드백 API 오류', {
        requestId: (req as ExtendedRequest).requestId ?? 'unknown',
        error: errorObj,
      });

      const responseTime = Date.now() - startTime;
      performanceMonitor.recordHttpMetric(
        '/api/analysis/feedback',
        'POST',
        500,
        responseTime,
        {
          requestId: (req as ExtendedRequest).requestId ?? 'unknown',
        }
      );

      performanceMonitor.recordError(errorObj, {
        endpoint: '/api/analysis/feedback',
        method: 'POST',
        requestId: (req as ExtendedRequest).requestId ?? 'unknown',
      });

      const response: ApiResponse<null> = {
        success: false,
        message: '피드백 처리 중 오류가 발생했습니다.',
        error: '내부 서버 오류',
        timestamp: new Date().toISOString(),
        requestId: (req as ExtendedRequest).requestId ?? 'unknown',
      };
      res.status(500).json(response);
    }
  });

  /**
   * POST /api/analysis/metrics
   * 텍스트 메트릭 분석 (내부 개발용)
   */
  router.post('/metrics', async (req: Request, res: Response) => {
    const startTime = Date.now();

    try {
      // 간단한 요청 검증 (스키마 없이)
      if (req.body.text == null || typeof req.body.text !== 'string') {
        const response: ApiResponse<null> = {
          success: false,
          message: '유효하지 않은 메트릭 요청입니다.',
          error: '텍스트가 필요합니다.',
          timestamp: new Date().toISOString(),
          requestId: (req as ExtendedRequest).requestId ?? 'unknown',
        };
        res.status(400).json(response);
        return;
      }

      const { text } = req.body;

      // 한국어 텍스트 메트릭 계산
      const metricsResult = await koreanTextProcessor.calculateMetrics({
        text,
        options: {
          includeReadability: true,
          includeSentiment: true,
          includeComplexity: true,
          includeStructural: true,
          includeGrammar: true,
        },
      });

      const response: ApiResponse<typeof metricsResult> = {
        success: true,
        message: '텍스트 메트릭 분석이 완료되었습니다.',
        data: metricsResult,
        timestamp: new Date().toISOString(),
        requestId: (req as ExtendedRequest).requestId ?? 'unknown',
      };

      const responseTime = Date.now() - startTime;
      performanceMonitor.recordHttpMetric(
        '/api/analysis/metrics',
        'POST',
        200,
        responseTime,
        {
          requestId: (req as ExtendedRequest).requestId ?? 'unknown',
        }
      );

      res.status(200).json(response);
    } catch (error) {
      const errorObj =
        error instanceof Error ? error : new Error(String(error));

      typedLogger.error('메트릭 분석 오류', {
        requestId: (req as ExtendedRequest).requestId ?? 'unknown',
        error: errorObj,
      });

      const responseTime = Date.now() - startTime;
      performanceMonitor.recordHttpMetric(
        '/api/analysis/metrics',
        'POST',
        500,
        responseTime,
        {
          requestId: (req as ExtendedRequest).requestId ?? 'unknown',
        }
      );

      performanceMonitor.recordError(errorObj, {
        endpoint: '/api/analysis/metrics',
        method: 'POST',
        requestId: (req as ExtendedRequest).requestId ?? 'unknown',
      });

      const response: ApiResponse<null> = {
        success: false,
        message: '메트릭 분석 중 오류가 발생했습니다.',
        error: '내부 서버 오류',
        timestamp: new Date().toISOString(),
        requestId: (req as ExtendedRequest).requestId ?? 'unknown',
      };
      res.status(500).json(response);
    }
  });

  /**
   * GET /api/analysis/stats
   * 분석 통계 조회 (관리자용)
   */
  router.get('/stats', async (req: Request, res: Response) => {
    const startTime = Date.now();

    try {
      const stats = truthLensFeedbackService.getFeedbackStats();

      const response: ApiResponse<typeof stats> = {
        success: true,
        message: '분석 통계 조회가 완료되었습니다.',
        data: stats,
        timestamp: new Date().toISOString(),
        requestId: (req as ExtendedRequest).requestId ?? 'unknown',
      };

      const responseTime = Date.now() - startTime;
      performanceMonitor.recordHttpMetric(
        '/api/analysis/stats',
        'GET',
        200,
        responseTime,
        {
          requestId: (req as ExtendedRequest).requestId ?? 'unknown',
        }
      );

      res.status(200).json(response);
    } catch (error) {
      const errorObj =
        error instanceof Error ? error : new Error(String(error));

      typedLogger.error('통계 조회 오류', {
        requestId: (req as ExtendedRequest).requestId ?? 'unknown',
        error: errorObj,
      });

      const responseTime = Date.now() - startTime;
      performanceMonitor.recordHttpMetric(
        '/api/analysis/stats',
        'GET',
        500,
        responseTime,
        {
          requestId: (req as ExtendedRequest).requestId ?? 'unknown',
        }
      );

      performanceMonitor.recordError(errorObj, {
        endpoint: '/api/analysis/stats',
        method: 'GET',
        requestId: (req as ExtendedRequest).requestId ?? 'unknown',
      });

      const response: ApiResponse<null> = {
        success: false,
        message: '통계 조회 중 오류가 발생했습니다.',
        error: '내부 서버 오류',
        timestamp: new Date().toISOString(),
        requestId: (req as ExtendedRequest).requestId ?? 'unknown',
      };
      res.status(500).json(response);
    }
  });

  return router;
}

export default createAnalysisRouter;
