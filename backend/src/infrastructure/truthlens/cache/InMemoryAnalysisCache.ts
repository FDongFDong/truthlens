/* eslint-disable @typescript-eslint/prefer-readonly-parameter-types */
import type { TextAnalysisResult } from '../../../domain/truthlens/entities/TextAnalysisResult.js';
import type { IAnalysisCache } from '../../../domain/truthlens/services/IAnalysisService.js';
import type { AdvancedLinguisticMetrics } from '../../../services/AdvancedLinguisticAnalyzer.js';

interface CacheItem {
  hash: string;
  mode: string;
  result: TextAnalysisResult;
  timestamp: number;
}

interface MetricsCacheItem {
  hash: string;
  metrics: AdvancedLinguisticMetrics;
  timestamp: number;
}

// ===== I-prefix 타입 별칭들 (하위 호환성) =====
export type ICacheItem = CacheItem;
export type IMetricsCacheItem = MetricsCacheItem;

export class InMemoryAnalysisCache implements IAnalysisCache {
  private _items: ICacheItem[] = [];
  private _metricsItems: IMetricsCacheItem[] = [];
  private readonly _maxSize: number;
  private readonly _ttl: number;
  private readonly _startedAt = Date.now();
  private _totalRequests = 0;
  private _cacheHits = 0;
  private _metricsRequests = 0;
  private _metricsHits = 0;
  private _totalProcessingTime = 0;
  private _lastProcessingTime = 0;

  constructor({ maxSize = 1000, ttlMs = 60 * 60 * 1000 } = {}) {
    this._maxSize = maxSize;
    this._ttl = ttlMs;
    setInterval(() => {
      this._prune();
    }, ttlMs).unref();
  }

  public addProcessingMetric(duration: number, wasHit: boolean): void {
    this._totalRequests += 1;
    this._lastProcessingTime = duration;
    this._totalProcessingTime += duration;
    if (wasHit) {
      this._cacheHits += 1;
    }
  }

  public get(hash: string, mode: string): TextAnalysisResult | null {
    const now = Date.now();
    this._items = this._items.filter(item => now - item.timestamp < this._ttl);
    const found = this._items.find(
      item => item.hash === hash && item.mode === mode
    );
    if (found == null) {
      return null;
    }
    this.addProcessingMetric(0, true);
    return found.result;
  }

  public getMetrics(hash: string): AdvancedLinguisticMetrics | null {
    const now = Date.now();
    this._metricsItems = this._metricsItems.filter(
      item => now - item.timestamp < this._ttl
    );
    const found = this._metricsItems.find(item => item.hash === hash);

    this._metricsRequests += 1;
    if (found == null) {
      return null;
    }
    this._metricsHits += 1;
    return found.metrics;
  }

  public set(hash: string, mode: string, result: TextAnalysisResult): void {
    this._items = this._items.filter(
      item => !(item.hash === hash && item.mode === mode)
    );

    if (this._items.length >= this._maxSize) {
      const removeCount = Math.max(1, Math.floor(this._maxSize * 0.1));
      this._items.sort((a, b) => a.timestamp - b.timestamp);
      this._items.splice(0, removeCount);
    }

    this._items.push({ hash, mode, result, timestamp: Date.now() });
  }

  public setMetrics(hash: string, metrics: AdvancedLinguisticMetrics): void {
    this._metricsItems = this._metricsItems.filter(item => item.hash !== hash);

    if (this._metricsItems.length >= this._maxSize) {
      const removeCount = Math.max(1, Math.floor(this._maxSize * 0.1));
      this._metricsItems.sort((a, b) => a.timestamp - b.timestamp);
      this._metricsItems.splice(0, removeCount);
    }

    this._metricsItems.push({ hash, metrics, timestamp: Date.now() });
  }

  public stats(): {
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
  } {
    const avgProcessingTime =
      this._totalRequests === 0
        ? 0
        : Math.round(this._totalProcessingTime / this._totalRequests);

    const cacheHitRate =
      this._totalRequests === 0
        ? 0
        : (this._cacheHits / this._totalRequests) * 100;
    const metricsHitRate =
      this._metricsRequests === 0
        ? 0
        : (this._metricsHits / this._metricsRequests) * 100;

    return {
      size: this._items.length,
      metricsSize: this._metricsItems.length,
      maxSize: this._maxSize,
      uptimeMs: Date.now() - this._startedAt,
      totalRequests: this._totalRequests,
      cacheHits: this._cacheHits,
      metricsRequests: this._metricsRequests,
      metricsHits: this._metricsHits,
      avgProcessingTime,
      lastProcessingTime: this._lastProcessingTime,
      cacheHitRate: Math.round(cacheHitRate * 100) / 100,
      metricsHitRate: Math.round(metricsHitRate * 100) / 100,
    };
  }

  private _prune(): void {
    const now = Date.now();
    this._items = this._items.filter(item => now - item.timestamp < this._ttl);
    this._metricsItems = this._metricsItems.filter(
      item => now - item.timestamp < this._ttl
    );
  }
}
