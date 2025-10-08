/* eslint-disable @typescript-eslint/prefer-readonly-parameter-types */
import type { FeedbackRecord } from '../entities/FeedbackRecord.js';

export interface RatingDistribution {
  rating1: number;
  rating2: number;
  rating3: number;
  rating4: number;
  rating5: number;
}

export interface TypeDistribution {
  accuracy: number;
  suggestion: number;
  performance: number;
  general: number;
  false_positive: number;
  false_negative: number;
}

export interface FeedbackStats {
  totalCount: number;
  ratingDistribution: RatingDistribution;
  typeDistribution: TypeDistribution;
  recentFeedbacks: number;
  averageResponseTime: number;
}

export interface FeedbackRepository {
  save(record: Readonly<FeedbackRecord>): Promise<void>;
  findByAnalysisAndIp(
    analysisId: string,
    ipHash: string
  ): Promise<FeedbackRecord | null>;
  prune(): Promise<void>;
  all(): Promise<FeedbackRecord[]>;
  addProcessingDuration(duration: Readonly<number>): void;
  getStats(): Promise<FeedbackStats>;
}

// ===== I-prefix 타입 별칭들 (하위 호환성) =====
export type IRatingDistribution = RatingDistribution;
export type ITypeDistribution = TypeDistribution;
export type IFeedbackStats = FeedbackStats;
export type IFeedbackRepository = FeedbackRepository;
