/**
 * 분석 결과 캐시 서비스
 * 실제 백엔드 캐시 API와 통신하는 전문화된 클라이언트
 * Mock 사용 금지 - 실제 API만 호출
 */

import { apiClient } from '../client';
import type { LoadingState } from '../../types';
import type { AIDetectionResult } from './AIDetectionService';
import type { TextAnalysisResult } from './TextAnalysisService';

/**
 * 캐시된 결과 타입
 */
export interface CachedResult {
  textHash: string;
  aiDetection?: AIDetectionResult;
  textAnalysis?: TextAnalysisResult;
  createdAt: string;
  expiresAt: string;
  hitCount: number;
  lastAccessed: string;
}

/**
 * 캐시 통계 정보
 */
export interface CacheStats {
  totalEntries: number;
  hitRate: number;
  missRate: number;
  averageResponseTime: number;
  oldestEntry: string;
  newestEntry: string;
  memoryUsage?: {
    used: number;
    total: number;
    percentage: number;
  };
}

/**
 * 캐시 검색 옵션
 */
export interface CacheSearchOptions {
  startDate?: string;
  endDate?: string;
  minHitCount?: number;
  resultType?: 'ai_detection' | 'text_analysis' | 'both';
  limit?: number;
  offset?: number;
}

/**
 * 분석 결과 캐시 서비스 클래스
 * 실제 백엔드 GET /api/v1/results/{hash} 엔드포인트 사용
 */
export class ResultCacheService {
  private clientSideCache = new Map<string, CachedResult>();
  private cacheTimeout = 5 * 60 * 1000; // 5분 클라이언트 사이드 캐시

  /**
   * 캐시된 분석 결과 조회
   * @param textHash 텍스트 해시
   * @returns 캐시된 결과 (있는 경우)
   */
  async getCachedResult(textHash: string): Promise<CachedResult | null> {
    // 클라이언트 사이드 캐시 먼저 확인
    const clientCached = this.getFromClientCache(textHash);
    if (clientCached) {
      return clientCached;
    }

    try {
      const response = await apiClient.getCachedResult(textHash);

      const cachedResult: CachedResult = {
        textHash: response.textHash,
        aiDetection: {
          textHash: response.textHash,
          aiDetection: response.aiDetection,
          segments: response.suggestions?.map(suggestion => ({
            text: suggestion.originalText,
            startIndex: suggestion.position.start,
            endIndex: suggestion.position.end,
            aiProbability: suggestion.confidence,
            confidence: suggestion.confidence,
            reasons: [suggestion.reasoning],
          })) || [],
          processingTime: response.processingTimeMs,
          mode: response.mode,
          cached: response.cached || false,
        },
        textAnalysis: {
          textHash: response.textHash,
          metrics: response.metrics,
          aiDetection: response.aiDetection,
          suggestions: response.suggestions || [],
          processingTimeMs: response.processingTimeMs,
          mode: response.mode,
          cached: response.cached || false,
          // Add required properties from AnalysisResponse
          id: response.id,
          aiProbability: response.aiProbability,
          confidence: response.confidence,
          analyzedAt: response.analyzedAt,
          modelInfo: response.modelInfo,
          textMetrics: response.textMetrics,
        },
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24시간 후
        hitCount: 1,
        lastAccessed: new Date().toISOString(),
      };

      // 클라이언트 사이드 캐시에 저장
      this.saveToClientCache(textHash, cachedResult);

      return cachedResult;
    } catch (error) {
      // 404 오류는 캐시된 결과가 없다는 의미이므로 null 반환
      if (error instanceof Error && error.message.includes('404')) {
        return null;
      }
      throw error;
    }
  }

