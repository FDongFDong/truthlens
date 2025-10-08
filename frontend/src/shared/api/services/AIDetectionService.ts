/**
 * AI 텍스트 검출 서비스
 * 실제 백엔드 AI 검출 API와 통신하는 전문화된 클라이언트
 * Mock 사용 금지 - 실제 API만 호출
 */

import { apiClient, type AnalysisRequest, type AnalysisResponse } from '../client';
import type { LoadingState } from '../../types';

/**
 * AI 검출 결과 타입 (백엔드 응답과 매칭)
 */
export interface AIDetectionResult {
  textHash: string;
  aiDetection: {
    probability: number;
    confidence: number;
    modelInfo: {
      name: string;
      version: string;
      accuracy: number;
    };
  };
  segments?: Array<{
    text: string;
    startIndex: number;
    endIndex: number;
    aiProbability: number;
    confidence: number;
    reasons?: string[];
  }>;
  processingTime: number;
  mode: 'lite' | 'pro';
  cached: boolean;
}

/**
 * AI 검출 서비스 클래스
 * 실제 백엔드 POST /api/v1/analysis/detect 엔드포인트 사용
 */
export class AIDetectionService {
  /**
   * AI 텍스트 검출 분석 실행
   * @param text 분석할 텍스트
   * @param mode 분석 모드 (lite | pro)
   * @returns AI 검출 결과
   */
  async detectAIText(text: string, mode: 'lite' | 'pro' = 'lite'): Promise<AIDetectionResult> {
    // 입력 검증
    if (!text || text.trim().length === 0) {
      throw new Error('분석할 텍스트가 필요합니다');
    }

    if (text.length > 50000) {
      throw new Error('텍스트가 너무 깁니다. 50,000자 이하로 제한해주세요');
    }

    const request: AnalysisRequest = {
      text: text.trim(),
      mode,
    };

    try {
      const response = await apiClient.detectAIText(request);

      return {
        textHash: response.textHash,
        aiDetection: response.aiDetection,
        segments: response.suggestions?.map(suggestion => ({
          text: suggestion.originalText,
          startIndex: suggestion.position.start,
          endIndex: suggestion.position.end,
          aiProbability: suggestion.confidence,
          confidence: suggestion.confidence,
          reasons: [suggestion.reasoning],
        })),
        processingTime: response.processingTimeMs,
        mode: response.mode,
        cached: response.cached ?? false,
      };
    } catch (error) {
      // 네트워크 오류나 서버 오류를 사용자 친화적 메시지로 변환
      if (error instanceof Error) {
        if (error.message.includes('네트워크')) {
          throw new Error('네트워크 연결을 확인해주세요');
        }
        if (error.message.includes('시간이 초과')) {
          throw new Error('서버 응답이 지연되고 있습니다. 잠시 후 다시 시도해주세요');
        }
        if (error.message.includes('500')) {
          throw new Error('서버에서 일시적인 오류가 발생했습니다. 잠시 후 다시 시도해주세요');
        }
      }
      throw error;
    }
  }

  /**
   * 캐시된 AI 검출 결과 조회
   * @param textHash 텍스트 해시
   * @returns 캐시된 결과 (있는 경우)
   */
  async getCachedDetectionResult(textHash: string): Promise<AIDetectionResult | null> {
    try {
      const response = await apiClient.getCachedResult(textHash);

      return {
        textHash: response.textHash,
        aiDetection: response.aiDetection,
        segments: response.suggestions?.map(suggestion => ({
          text: suggestion.originalText,
          startIndex: suggestion.position.start,
          endIndex: suggestion.position.end,
          aiProbability: suggestion.confidence,
          confidence: suggestion.confidence,
          reasons: [suggestion.reasoning],
        })),
        processingTime: response.processingTimeMs,
        mode: response.mode,
        cached: response.cached ?? false,
      };
    } catch (error) {
      // 404 오류는 캐시된 결과가 없다는 의미이므로 null 반환
      if (error instanceof Error && error.message.includes('404')) {
        return null;
      }
      throw error;
    }
  }

  /**
   * 배치 AI 검출 (여러 텍스트 동시 처리)
   * @param texts 분석할 텍스트 배열
   * @param mode 분석 모드
   * @returns AI 검출 결과 배열
   */
  async detectAITextBatch(
    texts: string[],
    mode: 'lite' | 'pro' = 'lite'
  ): Promise<AIDetectionResult[]> {
    if (!texts || texts.length === 0) {
      return [];
    }

    // 병렬 처리로 성능 최적화
    const promises = texts.map(text => this.detectAIText(text, mode));

    // 병렬 처리 결과 반환
    return await Promise.all(promises);
  }

  /**
   * 텍스트 해시 생성 (클라이언트 사이드 캐싱용)
   * @param text 텍스트
   * @returns 해시 문자열
   */
  generateTextHash(text: string): string {
    // 간단한 해시 생성 (실제로는 crypto.subtle.digest 사용 권장)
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
   * 세션 ID 생성
   * @returns UUID 형식 세션 ID
   */
  private generateSessionId(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }
}

/**
 * AI 검출 서비스 싱글톤 인스턴스
 */
export const aiDetectionService = new AIDetectionService();

// React Hook import - 프론트엔드 환경에서는 항상 사용 가능
import { useState } from 'react';

/**
 * React Hook 형태의 AI 검출 서비스
 * Loading/Error 상태 관리 포함
 */
export function useAIDetection() {
  const [state, setState] = useState<LoadingState & { result?: AIDetectionResult }>({
    isLoading: false,
    error: null,
  });

  const detectAI = async (text: string, mode: 'lite' | 'pro' = 'lite') => {
    setState({ isLoading: true, error: null });

    try {
      const result = await aiDetectionService.detectAIText(text, mode);
      setState({ isLoading: false, error: null, result });
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다';
      setState({ isLoading: false, error: errorMessage });
      throw error;
    }
  };

  const getCachedResult = async (textHash: string) => {
    setState({ isLoading: true, error: null });

    try {
      const result = await aiDetectionService.getCachedDetectionResult(textHash);
      setState({ isLoading: false, error: null, result: result || undefined });
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다';
      setState({ isLoading: false, error: errorMessage });
      throw error;
    }
  };

  return {
    ...state,
    detectAI,
    getCachedResult,
    generateTextHash: aiDetectionService.generateTextHash,
  };
}

export default aiDetectionService;