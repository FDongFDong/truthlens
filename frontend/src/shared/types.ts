/**
 * TruthLens 공통 타입 정의
 * API 서비스와 UI 컴포넌트에서 공통으로 사용되는 타입들
 */

// ==============================================
// 기본 상태 타입들
// ==============================================

/**
 * 로딩 상태 인터페이스
 */
export interface LoadingState {
  isLoading: boolean;
  error: string | null;
}

/**
 * API 응답 기본 구조
 */
export interface APIResponse<T = unknown> {
  data?: T;
  error?: string;
  message?: string;
  timestamp: string;
  requestId?: string;
}

// ==============================================
// 한국어 분석 관련 타입들
// ==============================================

/**
 * 한국어 메트릭 기본 타입
 * 실제 백엔드 IKoreanMetrics 인터페이스와 매칭되도록 설계
 */
export interface KoreanMetrics {
  // 백엔드 IKoreanMetrics 인터페이스 필드들
  /** 조사 사용 패턴 점수 (0-1, 높을수록 자연스러움) */
  particlePattern?: number;

  /** 어미 변화 복잡도 (0-1, 높을수록 복잡함) */
  endingComplexity?: number;

  /** 한자어 비율 (0-1) */
  hanjaRatio?: number;

  /** 외래어 비율 (0-1) */
  loanwordRatio?: number;

  // 기존 UI 호환성을 위한 필드들
  honorifics?: {
    formal: number;
    informal: number;
    respectful: number;
    casual: number;
  };
  particles?: {
    count: number;
    accuracy: number;
    commonMistakes: string[];
  };
  spacing?: {
    errors: number;
    accuracy: number;
    suggestions: Array<{
      text: string;
      suggestion: string;
      position: { start: number; end: number };
    }>;
  };
  vocabulary?: {
    nativeKorean: number;
    chineseOrigin: number;
    foreignLoanwords: number;
    totalUnique: number;
  };
  readabilityKorean?: {
    grade: number;
    difficulty: 'very_easy' | 'easy' | 'normal' | 'hard' | 'very_hard';
    factors: {
      sentenceLength: number;
      vocabularyComplexity: number;
      grammarComplexity: number;
    };
  };
  // analysis-results.tsx에서 사용하는 추가 계산된 필드들
  particleUsage?: {
    consistency: number;
    naturalness: number;
  };
  styleConsistency?: number;
  formalityLevel?: 'formal' | 'informal' | 'mixed';
}

// ==============================================
// API 요청/응답 타입들 (client.ts와 호환)
// ==============================================

/**
 * 분석 요청 타입 (백엔드 계약과 일치)
 */
export interface AnalysisRequest {
  text: string;
  mode: 'lite' | 'pro';
  sessionId?: string;
  userId?: string;
}

/**
 * 개선 제안사항 인터페이스 (확장됨)
 */
export interface ImprovementSuggestion {
  id?: string; // UI에서 사용하는 고유 식별자
  type: 'grammar' | 'style' | 'readability' | 'structure' | 'vocabulary' | 'naturalness';
  severity: 'low' | 'medium' | 'high';
  title: string;
  description: string;
  originalText: string;
  suggestedText: string;
  position: {
    start: number;
    end: number;
    line?: number;
    column?: number;
  };
  confidence: number;
  category: string;
  reasoning: string;
  // Pro 모드에서 추가로 사용되는 필드들
  priority?: 'high' | 'medium' | 'low';
  examples?: string[];
}

/**
 * 분석 응답 타입 (백엔드 계약과 일치)
 */
export interface AnalysisResponse {
  id?: string; // UI에서 사용하는 식별자
  textHash: string;
  metrics: {
    characterCount: number;
    wordCount: number;
    sentenceCount: number;
    paragraphCount: number;
    readabilityScore: number;
    complexityScore?: number;
    sentimentScore?: number;
    grammarScore: number;
    structuralScore: number;
    // 백엔드 ITextMetrics의 추가 필드들
    avgSentenceLength?: number;
    vocabularyDiversity?: number;
    syntaxComplexity?: number;
    koreanSpecific?: KoreanMetrics;
  };
  aiDetection: {
    probability: number;
    confidence: number;
    modelInfo: {
      name: string;
      version: string;
      accuracy: number;
    };
  };
  suggestions: ImprovementSuggestion[];
  processingTime: number;
  mode: 'lite' | 'pro';
  cached: boolean;

  // UI에서 사용하는 추가 필드들
  aiProbability?: {
    probability: number;
    confidence: number;
    segments: TextSegment[];
  }; // aiDetection 데이터를 포함한 확장된 형태
  koreanMetrics?: KoreanMetrics; // 한국어 특화 메트릭
  createdAt?: string; // 생성 시간
  segments?: TextSegment[]; // 텍스트 세그먼트 분석 결과
  proModeResult?: ProModeResult; // Pro 모드 추가 분석 결과
}

// 호환성을 위한 별칭
export type AnalysisResult = AnalysisResponse;
export type ApiResponse<T = unknown> = APIResponse<T>;

/**
 * API 에러 타입
 */
export interface ApiError {
  type: TruthLensErrorType;
  code?: string | number; // HTTP 상태 코드 또는 에러 코드
  message: string;
  details?: Record<string, unknown>; // 타입을 더 구체적으로 지정
  timestamp: string;
  requestId?: string;
}

// ==============================================
// 분석 진행 상태 관련 타입들
// ==============================================

/**
 * 분석 상태 (pending 상태 추가)
 */
export type AnalysisStatus =
  | 'idle'
  | 'pending'
  | 'validating'
  | 'analyzing'
  | 'processing'
  | 'generating-report'
  | 'completed'
  | 'error';

/**
 * 분석 진행 상황
 */
