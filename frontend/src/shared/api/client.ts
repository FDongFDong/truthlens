/**
 * TruthLens API 클라이언트 (업그레이드됨)
 * 백엔드와의 모든 HTTP 통신을 담당
 * 실제 백엔드 엔드포인트와 완전 호환
 * 성능 최적화, 에러 처리, 재시도 로직 포함
 */

import { z } from 'zod';

// 환경변수로부터 API URL 설정 (Vite 프록시 사용을 위해 빈 값일 때 상대 경로 사용)
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';
const API_PREFIX = '/api/v1';
const API_TIMEOUT = parseInt(import.meta.env.VITE_API_TIMEOUT || '30000');
const RETRY_ATTEMPTS = parseInt(import.meta.env.VITE_RETRY_ATTEMPTS || '2');

/**
 * API 응답 기본 타입
 */
export interface APIResponse<T = unknown> {
  data?: T;
  error?: string;
  message?: string;
  timestamp: string;
  requestId?: string;
}

/**
 * 분석 요청 옵션 타입 (백엔드 계약과 일치)
 */
export const AnalysisOptionsSchema = z.object({
  includeMetrics: z.boolean().default(true).optional(),
  includeSuggestions: z.boolean().default(true).optional(),
  maxSuggestions: z.number().int().min(1).max(20).default(10).optional(),
}).strict();

/**
 * 분석 요청 타입 (백엔드 계약과 일치)
 */
export const AnalysisRequestSchema = z.object({
  text: z.string().min(1, '텍스트는 필수입니다').max(8000, '텍스트는 8,000자를 초과할 수 없습니다'),
  mode: z.enum(['lite', 'pro'], { message: '모드는 lite 또는 pro여야 합니다' }),
  options: AnalysisOptionsSchema.optional(),
}).strict();

export type AnalysisRequest = z.infer<typeof AnalysisRequestSchema>;

/**
 * Suggestion interface with all required properties
 */
export interface Suggestion {
  id: string;
  type: 'grammar' | 'style' | 'readability' | 'structure' | 'vocabulary';
  priority: number;
  content: string;
  before: string;
  after: string;
  confidence: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  originalText: string;
  position: {
    start: number;
    end: number;
  };
  reasoning: string;
}

/**
 * 분석 응답 타입 (백엔드 계약과 일치)
 */
export interface AnalysisResponse {
  id: string;
  textHash: string;
  aiProbability: number;
  confidence: number;
  mode: 'lite' | 'pro';
  analyzedAt: string;
  processingTimeMs: number;
  modelInfo: {
    name: string;
    version: string;
    type: string;
  };
  textMetrics: {
    characterCount: number;
    wordCount: number;
    sentenceCount: number;
    avgSentenceLength: number;
    vocabularyDiversity: number;
    syntaxComplexity: number;
    koreanSpecific: {
      particlePattern: number;
      endingComplexity: number;
      hanjaRatio: number;
      loanwordRatio: number;
    };
  };
  aiDetection: {
    probability: number;
    confidence: number;
    classification: 'human' | 'ai' | 'uncertain';
    modelInfo: {
      name: string;
      version: string;
      accuracy: number;
    };
    features: {
      stylometricScore: number;
      linguisticScore: number;
      patternScore: number;
      consistencyScore: number;
    };
    segments?: Array<{
      text: string;
      startIndex: number;
      endIndex: number;
      probability: number;
      confidence: number;
    }>;
    metadata: {
      processingTime: number;
      modelVersion: string;
      analysisTimestamp: Date;
    };
  };
  suggestions?: Suggestion[];
  cached?: boolean;
  // Add metrics property that's expected by the code
  metrics: {
    wordCount: number;
    characterCount: number;
    sentenceCount: number;
    paragraphCount: number;
    readabilityScore: number;
    complexityScore?: number;
    sentimentScore?: number;
    grammarScore: number;
    structuralScore: number;
  };
}

/**
 * HTTP 에러 클래스
 */
export class HTTPError extends Error {
  constructor(
    message: string,
    public status: number,
    public response?: unknown
  ) {
    super(message);
    this.name = 'HTTPError';
  }
}

