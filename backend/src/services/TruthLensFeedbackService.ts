import crypto from 'crypto';
import { InMemoryFeedbackRepository } from '../infrastructure/truthlens/repositories/InMemoryFeedbackRepository.js';
import type {
  FeedbackRequestType,
  FeedbackResponseType,
} from '../schemas/truthlens-api.js';
import { FeedbackRecord } from '../domain/truthlens/entities/FeedbackRecord.js';
import type { FeedbackStats } from '../domain/truthlens/services/IFeedbackRepository.js';

export class TruthLensFeedbackService {
  private readonly _repository = new InMemoryFeedbackRepository();

  public async submitFeedback(
    payload: Readonly<FeedbackRequestType>,
    _requestId: string,
    userAgent?: string,
    ipAddress?: string
  ): Promise<FeedbackResponseType> {
    const record = FeedbackRecord.create({
      id: `fb_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      analysisId: payload.analysisId,
      type: payload.type,
      rating: payload.rating,
      actualAiGenerated: payload.actualAiGenerated,
      comment: payload.comment,
      userAgent,
      ipHash: this._hashIp(ipAddress ?? 'unknown'),
      timestamp: new Date(),
    });

    const existing = await this._repository.findByAnalysisAndIp(
      record.analysisId,
      record.toJSON().ipHash
    );

    if (existing) {
      return {
        success: true,
        message: '동일한 분석에 대해 이미 피드백을 제출하셨습니다.',
        feedbackId: existing.toJSON().id,
      };
    }

    await this._repository.save(record);
    return {
      success: true,
      message: '피드백이 성공적으로 수집되었습니다.',
      feedbackId: record.toJSON().id,
    };
  }

  public async getFeedbackStats(): Promise<FeedbackStats> {
    return this._repository.getStats();
  }

  private _hashIp(ip: Readonly<string>): string {
    return crypto
      .createHash('sha256')
      .update(`${ip}:truthlens_salt`)
      .digest('hex');
  }
}
