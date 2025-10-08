/* eslint-disable @typescript-eslint/prefer-readonly-parameter-types */
import crypto from 'crypto';
import type { Request, Response } from 'express';

import type { TruthLensApplicationService } from '../services/TruthLensApplicationService.js';
import {
  analyzeRequestSchema,
  feedbackRequestSchema,
  validateAnalyzeOptions,
  validateKoreanText,
  validateTextLength,
  type AnalyzeRequestType,
  type FeedbackRequestType,
} from '../../schemas/truthlens-api.js';
import { typedLogger } from '../../utils/logger.js';

const MAX_TEXT_LENGTH = 8000;

const sanitizeHeader = (value: Readonly<unknown>): string | null => {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const buildRequestId = (req: Readonly<Request>): string => {
  if (typeof req.requestId === 'string' && req.requestId.length > 0) {
    return req.requestId;
  }
  return `req_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
};

export class TruthLensController {
  private readonly _service: TruthLensApplicationService;

  constructor(service: TruthLensApplicationService) {
    this._service = service;
  }

  public async analyze(req: Readonly<Request>, res: Response): Promise<void> {
    const requestId = buildRequestId(req);
    try {
      const payload = this._parseAnalyzePayload(req.body);
      const response = await this._service.analyze(payload, requestId);
      res.json(response);
    } catch (error) {
      this._handleError(res, error, 'ANALYZE_FAILED', 'ANALYZE_INVALID_INPUT');
    }
  }

  public async listModels(
    _req: Readonly<Request>,
    res: Response
  ): Promise<void> {
    const response = await this._service.getModels();
    res.json(response);
  }

  public async submitFeedback(
    req: Readonly<Request>,
    res: Response
  ): Promise<void> {
    try {
      const payload = this._parseFeedbackPayload(req.body);
      const userAgent =
        sanitizeHeader(req.get('User-Agent') ?? '') ?? 'unknown';
      const ipAddress = req.ip ?? 'unknown';

      const response = await this._service.submitFeedback({
        id: `fb_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        analysisId: payload.analysisId,
        type: payload.type,
        rating: payload.rating,
        actualAiGenerated: payload.actualAiGenerated,
        comment: payload.comment,
        ipHash: this._hashIp(ipAddress),
        timestamp: new Date(),
        userAgent,
      });

      res.status(201).json(response);
    } catch (error) {
      this._handleError(res, error, 'FEEDBACK_FAILED', 'INVALID_FEEDBACK');
    }
  }

  public async health(_req: Readonly<Request>, res: Response): Promise<void> {
    const cacheStats = this._service.getAnalysisCacheStats();
    const feedbackStats = await this._service.getFeedbackStats();
    const models = await this._service.getModels();
    const healthyModels = models.models.filter(
      model => model.performance.f1Score >= 0.75
    ).length;

    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      version: process.env.TRUTHLENS_VERSION ?? '1.0.0',
      services: {
        analysis: {
          cacheSize: cacheStats.size,
          maxCacheSize: cacheStats.maxSize,
          cacheHitRate: cacheStats.cacheHits,
          totalRequests: cacheStats.totalRequests,
          averageProcessingTimeMs: cacheStats.avgProcessingTime,
          lastProcessingTimeMs: cacheStats.lastProcessingTime,
          uptimeMs: cacheStats.uptimeMs,
        },
        models: {
          totalModels: models.models.length,
          healthyModels,
        },
        feedback: feedbackStats,
      },
    });
  }

  private _parseAnalyzePayload(body: Readonly<unknown>): AnalyzeRequestType {
    const parsed = analyzeRequestSchema.parse(body);

    if (!validateKoreanText(parsed.text)) {
      throw new Error(
        '지원되지 않는 특수문자가 포함되어 있습니다. 한국어, 영어, 숫자, 기본 특수문자만 지원됩니다.'
      );
    }

    if (!validateTextLength(parsed.text, 1, MAX_TEXT_LENGTH)) {
      const message =
        parsed.text.length > MAX_TEXT_LENGTH
          ? '텍스트가 너무 깁니다 (최대 8000자)'
          : '텍스트가 비어있습니다';
      throw new Error(message);
    }

    if (!validateAnalyzeOptions(parsed.mode, parsed.options)) {
      throw new Error('Lite 모드에서는 개선 제안을 요청할 수 없습니다');
    }

    return parsed;
  }

  private _parseFeedbackPayload(body: Readonly<unknown>): FeedbackRequestType {
    return feedbackRequestSchema.parse(body);
  }

  private _handleError(
    res: Response,
    error: unknown,
    errorCode: string,
    apiCode: string
  ): void {
    const errorObj = error instanceof Error ? error : new Error(String(error));
    typedLogger.error('TruthLensController error', {
      error: errorObj,
      errorCode,
      apiCode,
    });

    res.status(400).json({
      error: errorCode,
      message: errorObj.message,
      code: apiCode,
      timestamp: new Date().toISOString(),
    });
  }

  private _hashIp(ip: Readonly<string>): string {
    return crypto
      .createHash('sha256')
      .update(`${ip}:truthlens_salt`)
      .digest('hex');
  }
}
