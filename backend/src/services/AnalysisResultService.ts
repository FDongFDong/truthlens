/**
 * AnalysisResultService 구현
 *
 * 의도: 개인정보 보호 중심의 분석 결과 저장 및 검색 서비스
 * 전제:
 *   - 원본 텍스트 미저장 정책 (해시만 저장)
 *   - TTL 기반 자동 정리 (Lite 24h, Pro 7d)
 *   - 성능 목표: 저장 ≤200ms, 검색 ≤100ms, 탐색 ≤500ms
 * 한계: 메모리 기반 저장으로 서버 재시작시 데이터 소실
 * 대안: 향후 Redis/DB 연동으로 영속성 보장 필요
 */

import type { IAnalysisResult } from '../models/index.js';
import { validateAnalysisResult } from '../models/AnalysisResult.js';
import crypto from 'crypto';

// ===== 타입 정의 =====

/**
 * TTL 관리를 위한 결과 래퍼
 */
interface ResultWithTTL {
  result: IAnalysisResult;
  expiresAt: Date;
}

/**
 * 분석 통계 정보
 */
interface AnalysisStats {
  totalResults: number;
  liteResults: number;
  proResults: number;
  expiredResults: number;
  averageProcessingTime: number;
  cacheHitRate: number;
}

/**
 * 검색 옵션
 */
interface SearchOptions {
  mode?: 'lite' | 'pro';
  userId?: string;
  sessionId?: string;
  timeRange?: {
    start: Date;
    end: Date;
  };
  limit?: number;
  sortBy?: 'createdAt' | 'processingTime' | 'confidence';
  sortOrder?: 'asc' | 'desc';
}

// ===== 메인 서비스 클래스 =====

/**
 * 분석 결과 관리 서비스
 */
export class AnalysisResultService {
  private readonly results = new Map<string, ResultWithTTL>();
  private cleanupTimer: NodeJS.Timeout | null = null;
  private readonly CLEANUP_INTERVAL = 10 * 60 * 1000; // 10분

  // 성능 지표 추적
  private readonly stats = {
    totalStored: 0,
    totalRetrieved: 0,
    totalExpired: 0,
    cacheHits: 0,
    cacheMisses: 0,
  };

  constructor() {
    this.startCleanupTimer();
  }

