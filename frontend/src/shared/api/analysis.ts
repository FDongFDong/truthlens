/**
 * 텍스트 분석 API 클라이언트
 *
 * 의도: 백엔드 분석 API와의 통신을 담당하는 클라이언트
 * 전제: REST API, JSON 통신, 에러 핸들링과 재시도 로직 포함
 * 한계: WebSocket 실시간 업데이트는 별도 구현 필요
 * 대안: GraphQL이나 tRPC로 타입 세이프한 통신 가능
 */

import type {
  ApiResponse,
  ApiError,
  AnalysisRequest,
  AnalysisResult,
  AnalysisProgress,
} from '../types';

// API 기본 설정
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
const API_TIMEOUT = 30000; // 30초

class AnalysisApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public details?: Record<string, unknown>,
    public requestId?: string
  ) {
    super(message);
    this.name = 'AnalysisApiError';
  }
}

/**
 * HTTP 클라이언트 유틸리티
 */
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...options.headers,
      },
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorData: ApiError = await response.json();
      throw new AnalysisApiError(
        String(errorData.code || 'HTTP_ERROR'),
        errorData.message || `HTTP ${response.status}: ${response.statusText}`,
        errorData.details,
        errorData.requestId
      );
    }

    const apiResponse: ApiResponse<T> = await response.json();

    if (apiResponse.error) {
      throw new AnalysisApiError(
        'API_ERROR',
        apiResponse.error,
        undefined,
        apiResponse.requestId
      );
    }

    return apiResponse.data as T;
  } catch (error) {
    clearTimeout(timeoutId);

    if (error instanceof AnalysisApiError) {
      throw error;
    }

    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new AnalysisApiError(
        'TIMEOUT_ERROR',
        '요청 시간이 초과되었습니다. 다시 시도해주세요.',
        { timeout: API_TIMEOUT }
      );
    }

    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new AnalysisApiError(
        'NETWORK_ERROR',
        '네트워크 연결을 확인해주세요.',
        { originalError: error.message }
      );
    }

    throw new AnalysisApiError(
      'UNKNOWN_ERROR',
      error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.',
      { originalError: String(error) }
    );
  }
}

/**
 * 텍스트 분석 요청
 */
export async function analyzeText(request: AnalysisRequest): Promise<AnalysisResult> {
  return apiRequest<AnalysisResult>('/api/v1/truthlens/analyze', {
    method: 'POST',
    body: JSON.stringify(request),
  });
}

/**
 * 분석 상태 조회
 */
export async function getAnalysisStatus(analysisId: string): Promise<AnalysisProgress> {
  return apiRequest<AnalysisProgress>(`/api/v1/analysis/status/${analysisId}`);
}

/**
 * 분석 결과 조회
 */
export async function getAnalysisResult(analysisId: string): Promise<AnalysisResult> {
  return apiRequest<AnalysisResult>(`/api/v1/analysis/result/${analysisId}`);
}

/**
 * 분석 기록 조회 (페이지네이션)
 */
export async function getAnalysisHistory(params: {
  page?: number;
  limit?: number;
  mode?: string;
}): Promise<{
  results: AnalysisResult[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}> {
  const searchParams = new URLSearchParams();

  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));
  if (params.mode) searchParams.set('mode', params.mode);

  return apiRequest(`/api/v1/analysis/history?${searchParams.toString()}`);
}

/**
 * 헬스체크
 */
export async function healthCheck(): Promise<{ status: string; timestamp: string }> {
  return apiRequest('/api/health');
}

/**
 * React Query용 쿼리 키 팩토리
 */
export const analysisKeys = {
  all: ['analysis'] as const,
  results: () => [...analysisKeys.all, 'results'] as const,
  result: (id: string) => [...analysisKeys.results(), id] as const,
  status: (id: string) => [...analysisKeys.all, 'status', id] as const,
  history: (params: Record<string, unknown>) =>
    [...analysisKeys.all, 'history', params] as const,
} as const;

/**
 * 재시도 유틸리티
 */
export async function withRetry<T>(
  operation: () => Promise<T>,
  maxRetries = 3,
  delay = 1000
): Promise<T> {
  let lastError: Error;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error as Error;

      if (error instanceof AnalysisApiError) {
        // 특정 오류는 재시도하지 않음
        if (['VALIDATION_ERROR', 'AUTH_ERROR', 'RATE_LIMIT'].includes(error.code)) {
          throw error;
        }
      }

      if (attempt === maxRetries) {
        break;
      }

      // 지수 백오프로 대기
      await new Promise(resolve => setTimeout(resolve, delay * attempt));
    }
  }

  throw lastError!;
}

/**
 * 분석 요청을 재시도와 함께 실행
 */
export async function analyzeTextWithRetry(request: AnalysisRequest): Promise<AnalysisResult> {
  return withRetry(() => analyzeText(request), 2, 2000);
}

export { AnalysisApiError };