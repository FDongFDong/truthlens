/* eslint-disable @typescript-eslint/prefer-readonly-parameter-types */
import type { TextAnalysisRequest } from '../entities/TextAnalysisRequest.js';
import type { TextAnalysisResult } from '../entities/TextAnalysisResult.js';
import type { AdvancedLinguisticMetrics } from '../../../services/AdvancedLinguisticAnalyzer.js';

export interface AnalysisService {
  analyze(
    request: TextAnalysisRequest,
    requestId: string
  ): Promise<TextAnalysisResult>;
}

export interface AnalysisCache {
  get(hash: string, mode: string): TextAnalysisResult | null;
  set(hash: string, mode: string, result: TextAnalysisResult): void;
  getMetrics(hash: string): AdvancedLinguisticMetrics | null;
  setMetrics(hash: string, metrics: AdvancedLinguisticMetrics): void;
  addProcessingMetric(duration: number, wasHit: boolean): void;
  stats(): {
    size: number;
    metricsSize: number;
    maxSize: number;
    uptimeMs: number;
    totalRequests: number;
    cacheHits: number;
    metricsRequests: number;
    metricsHits: number;
    avgProcessingTime: number;
    lastProcessingTime: number;
    cacheHitRate: number;
    metricsHitRate: number;
  };
}

// ===== I-prefix 타입 별칭들 (하위 호환성) =====
export type IAnalysisService = AnalysisService;
export type IAnalysisCache = AnalysisCache;
