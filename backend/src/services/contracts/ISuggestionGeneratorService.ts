/**
 * SuggestionGeneratorService 계약 인터페이스
 * T023: 개선 제안 생성 서비스 계약 정의 (Pro 모드 특화)
 */
import { z } from 'zod';
import type {
  IImprovementSuggestion,
  ITextMetrics,
} from '../../models/index.js';

/**
 * 제안 생성 요청 스키마
 */
export const SuggestionGenerationRequestSchema = z.object({
  text: z.string().min(1, '텍스트는 필수입니다'),
  textHash: z.string().min(1, '텍스트 해시는 필수입니다'),
  metrics: z.object({}).passthrough(), // ITextMetrics 객체
  mode: z.enum(['lite', 'pro']),
  aiDetectionProbability: z.number().min(0).max(1),
  focusAreas: z
    .array(
      z.enum([
        'grammar',
        'style',
        'readability',
        'structure',
        'clarity',
        'conciseness',
        'tone',
        'vocabulary',
        'coherence',
        'engagement',
      ])
    )
    .default([]),
  userPreferences: z
    .object({
      language: z.enum(['formal', 'informal', 'mixed']).default('mixed'),
      audience: z
        .enum(['general', 'academic', 'business', 'technical'])
        .default('general'),
      priority: z
        .enum(['grammar', 'style', 'readability'])
        .default('readability'),
    })
    .default({}),
});

export type SuggestionGenerationRequest = z.infer<
  typeof SuggestionGenerationRequestSchema
>;

/**
 * Pro 모드 고급 분석 옵션
 */
export const ProAnalysisOptionsSchema = z.object({
  deepSemanticAnalysis: z.boolean().default(true),
  crossReferenceChecking: z.boolean().default(true),
  styleConsistencyCheck: z.boolean().default(true),
  contextualSuggestions: z.boolean().default(true),
  competitorAnalysis: z.boolean().default(false),
  SEOOptimization: z.boolean().default(false),
  accessibilityCheck: z.boolean().default(true),
  readabilityOptimization: z.boolean().default(true),
});

export type ProAnalysisOptions = z.infer<typeof ProAnalysisOptionsSchema>;

/**
 * 제안 생성 결과 인터페이스
 */
export interface SuggestionGenerationResult {
  suggestions: IImprovementSuggestion[];
  totalSuggestions: number;
  prioritizedSuggestions: IImprovementSuggestion[];
  categoryStats: {
    grammar: number;
    style: number;
    readability: number;
    structure: number;
    other: number;
  };
  confidenceScore: number;
  processingTime: number;
  mode: 'lite' | 'pro';
}

/**
 * Pro 모드 전용 고급 제안 타입
 * exactOptionalPropertyTypes 호환성 개선
 */
export interface ProSuggestion {
  /** 제안 고유 ID */
  id: string;
  /** 제안 카테고리 */
  category: string;
  /** 제안 우선순위 (1-3) */
  priority: 1 | 2 | 3;
  /** 제안 신뢰도 (0-1) */
  confidence: number;
  /** 제안 영향도 */
  impact: 'low' | 'medium' | 'high';
  /** 제안 내용 */
  content: string;
  /** 제안 근거 */
  reasoning: string;
  /** 예시 (선택적) */
  example?: string;
  /** 제안의 영향도 점수 (0-1) */
  impactScore: number;
  /** 구현 난이도 (1-5) */
  implementationDifficulty: number;
  /** 관련된 다른 제안들의 ID */
  relatedSuggestions: string[];
  /** 제안 적용 시 예상 개선 효과 (Pro 모드 확장) */
  expectedImprovement: {
    readability: number;
    engagement: number;
    clarity: number;
  };
  /** A/B 테스트 추천 여부 */
  recommendABTest: boolean;
}

/**
 * Pro 모드 성능 계약
 */
export interface ProModePerformanceContract {
  /** Lite 모드 최대 처리 시간 (밀리초) */
  readonly LITE_MODE_MAX_TIME: 1500;
  /** Pro 모드 최대 처리 시간 (밀리초) */
  readonly PRO_MODE_MAX_TIME: 4000;
  /** Pro 모드 최소 제안 개수 */
  readonly PRO_MODE_MIN_SUGGESTIONS: 10;
  /** Pro 모드 최대 제안 개수 */
  readonly PRO_MODE_MAX_SUGGESTIONS: 50;
  /** Pro 모드 응답 시간 최대값 */
  readonly PRO_RESPONSE_TIME_MAX: 2000;
  /** Pro 모드 최소 제안 수 */
  readonly PRO_SUGGESTIONS_MINIMUM: 5;
  /** Pro 모드 정확도 목표 */
  readonly PRO_ACCURACY_TARGET: 0.95;
  /** Pro 모드 처리 타임아웃 */
  readonly PRO_PROCESSING_TIMEOUT: 10000;
}

/**
 * 제안 품질 계약
 */
export interface SuggestionQualityContract {
  /** 제안 정확도 최소 임계값 */
  readonly MIN_SUGGESTION_ACCURACY: 0.85;
  /** 제안 유용성 최소 임계값 */
  readonly MIN_SUGGESTION_USEFULNESS: 0.75;
  /** Pro 모드 고유 제안 비율 (Lite 대비 추가) */
  readonly PRO_UNIQUE_SUGGESTION_RATIO: 0.6;
  /** 최소 신뢰도 */
  readonly MINIMUM_CONFIDENCE: 0.7;
  /** 관련성 임계값 */
  readonly RELEVANCE_THRESHOLD: 0.8;
  /** 다양성 요구사항 */
  readonly DIVERSITY_REQUIREMENT: 0.6;
  /** 유용성 점수 최소값 */
  readonly USEFULNESS_SCORE_MIN: 0.75;
}

