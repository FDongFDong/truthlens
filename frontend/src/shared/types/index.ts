/**
 * TruthLens 공통 타입 정의
 * 
 * 의도: 전역적으로 사용되는 타입 정의를 중앙화 관리
 * 전제: zod 스키마와 동기화된 TypeScript 타입들
 * 한계: 백엔드 API 변경 시 수동 동기화 필요
 * 대안: 코드 생성 도구로 자동 동기화 가능
 */

// 백엔드 API 계약과 동기화된 타입 정의들

/**
 * 기본 API 응답 타입 (백엔드 계약과 일치)
 */
export interface ApiResponse<T = unknown> {
  data?: T;
  error?: string;
  message?: string;
  timestamp: string;
  requestId?: string;
}

/**
 * API 에러 타입 (백엔드 계약과 일치)
 */
export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
  timestamp: string;
  requestId?: string;
}

/**
 * 분석 모드
 */
export type AnalysisMode = 'lite' | 'pro';

/**
 * 텍스트 분석 요청 타입
 */
export interface AnalysisRequest {
  text: string;
  mode: AnalysisMode;
  options?: {
    includeMetrics?: boolean;
    includeSuggestions?: boolean;
    maxSuggestions?: number;
  };
}

/**
 * 모델 정보
 */
export interface ModelInfo {
  name: string;
  version: string;
  type: 'hybrid' | 'neural' | 'rule-based';
}

/**
 * 텍스트 메트릭 (백엔드 API 스펙 맞춤)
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
  koreanSpecific?: {
    particlePattern: number;
    endingComplexity: number;
    hanjaRatio: number;
    loanwordRatio: number;
  };
  vocabularyDiversity?: number;
  avgSentenceLength?: number;
  syntaxComplexity?: number;
}

/**
 * 개선 제안 (백엔드 API 스펙 맞춤)
 */
export interface ImprovementSuggestion {
  id: string;
  type: 'grammar' | 'style' | 'vocabulary' | 'structure' | 'naturalness' | 'clarity';
  content: string;
  before: string;
  after: string;
  priority: 1 | 2 | 3;
  confidence: number;
}

/**
 * 분석 결과 타입 (백엔드 API 스펙 맞춤)
 */
export interface AnalysisResult {
  id: string;
  textHash: string;
  aiProbability: number; // 0-100% 범위
  confidence: number; // 0-1 범위
  mode: AnalysisMode;
  analyzedAt: string;
  processingTimeMs: number;
  modelInfo: ModelInfo;
  textMetrics?: TextMetrics;
  suggestions?: ImprovementSuggestion[];
}

/**
 * 분석 응답 타입 (API 응답) - 백엔드 스펙 맞춤
 */
export interface AnalysisResponse extends AnalysisResult {
  cached?: boolean;
  requestId?: string;
  message?: string;
}

// Legacy types for backwards compatibility (deprecated)
export interface AIProbabilityResult {
  probability: number;
  confidence: number;
  segments: TextSegment[];
}

export interface TextSegment {
  text: string;
  startIndex: number;
  endIndex: number;
  aiProbability: number;
  confidence: number;
  reasons?: string[];
}

export interface KoreanMetrics {
  particleUsage: {
    consistency: number;
    naturalness: number;
  };
  styleConsistency: number;
  formalityLevel: 'formal' | 'informal' | 'mixed';
}

export interface ProModeResult {
  styleAnalysis: {
    writingStyle: string;
    consistency: number;
    complexity: number;
  };
  readabilityScore: number;
  sentimentAnalysis: {
    overall: 'positive' | 'neutral' | 'negative';
    confidence: number;
    emotions: Record<string, number>;
  };
  improvements: ImprovementSuggestion[];
}


/**
 * 분석 상태
 */
export type AnalysisStatus =
  | 'idle'
  | 'validating'
  | 'processing'
  | 'analyzing'
  | 'generating-report'
  | 'completed'
  | 'error';

/**
 * 분석 프로그레스
 */
export interface AnalysisProgress {
  status: AnalysisStatus;
  progress: number; // 0-100
  currentStep: string;
  estimatedTimeRemaining?: number;
}

/**
 * 커스텀 리액트 컴포넌트 props
 */
export interface BaseComponentProps {
  className?: string;
  children?: React.ReactNode;
}

/**
 * 로딩 상태
 */
export interface LoadingState {
  isLoading: boolean;
  error: string | null;
}

/**
 * 페이지네이션 타입
 */
export interface PaginationParams {
  page: number;
  limit: number;
  total?: number;
}

/**
 * 정렬 옵션
 */
export interface SortOptions {
  field: string;
  direction: 'asc' | 'desc';
}

/**
 * 필터 옵션
 */
export interface FilterOptions {
  search?: string;
  dateRange?: {
    start: Date;
    end: Date;
  };
  [key: string]: unknown;
}