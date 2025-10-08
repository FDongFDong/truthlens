/**
 * TextAnalysisService 계약 인터페이스
 * T020: 텍스트 분석 서비스의 핵심 계약 정의
 */
import { z } from 'zod';
import type {
  ITextMetrics,
  IAnalysisResult,
  IImprovementSuggestion,
} from '../../models/index.js';

/**
 * 분석 요청 입력 스키마
 */
export const AnalysisRequestSchema = z.object({
  text: z
    .string()
    .min(1, '텍스트는 필수입니다')
    .max(50000, '텍스트는 50,000자를 초과할 수 없습니다'),
  mode: z.enum(['lite', 'pro'], { message: '모드는 lite 또는 pro여야 합니다' }),
  sessionId: z.string().uuid('유효한 UUID 형식이어야 합니다').optional(),
  userId: z.string().uuid('유효한 UUID 형식이어야 합니다').optional(),
});

export type AnalysisRequest = z.infer<typeof AnalysisRequestSchema>;

/**
 * 분석 결과 출력 인터페이스 (TypeScript 인터페이스 사용)
 */
export interface AnalysisResponse {
  textHash: string;
  metrics: ITextMetrics;
  aiDetection: {
    probability: number;
    confidence: number;
    modelInfo: Record<string, unknown>;
  };
  suggestions: IImprovementSuggestion[];
  processingTime: number;
  mode: 'lite' | 'pro';
  cached: boolean;
}

/**
 * Zod 스키마는 런타임 검증용으로만 사용
 */
export const AnalysisResponseSchema = z.object({
  textHash: z.string().min(1, '텍스트 해시는 필수입니다'),
  metrics: z.object({}).passthrough(), // ITextMetrics 구조
  aiDetection: z.object({
    probability: z.number().min(0).max(1),
    confidence: z.number().min(0).max(1),
    modelInfo: z.object({}).passthrough(),
  }),
  suggestions: z.array(z.object({}).passthrough()), // IImprovementSuggestion 배열
  processingTime: z.number().min(0),
  mode: z.enum(['lite', 'pro']),
  cached: z.boolean(),
});

/**
 * 캐시 구성 인터페이스
 */
export interface CacheConfig {
  enabled: boolean;
  ttl: number; // Time to live in seconds
  maxSize: number; // Maximum cache entries
  keyPrefix: string;
}

/**
 * 성능 메트릭 인터페이스
 */
export interface PerformanceMetrics {
  totalRequests: number;
  averageProcessingTime: number;
  cacheHitRate: number;
  errorRate: number;
}

// I-prefix 타입 별칭 (하위 호환성)
export type IPerformanceMetrics = PerformanceMetrics;

/**
 * TextAnalysisService 메인 인터페이스
 */
export interface TextAnalysisService {
  /**
   * 텍스트 분석 실행
   * @param request 분석 요청 데이터
   * @returns 분석 결과
   * @throws {ValidationError} 입력 검증 실패 시
   * @throws {AnalysisError} 분석 처리 오류 시
   */
  analyze(request: Readonly<AnalysisRequest>): Promise<AnalysisResponse>;

  /**
   * 분석 결과를 AnalysisResult 모델로 변환
   * @param response 분석 응답
   * @returns AnalysisResult 모델
   */
  convertToAnalysisResult(
    response: Readonly<AnalysisResponse>
  ): Promise<IAnalysisResult>;

  /**
   * 배치 분석 (다중 텍스트 동시 처리)
   * @param requests 분석 요청 배열
   * @returns 분석 결과 배열
   */
  analyzeBatch(
    requests: Readonly<AnalysisRequest[]>
  ): Promise<AnalysisResponse[]>;

  /**
   * 캐시 상태 확인
   * @returns 캐시 설정 및 통계
   */
  getCacheStatus(): Promise<{
    enabled: boolean;
    hitRate: number;
    size: number;
    maxSize: number;
  }>;

  /**
   * 캐시 초기화
   * @returns 초기화 성공 여부
   */
  clearCache(): Promise<boolean>;

  /**
   * 서비스 성능 메트릭 조회
   * @returns 성능 지표
   */
  getPerformanceMetrics(): Promise<IPerformanceMetrics>;

  /**
   * 서비스 준비 상태 확인
   * @returns 서비스 준비 완료 여부
   */
  isReady(): Promise<boolean>;

  /**
   * 서비스 상태 확인 (헬스체크)
   * @returns 서비스 상태 정보
   */
  getStatus(): Promise<{
    status: 'healthy' | 'degraded' | 'unhealthy';
    dependencies: {
      aiDetection: boolean;
      textProcessor: boolean;
      suggestionGenerator: boolean;
      cache: boolean;
    };
    uptime: number;
    version: string;
  }>;
}

/**
 * 분석 에러 클래스들
 */
export class AnalysisError extends Error {
  constructor(
    message: string,
    public category?: string,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'AnalysisError';
  }
}

export class ValidationError extends Error {
  constructor(
    message: string,
    public field?: string,
    public value?: unknown
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class CacheError extends Error {
  constructor(
    message: string,
    public operation?: string
  ) {
    super(message);
    this.name = 'CacheError';
  }
}

export class ServiceUnavailableError extends Error {
  constructor(
    message: string,
    public service?: string
  ) {
    super(message);
    this.name = 'ServiceUnavailableError';
  }
}

// I-prefix 타입 별칭 추가 (하위 호환성)
export type ITextAnalysisService = TextAnalysisService;
export type IAnalysisRequest = AnalysisRequest;
export type IAnalysisResponse = AnalysisResponse;
export type ICacheConfig = CacheConfig;

// Re-export ITextMetrics for external use
export type { ITextMetrics } from '../../models/index.js';