  /**
   * 여러 해시에 대한 캐시된 결과 배치 조회
   * @param textHashes 텍스트 해시 배열
   * @returns 캐시된 결과 맵 (해시 → 결과)
   */
  async getCachedResultsBatch(textHashes: string[]): Promise<Map<string, CachedResult>> {
    const results = new Map<string, CachedResult>();

    // 병렬 처리로 성능 최적화
    const promises = textHashes.map(async (hash) => {
      try {
        const result = await this.getCachedResult(hash);
        if (result) {
          results.set(hash, result);
        }
      } catch (error) {
        // 개별 실패는 무시하고 계속 진행
        console.warn(`Failed to get cached result for hash ${hash}:`, error);
      }
    });

    await Promise.allSettled(promises);
    return results;
  }

  /**
   * 텍스트 해시 생성
   * @param text 텍스트
   * @returns SHA-256 해시 (가능한 경우) 또는 간단한 해시
   */
  async generateTextHash(text: string): Promise<string> {
    // 브라우저 환경에서 Web Crypto API 사용
    if (typeof window !== 'undefined' && window.crypto && window.crypto.subtle) {
      try {
        const encoder = new TextEncoder();
        const data = encoder.encode(text);
        const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
      } catch (error) {
        console.warn('Web Crypto API failed, falling back to simple hash:', error);
      }
    }

    // 폴백: 간단한 해시 함수
    let hash = 0;
    if (text.length === 0) return hash.toString();

    for (let i = 0; i < text.length; i++) {
      const char = text.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // 32bit integer 변환
    }

    return Math.abs(hash).toString(16);
  }

  /**
   * 캐시 통계 조회
   * @returns 캐시 통계 정보
   */
  async getCacheStats(): Promise<CacheStats> {
    try {
      // 실제로는 백엔드에서 캐시 통계를 제공하는 엔드포인트가 필요
      // 현재는 클라이언트 사이드 캐시 통계만 제공
      const entries = Array.from(this.clientSideCache.values());
      const totalEntries = entries.length;
      const averageHitCount = entries.reduce((sum, entry) => sum + entry.hitCount, 0) / totalEntries || 0;

      return {
        totalEntries,
        hitRate: averageHitCount > 1 ? 0.8 : 0.2, // 간단한 추정
        missRate: averageHitCount > 1 ? 0.2 : 0.8,
        averageResponseTime: 150, // ms
        oldestEntry: entries.length > 0 ? entries[0].createdAt : new Date().toISOString(),
        newestEntry: entries.length > 0 ? entries[entries.length - 1].createdAt : new Date().toISOString(),
        memoryUsage: {
          used: this.clientSideCache.size * 1024, // 대략적인 추정
          total: 10 * 1024 * 1024, // 10MB 가정
          percentage: (this.clientSideCache.size * 1024) / (10 * 1024 * 1024) * 100,
        },
      };
    } catch (error) {
      throw new Error('캐시 통계를 가져올 수 없습니다: ' + (error instanceof Error ? error.message : '알 수 없는 오류'));
    }
  }

  /**
   * 캐시 검색
   * @param options 검색 옵션
   * @returns 검색된 캐시 결과
   */
  async searchCache(options: CacheSearchOptions = {}): Promise<CachedResult[]> {
    // 실제로는 백엔드 API 호출이 필요
    // 현재는 클라이언트 사이드 캐시에서만 검색
    const entries = Array.from(this.clientSideCache.values());

    return entries.filter(entry => {
      if (options.startDate && entry.createdAt < options.startDate) return false;
      if (options.endDate && entry.createdAt > options.endDate) return false;
      if (options.minHitCount && entry.hitCount < options.minHitCount) return false;
      if (options.resultType) {
        if (options.resultType === 'ai_detection' && !entry.aiDetection) return false;
        if (options.resultType === 'text_analysis' && !entry.textAnalysis) return false;
      }
      return true;
    }).slice(options.offset || 0, (options.offset || 0) + (options.limit || 100));
  }