export interface AnalysisProgress {
  status: AnalysisStatus;
  progress: number; // 0-100
  currentStep: string;
  startTime?: string;
  endTime?: string;
  error?: string;
  estimatedTimeRemaining?: number;
}

// ==============================================
// 텍스트 세그먼트 관련 타입들
// ==============================================

/**
 * 텍스트 세그먼트 (AI 검출/분석 결과)
 */
export interface TextSegment {
  text: string;
  startIndex: number;
  endIndex: number;
  aiProbability: number;
  confidence: number;
  reasons?: string[];
  suggestions?: string[];
  type?: 'human' | 'ai' | 'mixed';
}

/**
 * Pro 모드 분석 결과
 */
export interface ProModeResult {
  detailedAnalysis: {
    writingStyle: {
      complexity: number;
      formality: number;
      creativity: number;
      consistency: number;
    };
    linguisticPatterns: {
      vocabularyDiversity: number;
      sentenceVariety: number;
      grammarComplexity: number;
      stylisticFeatures: string[];
    };
    aiIndicators: {
      repetitivePatterns: number;
      unnaturalTransitions: number;
      genericPhrases: number;
      lackOfPersonality: number;
    };
  };
  koreanSpecific?: KoreanMetrics;
  improvementSuggestions: Array<{
    category: string;
    priority: 'high' | 'medium' | 'low';
    description: string;
    examples: string[];
  }>;

  // UI에서 사용하는 추가 필드들
  styleAnalysis?: {
    writingStyle: string; // overall style description
    overallStyle?: string; // 호환성을 위한 별칭
    tone?: string;
    formality?: number;
    consistency: number;
    complexity: number;
  };
  readabilityScore?: number;
  sentimentAnalysis?: {
    overall: 'positive' | 'negative' | 'neutral';
    polarity?: number;
    subjectivity?: number;
    emotion?: string;
    confidence: number;
    emotions: Record<string, number>;
  };
  improvements?: ImprovementSuggestion[]; // 확장된 개선 제안사항
}

// ==============================================
// 분석 결과 관련 타입들
// ==============================================

/**
 * 텍스트 분석 기본 메트릭
 */
export interface TextMetrics {
  characterCount: number;
  wordCount: number;
  sentenceCount: number;
  paragraphCount: number;
  readabilityScore: number;
  complexityScore?: number;
  sentimentScore?: number;
  grammarScore: number;
  structuralScore: number;
}

/**
 * AI 검출 결과
 */
export interface AIDetectionInfo {
  probability: number;
  confidence: number;
  modelInfo: {
    name: string;
    version: string;
    accuracy: number;
  };
}

/**
 * 분석 제안사항 (ImprovementSuggestion와 동일하게 확장)
 */
export interface AnalysisSuggestion extends ImprovementSuggestion {
  // ImprovementSuggestion의 모든 속성을 상속받음
}

// ==============================================
// 에러 관련 타입들
// ==============================================

/**
 * TruthLens 에러 타입
 */
export type TruthLensErrorType =
  | 'NETWORK_ERROR'
  | 'API_ERROR'
  | 'VALIDATION_ERROR'
  | 'TIMEOUT_ERROR'
  | 'AUTHENTICATION_ERROR'
  | 'RATE_LIMIT_ERROR'
  | 'UNKNOWN_ERROR';

/**
 * 에러 정보 인터페이스
 */
export interface ErrorInfo {
  type: TruthLensErrorType;
  message: string;
  details?: unknown;
  timestamp: string;
  requestId?: string;
}

// ==============================================
// 캐시 관련 타입들
// ==============================================

/**
 * 캐시 엔트리 메타데이터
 */
export interface CacheMetadata {
  createdAt: string;
  expiresAt: string;
  hitCount: number;
  lastAccessed: string;
  version?: string;
}

// ==============================================
// 유틸리티 타입들
// ==============================================

/**
 * 분석 모드
 */
export type AnalysisMode = 'lite' | 'pro';

/**
 * 서버 상태
 */
export type ServerHealthStatus = 'healthy' | 'degraded' | 'unhealthy';

/**
 * 품질 점수 등급
 */
export type QualityGrade = 'A' | 'B' | 'C' | 'D' | 'F';

/**
 * 난이도 레벨
 */
export type DifficultyLevel = 'very_easy' | 'easy' | 'normal' | 'hard' | 'very_hard';

// ==============================================
// React 관련 타입들
// ==============================================

/**
 * React Query 상태
 */
export interface QueryState<T = unknown> {
  data?: T;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
}

/**
 * 뮤테이션 상태
 */
export interface MutationState<TData = unknown, TVariables = unknown> {
  mutate: (variables: TVariables) => Promise<TData>;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  reset: () => void;
}

// ==============================================
// 타입 가드 함수들
// ==============================================

/**
 * AnalysisProgress 타입 가드
 */
export function isAnalysisProgress(obj: unknown): obj is AnalysisProgress {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    'status' in obj &&
    'progress' in obj &&
    'currentStep' in obj
  );
}

/**
 * AnalysisResult 타입 가드
 */
export function isAnalysisResult(obj: unknown): obj is AnalysisResult {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    'textHash' in obj &&
    'metrics' in obj &&
    'aiDetection' in obj
  );
}

/**
 * TextSegment 타입 가드
 */
export function isTextSegment(obj: unknown): obj is TextSegment {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    'text' in obj &&
    'aiProbability' in obj &&
    'confidence' in obj
  );
}

/**
 * ImprovementSuggestion 타입 가드
 */
export function isImprovementSuggestion(obj: unknown): obj is ImprovementSuggestion {
  return (
    typeof obj === 'object' &&
    obj !== null &&
    'type' in obj &&
    'severity' in obj &&
    'title' in obj &&
    'description' in obj
  );
}