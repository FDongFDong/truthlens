/* eslint-disable @typescript-eslint/prefer-readonly-parameter-types */
import type { FeedbackRecord } from '../../../domain/truthlens/entities/FeedbackRecord.js';
import type {
  IFeedbackStats,
  IFeedbackRepository,
  IRatingDistribution,
  ITypeDistribution,
} from '../../../domain/truthlens/services/IFeedbackRepository.js';

interface RepositoryConfig {
  maxEntries?: number;
  pruneAfterDays?: number;
}

// ===== I-prefix 타입 별칭들 (하위 호환성) =====
export type IRepositoryConfig = RepositoryConfig;

export class InMemoryFeedbackRepository implements IFeedbackRepository {
  // eslint-disable-next-line @typescript-eslint/prefer-readonly
  private _records: FeedbackRecord[] = [];
  // eslint-disable-next-line @typescript-eslint/prefer-readonly
  private _processingDurations: number[] = [];
  private readonly _maxEntries: number;
  private readonly _pruneAfterMs: number;

  constructor({
    maxEntries = 10000,
    pruneAfterDays = 30,
  }: IRepositoryConfig = {}) {
    this._maxEntries = maxEntries;
    this._pruneAfterMs = pruneAfterDays * 24 * 60 * 60 * 1000;
    setInterval(
      () => {
        void this.prune();
      },
      6 * 60 * 60 * 1000
    ).unref();
  }

  public save(record: Readonly<FeedbackRecord>): Promise<void> {
    if (this._records.length >= this._maxEntries) {
      const removeCount = Math.floor(this._maxEntries * 0.1) ?? 1;
      this._records.sort(
        (a, b) => a.timestamp.getTime() - b.timestamp.getTime()
      );
      this._records.splice(0, removeCount);
    }

    this._records.push(record as FeedbackRecord);
    return Promise.resolve();
  }

  public findByAnalysisAndIp(
    analysisId: string,
    ipHash: string
  ): Promise<FeedbackRecord | null> {
    const found = this._records.find(
      item => item.analysisId === analysisId && item.toJSON().ipHash === ipHash
    );
    return Promise.resolve(found ?? null);
  }

  public all(): Promise<FeedbackRecord[]> {
    return Promise.resolve([...this._records]);
  }

  public prune(): Promise<void> {
    const threshold = Date.now() - this._pruneAfterMs;
    for (let index = this._records.length - 1; index >= 0; index -= 1) {
      const record = this._records[index];
      if (record != null && record.timestamp.getTime() <= threshold) {
        this._records.splice(index, 1);
      }
    }
    return Promise.resolve();
  }

  public addProcessingDuration(duration: Readonly<number>): void {
    this._processingDurations.push(duration);
    if (this._processingDurations.length > 5000) {
      this._processingDurations.shift();
    }
  }

  public getStats(): Promise<IFeedbackStats> {
    const ratingDistribution: IRatingDistribution = {
      rating1: 0,
      rating2: 0,
      rating3: 0,
      rating4: 0,
      rating5: 0,
    };
    const typeDistribution: ITypeDistribution = {
      accuracy: 0,
      suggestion: 0,
      performance: 0,
      general: 0,
      false_positive: 0,
      false_negative: 0,
    };

    this._records.forEach(record => {
      const json = record.toJSON();
      ratingDistribution[`rating${json.rating as 1 | 2 | 3 | 4 | 5}`] += 1;
      typeDistribution[json.type] += 1;
    });

    const now = Date.now();
    const recentThreshold = now - 24 * 60 * 60 * 1000;
    const recentFeedbacks = this._records.filter(
      record => record.timestamp.getTime() > recentThreshold
    ).length;

    const averageResponseTime =
      this._processingDurations.length === 0
        ? 0
        : Math.round(
            this._processingDurations.reduce(
              (sum, duration) => sum + duration,
              0
            ) / this._processingDurations.length
          );

    return Promise.resolve({
      totalCount: this._records.length,
      ratingDistribution,
      typeDistribution,
      recentFeedbacks,
      averageResponseTime,
    });
  }
}
