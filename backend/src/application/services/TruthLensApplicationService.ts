/* eslint-disable @typescript-eslint/prefer-readonly-parameter-types */
import type { TextAnalysisRequestProps } from '../../domain/truthlens/entities/TextAnalysisRequest.js';
import { TextAnalysisRequest } from '../../domain/truthlens/entities/TextAnalysisRequest.js';
import type {
  AnalysisService,
  AnalysisCache,
} from '../../domain/truthlens/services/IAnalysisService.js';
import type { FeedbackRecordProps } from '../../domain/truthlens/entities/FeedbackRecord.js';
import { FeedbackRecord } from '../../domain/truthlens/entities/FeedbackRecord.js';
import type {
  FeedbackRepository,
  FeedbackStats,
} from '../../domain/truthlens/services/IFeedbackRepository.js';
import type { TruthLensModelService } from '../../services/TruthLensModelService.js';
import type {
  AnalyzeResponseType,
  FeedbackResponseType,
  ModelsResponseType,
} from '../../schemas/truthlens-api.js';

export interface TruthLensApplicationServiceDeps {
  analysisService: AnalysisService;
  analysisCache: AnalysisCache;
  modelService: TruthLensModelService;
  feedbackRepository: FeedbackRepository;
}

export class TruthLensApplicationService {
  private readonly _analysisService: AnalysisService;
  private readonly _analysisCache: AnalysisCache;
  private readonly _modelService: TruthLensModelService;
  private readonly _feedbackRepository: FeedbackRepository;

  constructor({
    analysisService,
    analysisCache,
    modelService,
    feedbackRepository,
  }: Readonly<TruthLensApplicationServiceDeps>) {
    this._analysisService = analysisService;
    this._analysisCache = analysisCache;
    this._modelService = modelService;
    this._feedbackRepository = feedbackRepository;
  }

  public async analyze(
    props: Readonly<TextAnalysisRequestProps>,
    requestId: string
  ): Promise<AnalyzeResponseType> {
    const request = TextAnalysisRequest.create(props);
    const result = await this._analysisService.analyze(request, requestId);
    return result.toJSON();
  }

  public async getModels(): Promise<ModelsResponseType> {
    return this._modelService.getAvailableModels();
  }

  public async submitFeedback(
    props: Readonly<FeedbackRecordProps>
  ): Promise<FeedbackResponseType> {
    const startedAt = Date.now();
    const record = FeedbackRecord.create(props);

    const existing = await this._feedbackRepository.findByAnalysisAndIp(
      record.analysisId,
      record.toJSON().ipHash
    );
    if (existing) {
      this._feedbackRepository.addProcessingDuration(Date.now() - startedAt);
      return {
        success: true,
        message: '동일한 분석에 대해 이미 피드백을 제출하셨습니다.',
        feedbackId: existing.toJSON().id,
      };
    }

    await this._feedbackRepository.save(record);
    this._feedbackRepository.addProcessingDuration(Date.now() - startedAt);
    return {
      success: true,
      message: '피드백이 성공적으로 수집되었습니다.',
      feedbackId: record.toJSON().id,
    };
  }

  public async getFeedbackStats(): Promise<FeedbackStats> {
    return this._feedbackRepository.getStats();
  }

  public getAnalysisCacheStats(): ReturnType<AnalysisCache['stats']> {
    return this._analysisCache.stats();
  }
}