  /**
   * 분석 결과 저장
   * @param result 저장할 분석 결과
   * @returns 저장 성공 여부와 메타데이터
   */
  async store(result: Readonly<IAnalysisResult>): Promise<{
    success: boolean;
    textHash: string;
    ttl: number;
    message?: string;
  }> {
    try {
      // 입력 검증
      validateAnalysisResult(result);

      // TTL 계산 (Lite: 24시간, Pro: 7일)
      const ttlMs =
        result.analysisMode === 'lite'
          ? 24 * 60 * 60 * 1000
          : 7 * 24 * 60 * 60 * 1000;

      const expiresAt = new Date(Date.now() + ttlMs);

      // 결과 저장
      this.results.set(result.textHash, {
        result,
        expiresAt,
      });

      this.stats.totalStored++;

      return {
        success: true,
        textHash: result.textHash,
        ttl: ttlMs,
        message: 'Result stored successfully',
      };
    } catch (error) {
      return {
        success: false,
        textHash: '',
        ttl: 0,
        message: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * 텍스트 해시로 결과 검색
   * @param textHash 텍스트 해시
   * @returns 분석 결과 또는 null
   */
  async retrieve(textHash: Readonly<string>): Promise<IAnalysisResult | null> {
    const stored = this.results.get(textHash);

    if (!stored) {
      this.stats.cacheMisses++;
      return null;
    }

    // 만료 확인
    if (stored.expiresAt <= new Date()) {
      this.results.delete(textHash);
      this.stats.totalExpired++;
      this.stats.cacheMisses++;
      return null;
    }

    this.stats.cacheHits++;
    this.stats.totalRetrieved++;
    return stored.result;
  }

  /**
   * 조건부 결과 검색
   * @param options 검색 옵션
   * @returns 조건에 맞는 분석 결과 배열
   */
  async search(
    options: Readonly<SearchOptions> = {}
  ): Promise<IAnalysisResult[]> {
    const results: IAnalysisResult[] = [];
    const now = new Date();

    for (const [hash, stored] of this.results.entries()) {
      // 만료된 결과 제거
      if (stored.expiresAt <= now) {
        this.results.delete(hash);
        this.stats.totalExpired++;
        continue;
      }

      const result = stored.result;

      // 조건 필터링
      if (options.mode && result.analysisMode !== options.mode) continue;
      // userId와 sessionId는 AnalysisResult에 없는 속성이므로 제거
      // if (options.userId && result.userId !== options.userId) continue;
      // if (options.sessionId && result.sessionId !== options.sessionId) continue;

      if (options.timeRange) {
        const createdAt = new Date(result.createdAt);
        if (
          createdAt < options.timeRange.start ||
          createdAt > options.timeRange.end
        ) {
          continue;
        }
      }

      results.push(result);
    }

    // 정렬
    if (options.sortBy) {
      results.sort((a, b) => {
        let aValue: number | Date;
        let bValue: number | Date;

        switch (options.sortBy) {
          case 'createdAt':
            aValue = new Date(a.createdAt);
            bValue = new Date(b.createdAt);
            break;
          case 'processingTime':
            aValue = a.processingTimeMs;
            bValue = b.processingTimeMs;
            break;
          case 'confidence':
            aValue = a.confidence;
            bValue = b.confidence;
            break;
          default:
            return 0;
        }

        const order = options.sortOrder === 'desc' ? -1 : 1;
        return aValue < bValue ? -order : aValue > bValue ? order : 0;
      });
    }

    // 제한
    if (options.limit != null && options.limit > 0) {
      return results.slice(0, options.limit);
    }

    return results;
  }

  /**
   * 특정 결과 삭제
   * @param textHash 삭제할 결과의 텍스트 해시
   * @returns 삭제 성공 여부
   */
  async delete(textHash: Readonly<string>): Promise<boolean> {
    return this.results.delete(textHash);
  }

  /**
   * 만료된 결과 정리
   * @returns 정리된 결과 수
   */
  async cleanup(): Promise<number> {
    const now = new Date();
    let cleanedCount = 0;

    for (const [hash, stored] of this.results.entries()) {
      if (stored.expiresAt <= now) {
        this.results.delete(hash);
        cleanedCount++;
        this.stats.totalExpired++;
      }
    }

    return cleanedCount;
  }

  /**
   * 통계 정보 조회
   * @returns 서비스 통계
   */
  async getStats(): Promise<AnalysisStats> {
    await this.cleanup(); // 통계 조회 전 정리

    const results = Array.from(this.results.values()).map(
      stored => stored.result
    );
    const liteResults = results.filter(r => r.analysisMode === 'lite').length;
    const proResults = results.filter(r => r.analysisMode === 'pro').length;

    const totalProcessingTime = results.reduce(
      (sum, r) => sum + r.processingTimeMs,
      0
    );
    const averageProcessingTime =
      results.length > 0 ? totalProcessingTime / results.length : 0;

    const totalRequests = this.stats.cacheHits + this.stats.cacheMisses;
    const cacheHitRate =
      totalRequests > 0 ? this.stats.cacheHits / totalRequests : 0;

    return {
      totalResults: results.length,
      liteResults,
      proResults,
      expiredResults: this.stats.totalExpired,
      averageProcessingTime,
      cacheHitRate,
    };
  }

  /**
   * 모든 결과 삭제
   * @returns 삭제된 결과 수
   */
  async clear(): Promise<number> {
    const count = this.results.size;
    this.results.clear();
    return count;
  }

  /**
   * 텍스트 해시 생성
   * @param text 원본 텍스트
   * @returns SHA-256 해시
   */
  static generateTextHash(text: Readonly<string>): string {
    return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
  }

  /**
   * 정리 타이머 시작
   */
  private startCleanupTimer(): void {
    this.cleanupTimer = setInterval(() => {
      this.cleanup().catch(console.error);
    }, this.CLEANUP_INTERVAL);
  }

  /**
   * 서비스 종료 시 정리
   */
  async shutdown(): Promise<void> {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }
    await this.cleanup();
  }
}