/**
 * 재시도 설정 인터페이스
 */
interface RetryConfig {
  attempts: number;
  delay: number;
  backoff: 'linear' | 'exponential';
  retryableStatuses: number[];
}

/**
 * API 클라이언트 클래스 (고급 기능 추가)
 */
export class APIClient {
  private baseURL: string;
  private timeout: number;
  private retryConfig: RetryConfig;

  constructor(
    baseURL: string = `${API_BASE_URL}${API_PREFIX}`,
    timeout: number = API_TIMEOUT,
    retryConfig: Partial<RetryConfig> = {}
  ) {
    this.baseURL = baseURL;
    this.timeout = timeout;
    this.retryConfig = {
      attempts: RETRY_ATTEMPTS,
      delay: 1000,
      backoff: 'exponential',
      retryableStatuses: [408, 429, 500, 502, 503, 504],
      ...retryConfig
    };
  }

  /**
   * 재시도 로직이 포함된 fetch 래퍼 (업그레이드됨)
   */
  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    retryAttempt = 0
  ): Promise<APIResponse<T>> {
    const url = `${this.baseURL}${endpoint}`;
    const controller = new AbortController();

    // 타임아웃 설정
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-Request-ID': this.generateRequestId(),
          ...options.headers,
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        // 안전한 JSON 파싱
        let errorData;
        try {
          errorData = await response?.json();
        } catch {
          errorData = { error: '알 수 없는 오류' };
        }

        // 재시도 가능한 상태 코드 확인
        if (
          retryAttempt < this.retryConfig.attempts &&
          this.retryConfig.retryableStatuses.includes(response.status)
        ) {
          await this.delay(retryAttempt);
          return this.request<T>(endpoint, options, retryAttempt + 1);
        }

        throw new HTTPError(
          errorData?.message ?? errorData?.error ?? `HTTP ${response.status}`,
          response.status,
          errorData
        );
      }

      return await response.json();
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof HTTPError) {
        throw error;
      }

      if (error instanceof DOMException && error?.name === 'AbortError') {
        // 타임아웃도 재시도 대상
        if (retryAttempt < this.retryConfig.attempts) {
          await this.delay(retryAttempt);
          return this.request<T>(endpoint, options, retryAttempt + 1);
        }
        throw new HTTPError('요청 시간이 초과되었습니다', 408);
      }

      // 네트워크 오류도 재시도 대상
      if (retryAttempt < this.retryConfig.attempts) {
        await this.delay(retryAttempt);
        return this.request<T>(endpoint, options, retryAttempt + 1);
      }

      throw new HTTPError(
        (error instanceof Error ? error?.message : null) ?? '네트워크 오류가 발생했습니다',
        0
      );
    }
  }

  /**
   * 재시도 지연 로직
   */
  private async delay(attempt: number): Promise<void> {
    const delay = this.retryConfig.backoff === 'exponential'
      ? this.retryConfig.delay * Math.pow(2, attempt)
      : this.retryConfig.delay * (attempt + 1);

    return new Promise(resolve => setTimeout(resolve, delay));
  }

  /**
   * 요청 ID 생성
   */
  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
  }

  /**
   * GET 요청
   */
  async get<T>(endpoint: string): Promise<APIResponse<T>> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  /**
   * POST 요청
   */
  async post<T>(endpoint: string, data?: unknown): Promise<APIResponse<T>> {
    const options: RequestInit = { method: 'POST' };
    if (data !== undefined) {
      options.body = JSON.stringify(data);
    }
    return this.request<T>(endpoint, options);
  }

  /**
   * PUT 요청
   */
  async put<T>(endpoint: string, data?: unknown): Promise<APIResponse<T>> {
    const options: RequestInit = { method: 'PUT' };
    if (data !== undefined) {
      options.body = JSON.stringify(data);
    }
    return this.request<T>(endpoint, options);
  }

  /**
   * DELETE 요청
   */
  async delete<T>(endpoint: string): Promise<APIResponse<T>> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }

  // ==============================================
  // 실제 백엔드 API 엔드포인트와 매칭되는 메소드들
  // ==============================================

  /**
   * AI 텍스트 검출 분석 (실제 엔드포인트: POST /api/v1/truthlens/analyze)
   */
  async detectAIText(request: AnalysisRequest): Promise<AnalysisResponse> {
    // 요청 데이터 검증
    const validatedRequest = AnalysisRequestSchema.parse(request);

    // Vite 프록시를 통한 상대 경로 사용
    const url = '/api/v1/truthlens/analyze';
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-Request-ID': this.generateRequestId(),
        },
        body: JSON.stringify(validatedRequest),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response?.ok) {
        // 안전한 JSON 파싱
        let errorData;
        try {
          errorData = await response?.json();
        } catch {
          errorData = { error: '알 수 없는 오류' };
        }

        throw new HTTPError(
          errorData?.message ?? errorData?.error ?? `HTTP ${response.status}`,
          response.status,
          errorData
        );
      }

      const result = await response.json();

      // truthlens 라우트는 AnalyzeResponse를 직접 반환 (APIResponse 래퍼 없음)
      if (!result) {
        throw new HTTPError('AI 검출 분석 결과를 받지 못했습니다', 500);
      }

      // response가 APIResponse<AnalysisResponse> 형태이므로 data 추출 또는 직접 반환
      if ('data' in result && result.data) {
        return result.data;
      }
      // truthlens 라우트가 AnalysisResponse를 직접 반환하는 경우
      return result as unknown as AnalysisResponse;
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof HTTPError) {
        throw error;
      }

      if (error instanceof DOMException && error?.name === 'AbortError') {
        throw new HTTPError('AI 검출 분석 요청 시간이 초과되었습니다', 408);
      }

      throw new HTTPError(
        (error instanceof Error ? error?.message : null) ?? 'AI 검출 분석 네트워크 오류',
        0
      );
    }
  }

  /**
   * 텍스트 메트릭 분석 (실제 엔드포인트: POST /api/v1/analysis/metrics)
   */
  async analyzeTextMetrics(request: AnalysisRequest): Promise<AnalysisResponse> {
    // 요청 데이터 검증
    const validatedRequest = AnalysisRequestSchema.parse(request);

    const response = await this.post<AnalysisResponse>('/analysis/metrics', validatedRequest);

    if (!response?.data) {
      throw new HTTPError('텍스트 메트릭 분석 결과를 받지 못했습니다', 500);
    }

    return response.data;
  }

  /**
   * 캐시된 분석 결과 조회 (실제 엔드포인트: GET /api/v1/results/{hash}?mode={mode})
   *
   * BUG FIX: 백엔드가 { data: { result: {...} } } 형태로 반환하므로
   * result.data.result를 반환해야 함
   */
  async getCachedResult(textHash: string, mode: 'lite' | 'pro' = 'lite'): Promise<AnalysisResponse> {
    // Vite 프록시를 통한 상대 경로 사용 (mode 쿼리 파라미터 포함)
    const url = `/api/v1/results/${textHash}?mode=${mode}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'X-Request-ID': this.generateRequestId(),
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response?.ok) {
        // 안전한 JSON 파싱
        let errorData;
        try {
          errorData = await response?.json();
        } catch {
          errorData = { error: '알 수 없는 오류' };
        }

        throw new HTTPError(
          errorData?.message ?? errorData?.error ?? `HTTP ${response.status}`,
          response.status,
          errorData
        );
      }

      const result = await response.json();

      if (!result?.data) {
        throw new HTTPError('캐시된 결과를 찾을 수 없습니다', 404);
      }

      // 🔧 FIX: 백엔드가 { data: { result: {...} } } 형태로 반환하므로
      // result.data.result를 반환해야 실제 분석 데이터를 가져올 수 있음
      if ('result' in result.data && result.data.result) {
        return result.data.result as AnalysisResponse;
      }

      // 구조가 변경되어 data가 직접 AnalysisResponse인 경우
      return result.data;
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof HTTPError) {
        throw error;
      }

      if (error instanceof DOMException && error?.name === 'AbortError') {
        throw new HTTPError('캐시된 결과 조회 요청 시간이 초과되었습니다', 408);
      }

      throw new HTTPError(
        (error instanceof Error ? error?.message : null) ?? '캐시된 결과 조회 네트워크 오류',
        0
      );
    }
  }

  /**
   * 서버 상태 확인 (실제 엔드포인트: GET /api/health)
   */
  async getServerHealth(): Promise<{
    status: 'healthy' | 'degraded' | 'unhealthy';
    timestamp: string;
    uptime: number;
    version: string;
    environment: string;
    services: Record<string, 'healthy' | 'degraded' | 'unhealthy'>;
    metrics: {
      memory_usage: {
        used: number;
        total: number;
        percentage: number;
      };
      cpu_usage?: number;
      request_count?: number;
    };
  }> {
    // Vite 프록시를 통한 상대 경로 사용
    const url = '/api/health';
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'X-Request-ID': this.generateRequestId(),
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response?.ok) {
        throw new HTTPError(`헬스체크 실패: HTTP ${response?.status ?? 'unknown'}`, response?.status ?? 0);
      }

      return await response.json();
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof HTTPError) {
        throw error;
      }

      if (error instanceof DOMException && error?.name === 'AbortError') {
        throw new HTTPError('헬스체크 요청 시간이 초과되었습니다', 408);
      }

      throw new HTTPError(
        (error instanceof Error ? error?.message : null) ?? '헬스체크 네트워크 오류',
        0
      );
    }
  }

  /**
   * 상세 시스템 메트릭 조회 (실제 엔드포인트: GET /api/health/metrics)
   */
  async getSystemMetrics(): Promise<{
    memory: {
      used: number;
      total: number;
      percentage: number;
    };
    cpu: {
      usage: number;
      load: number[];
    };
    requests: {
      total: number;
      success: number;
      error: number;
      averageResponseTime: number;
    };
    uptime: number;
    timestamp: string;
  }> {
    // Vite 프록시를 통한 상대 경로 사용
    const url = '/api/health/metrics';
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'X-Request-ID': this.generateRequestId(),
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response?.ok) {
        throw new HTTPError(`시스템 메트릭 조회 실패: HTTP ${response?.status ?? 'unknown'}`, response?.status ?? 0);
      }

      return await response.json();
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof HTTPError) {
        throw error;
      }

      if (error instanceof DOMException && error?.name === 'AbortError') {
        throw new HTTPError('시스템 메트릭 요청 시간이 초과되었습니다', 408);
      }

      throw new HTTPError(
        (error instanceof Error ? error?.message : null) ?? '시스템 메트릭 네트워크 오류',
        0
      );
    }
  }

  /**
   * 레거시 호환 메소드들 (기존 코드와의 호환성 유지)
   */
  async analyzeText(request: AnalysisRequest): Promise<AnalysisResponse> {
    // AI 검출 분석으로 라우팅
    return this.detectAIText(request);
  }

  async healthCheck(): Promise<{ status: string; timestamp: string; uptime: number }> {
    const health = await this.getServerHealth();
    return {
      status: health?.status ?? 'unknown',
      timestamp: health?.timestamp ?? new Date().toISOString(),
      uptime: health?.uptime ?? 0,
    };
  }

  async getPerformanceMetrics(): Promise<{
    memory: {
      used: number;
      total: number;
      percentage: number;
    };
    cpu: {
      usage: number;
      load: number[];
    };
    requests: {
      total: number;
      success: number;
      error: number;
      averageResponseTime: number;
    };
    uptime: number;
    timestamp: string;
  }> {
    return this.getSystemMetrics();
  }
}

// 기본 API 클라이언트 인스턴스
export const apiClient = new APIClient();

// React Query용 쿼리 키 팩토리
export const queryKeys = {
  health: ['health'] as const,
  performance: ['performance'] as const,
  analysis: (textHash: string, mode: string) => ['analysis', textHash, mode] as const,
} as const;

export default apiClient;
