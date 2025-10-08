/**
 * AIDetectionService 계약 인터페이스
 * T022: AI 생성 텍스트 검출 및 확률 계산 서비스 계약 정의
 */
import { z } from 'zod';
import type { IModelInfo } from '../../models/index.js';

/**
 * AI 검출 요청 스키마
 */
export const aiDetectionRequestSchema = z.object({
  text: z
    .string()
    .min(10, '분석할 텍스트는 최소 10자 이상이어야 합니다')
    .max(10000, '텍스트는 10,000자를 초과할 수 없습니다'),
  language: z.enum(['ko', 'en', 'auto']).default('ko'),
  model: z.enum(['standard', 'advanced', 'premium']).default('standard'),
  threshold: z.number().min(0).max(1).default(0.5),
});

export type AIDetectionRequest = z.infer<typeof aiDetectionRequestSchema>;

// 대문자 alias 추가 (테스트 호환성을 위해)
export const AIDetectionRequestSchema = aiDetectionRequestSchema;

/**
 * 고급 메트릭 기반 AI 검출 요청 스키마
 */
export const advancedDetectionRequestSchema = z.object({
  text: z
    .string()
    .min(10, '분석할 텍스트는 최소 10자 이상이어야 합니다')
    .max(10000, '텍스트는 10,000자를 초과할 수 없습니다'),
  language: z.enum(['ko', 'en', 'auto']).default('ko'),
  model: z.enum(['standard', 'advanced', 'premium']).default('advanced'),
  threshold: z.number().min(0).max(1).default(0.5),
  advancedMetrics: z.unknown(),
});

export type AdvancedDetectionRequest = z.infer<
  typeof advancedDetectionRequestSchema
>;

// 호환성을 위한 별칭들
export type DetectionRequest = AIDetectionRequest;
export type ModelInfo = IModelInfo;
export type AIScore = number;

/**
 * AI 검출 결과 스키마
 */
export const aiDetectionResultSchema = z.object({
  probability: z.number().min(0).max(1),
  confidence: z.number().min(0).max(1),
  classification: z.enum(['human', 'ai', 'uncertain']),
  modelInfo: z.object({
    name: z.string(),
    version: z.string(),
    accuracy: z.number().min(0).max(1),
  }),
  features: z.object({
    stylometricScore: z.number().min(0).max(1),
    linguisticScore: z.number().min(0).max(1),
    patternScore: z.number().min(0).max(1),
    consistencyScore: z.number().min(0).max(1),
    lexicalDiversityScore: z.number().min(0).max(1),
    syntacticComplexityScore: z.number().min(0).max(1),
  }),
  segments: z.array(
    z.object({
      text: z.string(),
      startIndex: z.number(),
      endIndex: z.number(),
      probability: z.number().min(0).max(1),
      confidence: z.number().min(0).max(1),
    })
  ),
  metadata: z.object({
    processingTime: z.number(),
    modelVersion: z.string(),
    analysisTimestamp: z.date(),
  }),
});

export type AIDetectionResult = z.infer<typeof aiDetectionResultSchema>;

// 대문자 alias 추가 (테스트 호환성을 위해)
export const AIDetectionResultSchema = aiDetectionResultSchema;

// 호환성을 위한 별칭
export type DetectionResult = AIDetectionResult;

/**
 * 모델 성능 벤치마크 결과
 */
export interface BenchmarkResult {
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  falsePositiveRate: number;
  falseNegativeRate: number;
}

/**
 * AI 검출 통계
 */
export interface DetectionStats {
  totalDetections: number;
  averageProcessingTime: number;
  accuracyRate: number;
  falsePositiveRate: number;
  falseNegativeRate: number;
  modelUsageStats: Record<string, number>;
}

/**
 * AIDetectionService 계약 인터페이스
 */
export interface AIDetectionService {
  /**
   * 텍스트의 AI 생성 확률 검출
   * @param request 검출 요청
   * @returns AI 생성 확률과 상세 분석 결과
   * @throws {ValidationError} 입력 검증 실패 시
   * @throws {DetectionError} 검출 처리 오류 시
   */
  detect(request: Readonly<AIDetectionRequest>): Promise<AIDetectionResult>;

  /**
   * 고급 언어학적 메트릭을 활용한 AI 생성 확률 검출
   * @param request 고급 검출 요청 (언어학적 메트릭 포함)
   * @returns AI 생성 확률과 상세 분석 결과
   * @throws {ValidationError} 입력 검증 실패 시
   * @throws {DetectionError} 검출 처리 오류 시
   */
  detectWithAdvancedMetrics(
    request: Readonly<AdvancedDetectionRequest>
  ): Promise<AIDetectionResult>;

  /**
   * 배치 검출 (여러 텍스트 동시 처리)
   * @param requests 검출 요청 배열
   * @returns 검출 결과 배열
   */
  detectBatch(
    requests: readonly Readonly<AIDetectionRequest>[]
  ): Promise<AIDetectionResult[]>;

  /**
   * 모델 준비 상태 확인
   * @param modelName 확인할 모델명
   * @returns 모델 준비 상태
   */
  isModelReady(modelName: Readonly<string>): Promise<boolean>;

  /**
   * 모델 벤치마크 수행
   * @param testSet 테스트 데이터셋
   * @returns 벤치마크 결과
   */
  benchmark(
    testSet: readonly Readonly<{ text: string; isAI: boolean }>[]
  ): Promise<IBenchmarkResult>;

  /**
   * 검출 통계 조회
   * @returns 검출 서비스 통계
   */
  getDetectionStats(): Promise<IDetectionStats>;

  /**
   * 모델 정보 조회
   * @param modelName 모델명
   * @returns 모델 상세 정보
   */
  getModelInfo(modelName: Readonly<string>): Promise<IModelInfo>;
}

/**
 * AI 검출 에러 타입들
 */
export class DetectionError extends Error {
  constructor(
    message: string,
    public category?: string
  ) {
    super(message);
    this.name = 'DetectionError';
  }
}

export class ModelNotReadyError extends Error {
  constructor(
    message: string,
    public modelName?: string
  ) {
    super(message);
    this.name = 'ModelNotReadyError';
  }
}

export class ValidationError extends Error {
  constructor(
    message: string,
    public field?: string
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

// ===== I-prefix 타입 별칭들 (하위 호환성) =====
export type IAIDetectionService = AIDetectionService;
export type IBenchmarkResult = BenchmarkResult;
export type IDetectionStats = DetectionStats;

// AIDetectionResult의 features 필드 타입 추출
export type IAIDetectionFeatures = AIDetectionResult['features'];