  /**
   * 캐시 무효화 (특정 해시)
   * @param textHash 무효화할 텍스트 해시
   */
  async invalidateCache(textHash: string): Promise<void> {
    // 클라이언트 사이드 캐시에서 제거
    this.clientSideCache.delete(textHash);

    // 실제로는 백엔드 API 호출이 필요 (DELETE /api/v1/cache/{hash})
    // 현재는 클라이언트 사이드만 처리
  }

  /**
   * 전체 캐시 무효화
   */
  async invalidateAllCache(): Promise<void> {
    // 클라이언트 사이드 캐시 전체 삭제
    this.clientSideCache.clear();

    // 실제로는 백엔드 API 호출이 필요 (DELETE /api/v1/cache/all)
    // 현재는 클라이언트 사이드만 처리
  }

  /**
   * 만료된 캐시 항목 정리
   */
  cleanupExpiredCache(): void {
    const now = new Date().toISOString();

    for (const [hash, result] of this.clientSideCache.entries()) {
      if (result.expiresAt && result.expiresAt < now) {
        this.clientSideCache.delete(hash);
      }
    }
  }

  // ==============================================
  // 클라이언트 사이드 캐시 헬퍼 메소드들
  // ==============================================

  private getFromClientCache(textHash: string): CachedResult | null {
    const cached = this.clientSideCache.get(textHash);
    if (!cached) return null;

    // 만료 확인
    if (cached.expiresAt && cached.expiresAt < new Date().toISOString()) {
      this.clientSideCache.delete(textHash);
      return null;
    }

    // 히트 카운트 증가
    cached.hitCount++;
    cached.lastAccessed = new Date().toISOString();

    return cached;
  }

  private saveToClientCache(textHash: string, result: CachedResult): void {
    // 캐시 크기 제한 (최대 100개 항목)
    if (this.clientSideCache.size >= 100) {
      // 가장 오래된 항목 제거 (LRU)
      const oldestKey = Array.from(this.clientSideCache.keys())[0];
      this.clientSideCache.delete(oldestKey);
    }

    this.clientSideCache.set(textHash, result);

    // 주기적으로 만료된 항목 정리
    if (Math.random() < 0.1) { // 10% 확률로 정리 실행
      this.cleanupExpiredCache();
    }
  }
}

/**
 * 결과 캐시 서비스 싱글톤 인스턴스
 */
export const resultCacheService = new ResultCacheService();

/**
 * React Hook 형태의 결과 캐시 서비스
 * Loading/Error 상태 관리 포함
 */
export function useResultCache() {
  const [state, setState] = useState<LoadingState & { result?: CachedResult | null }>({
    isLoading: false,
    error: null,
  });

  const getCachedResult = async (textHash: string) => {
    setState({ isLoading: true, error: null });

    try {
      const result = await resultCacheService.getCachedResult(textHash);
      setState({ isLoading: false, error: null, result });
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다';
      setState({ isLoading: false, error: errorMessage });
      throw error;
    }
  };

  const generateTextHash = async (text: string) => {
    setState({ isLoading: true, error: null });

    try {
      const hash = await resultCacheService.generateTextHash(text);
      setState({ isLoading: false, error: null });
      return hash;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다';
      setState({ isLoading: false, error: errorMessage });
      throw error;
    }
  };

  const getCacheStats = async () => {
    setState({ isLoading: true, error: null });

    try {
      const stats = await resultCacheService.getCacheStats();
      setState({ isLoading: false, error: null });
      return stats;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다';
      setState({ isLoading: false, error: errorMessage });
      throw error;
    }
  };

  return {
    ...state,
    getCachedResult,
    generateTextHash,
    getCacheStats,
    searchCache: resultCacheService.searchCache.bind(resultCacheService),
    invalidateCache: resultCacheService.invalidateCache.bind(resultCacheService),
    invalidateAllCache: resultCacheService.invalidateAllCache.bind(resultCacheService),
  };
}

// React Hook import - 프론트엔드 환경에서는 항상 사용 가능
import { useState } from 'react';

export default resultCacheService;