/**
 * 제안 필터링 옵션
 */
export interface SuggestionFilters {
  categories?: string[];
  minConfidence?: number;
  maxSuggestions?: number;
  excludeIds?: string[];
}

/**
 * 제안 우선순위 설정
 */
export interface SuggestionPrioritization {
  weights: {
    confidence: number;
    impact: number;
    relevance: number;
  };
  boostCategories?: string[];
  penalizeCategories?: string[];
}

/**
 * SuggestionGeneratorService 계약 인터페이스
 */
export interface SuggestionGeneratorService
  extends ProModePerformanceContract,
    SuggestionQualityContract {
  /**
   * 개선 제안 생성
   * @param request 제안 생성 요청
   * @returns 생성된 제안 목록
   * @throws {ValidationError} 입력 검증 실패 시
   * @throws {GenerationError} 제안 생성 오류 시
   */
  generateSuggestions(
    request: SuggestionGenerationRequest
  ): Promise<SuggestionGenerationResult>;

  /**
   * Pro 모드 고급 제안 생성
   * @param request 제안 생성 요청
   * @param options Pro 모드 옵션
   * @returns Pro 모드 제안 결과
   */
  generateProSuggestions(
    request: SuggestionGenerationRequest,
    options: ProAnalysisOptions
  ): Promise<
    SuggestionGenerationResult & {
      proSuggestions: ProSuggestion[];
      advancedAnalysis: {
        semanticConsistency: number;
        styleConsistency: number;
        contextualRelevance: number;
        competitiveAdvantage?: string[];
        seoRecommendations?: string[];
        accessibilityIssues?: string[];
      };
    }
  >;

  /**
   * 제안 우선순위 재계산
   * @param suggestions 제안 목록
   * @param userFeedback 사용자 피드백
   * @returns 우선순위가 재계산된 제안 목록
   */
  reprioritizeSuggestions(
    suggestions: IImprovementSuggestion[],
    userFeedback: {
      acceptedSuggestions: string[];
      rejectedSuggestions: string[];
      userPreferences: Record<string, unknown>;
    }
  ): Promise<IImprovementSuggestion[]>;

  /**
   * 제안 효과 예측
   * @param text 원본 텍스트
   * @param suggestions 적용할 제안 목록
   * @returns 예상 개선 효과
   */
  predictImpact(
    text: string,
    suggestions: IImprovementSuggestion[]
  ): Promise<{
    readabilityImprovement: number;
    engagementImprovement: number;
    clarityImprovement: number;
    overallScore: number;
    confidenceLevel: number;
  }>;

  /**
   * 제안 배치 생성 (여러 텍스트 동시 처리)
   * @param requests 제안 생성 요청 배열
   * @returns 제안 결과 배열
   */
  generateBatchSuggestions(
    requests: SuggestionGenerationRequest[]
  ): Promise<SuggestionGenerationResult[]>;

  /**
   * 사용자 맞춤형 제안 템플릿 생성
   * @param userId 사용자 ID
   * @param analysisHistory 사용자 분석 기록
   * @returns 맞춤형 제안 템플릿
   */
  createPersonalizedTemplate(
    userId: string,
    analysisHistory: Array<{
      textMetrics: ITextMetrics;
      acceptedSuggestions: IImprovementSuggestion[];
      rejectedSuggestions: IImprovementSuggestion[];
    }>
  ): Promise<{
    preferredCategories: string[];
    avoidedCategories: string[];
    customThresholds: Record<string, number>;
    suggestedFocusAreas: string[];
  }>;

  /**
   * 제안 품질 평가
   * @param suggestions 평가할 제안 목록
   * @param groundTruth 정답 데이터 (선택적)
   * @returns 품질 평가 결과
   */
  evaluateQuality(
    suggestions: IImprovementSuggestion[],
    groundTruth?: IImprovementSuggestion[]
  ): Promise<{
    accuracy: number;
    usefulness: number;
    relevance: number;
    diversity: number;
    novelty: number;
  }>;

  /**
   * 서비스 통계 조회
   * @returns 제안 생성 통계
   */
  getGenerationStats(): Promise<{
    totalSuggestionsGenerated: number;
    averageProcessingTime: number;
    suggestionAcceptanceRate: number;
    popularSuggestionTypes: Record<string, number>;
    proModeUsageRatio: number;
  }>;
}

/**
 * 제안 생성 에러 타입들
 */
export class GenerationError extends Error {
  constructor(
    message: string,
    public category?: string
  ) {
    super(message);
    this.name = 'GenerationError';
  }
}

export class ProModeError extends Error {
  constructor(
    message: string,
    public feature?: string
  ) {
    super(message);
    this.name = 'ProModeError';
  }
}

export class PrioritizationError extends Error {
  constructor(
    message: string,
    public suggestionId?: string
  ) {
    super(message);
    this.name = 'PrioritizationError';
  }
}

// I-prefix 타입 별칭 (하위 호환성)
export type ISuggestionGeneratorService = SuggestionGeneratorService;
export type ISuggestionGenerationRequest = SuggestionGenerationRequest;
export type ISuggestionGenerationResult = SuggestionGenerationResult;
export type ISuggestionFilters = SuggestionFilters;
export type ISuggestionPrioritization = SuggestionPrioritization;
export type IProModePerformanceContract = ProModePerformanceContract;
export type ISuggestionQualityContract = SuggestionQualityContract;
export type IProSuggestion = ProSuggestion;

// 타입 re-export (중복 정의 제거)
export type { ITextMetrics, IImprovementSuggestion };
