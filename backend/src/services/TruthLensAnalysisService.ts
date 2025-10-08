/* eslint-disable @typescript-eslint/prefer-readonly-parameter-types */
import { InMemoryAnalysisCache } from '../infrastructure/truthlens/cache/InMemoryAnalysisCache.js';
import { HybridAnalysisService } from '../infrastructure/truthlens/analysis/HybridAnalysisService.js';
import { TextAnalysisRequest } from '../domain/truthlens/entities/TextAnalysisRequest.js';
import type { IAIDetectionService } from './contracts/IAIDetectionService.js';
import type {
  AnalyzeRequestType,
  AnalyzeResponseType,
} from '../schemas/truthlens-api.js';

export class TruthLensAnalysisService {
  private readonly _cache = new InMemoryAnalysisCache();
  private readonly _aiDetectionService: IAIDetectionService;
  private readonly _analysisService: HybridAnalysisService;

  constructor(aiDetectionService: IAIDetectionService) {
    this._aiDetectionService = aiDetectionService;
    this._analysisService = new HybridAnalysisService({
      cache: this._cache,
      aiDetectionService: this._aiDetectionService,
    });
  }

  public async analyzeText(
    request: Readonly<AnalyzeRequestType>,
    requestId: string
  ): Promise<AnalyzeResponseType> {
    const domainRequest = TextAnalysisRequest.create({
      text: request.text,
      mode: request.mode,
      options: request.options,
    });

    const result = await this._analysisService.analyze(
      domainRequest,
      requestId
    );
    return result.toJSON();
  }

  public getServiceStatus(): ReturnType<InMemoryAnalysisCache['stats']> {
    return this._cache.stats();
  }
}
