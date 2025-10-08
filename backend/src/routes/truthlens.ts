/* eslint-disable @typescript-eslint/prefer-readonly-parameter-types */
import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';

import { TruthLensController } from '../application/controllers/TruthLensController.js';
import { TruthLensApplicationService } from '../application/services/TruthLensApplicationService.js';
import { InMemoryAnalysisCache } from '../infrastructure/truthlens/cache/InMemoryAnalysisCache.js';
import { HybridAnalysisService } from '../infrastructure/truthlens/analysis/HybridAnalysisService.js';
import { InMemoryFeedbackRepository } from '../infrastructure/truthlens/repositories/InMemoryFeedbackRepository.js';
import { TruthLensModelService } from '../services/TruthLensModelService.js';
import { AIDetectionService } from '../services/AIDetectionService.js';

const asyncHandler = (
  handler: (req: Readonly<Request>, res: Response) => Promise<void> | void
) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(handler(req as Readonly<Request>, res)).catch(next);
  };
};

const createRateLimitMessage = (
  message: string,
  retryAfter: number
): object => ({
  error: 'RATE_LIMIT_EXCEEDED',
  message,
  code: 'TOO_MANY_REQUESTS',
  timestamp: new Date().toISOString(),
  retryAfter,
});

const analyzeRateLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: createRateLimitMessage(
    '요청 한도를 초과했습니다. 잠시 후 다시 시도해주세요',
    60
  ),
});

const feedbackRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: createRateLimitMessage(
    '피드백 제출 한도를 초과했습니다. 잠시 후 다시 시도해주세요',
    900
  ),
});

const analysisCache = new InMemoryAnalysisCache();
const aiDetectionService = new AIDetectionService();
const analysisService = new HybridAnalysisService({
  cache: analysisCache,
  aiDetectionService,
});
const feedbackRepository = new InMemoryFeedbackRepository();
const modelService = new TruthLensModelService();

const applicationService = new TruthLensApplicationService({
  analysisService,
  analysisCache,
  modelService,
  feedbackRepository,
});

const controller = new TruthLensController(applicationService);

const router = Router();

router.post(
  '/analyze',
  analyzeRateLimit,
  asyncHandler(controller.analyze.bind(controller))
);
router.get('/models', asyncHandler(controller.listModels.bind(controller)));
router.post(
  '/feedback',
  feedbackRateLimit,
  asyncHandler(controller.submitFeedback.bind(controller))
);
router.get('/health', asyncHandler(controller.health.bind(controller)));

export { router as truthLensRouter };
