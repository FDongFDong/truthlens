/**
 * TruthLens 분석 결과 타입 정의
 *
 * 의도: AI 텍스트 검출 및 분석 결과를 위한 타입 시스템
 * 전제: 백엔드 API와 동기화된 데이터 구조
 * 한계: 백엔드 변경 시 수동 업데이트 필요
 */

/**
 * AI 확률 점수 (0-100)
 */
export type AIProbabilityScore = number;

/**
 * 신뢰도 레벨
 */
export type ConfidenceLevel = 'low' | 'medium' | 'high';

/**
 * 위험도 레벨
 */
export type RiskLevel = 'safe' | 'caution' | 'high' | 'critical';

/**
 * 분석 상태
 */
export type AnalysisStatus = 'pending' | 'processing' | 'completed' | 'failed';

/**
 * 텍스트 세그먼트 분석 결과
 */
export interface TextSegmentAnalysis {
  id: string;
  text: string;
  startIndex: number;
  endIndex: number;
  aiProbability: AIProbabilityScore;
  confidence: ConfidenceLevel;
  riskLevel: RiskLevel;
  features: {
    syntaxScore: number;
    semanticScore: number;
    styleScore: number;
    contextScore: number;
  };
  suggestions?: string[];
}

/**
 * 한국어 특화 메트릭
 */
export interface KoreanLanguageMetrics {
  /** 조사 사용 패턴 분석 */
  particleUsage: {
    frequency: Record<string, number>;
    consistency: number; // 0-100
    naturalness: number; // 0-100
  };

  /** 높임법 일관성 */
  honorifics: {
    level: 'informal' | 'formal' | 'mixed';
    consistency: number; // 0-100
    violations: Array<{
      position: number;
      expected: string;
      actual: string;
    }>;
  };

  /** 문체 분포 */
  styleDistribution: {
    declarative: number; // 평서문
    interrogative: number; // 의문문
    imperative: number; // 명령문
    exclamatory: number; // 감탄문
  };

  /** 어휘 다양성 */
  vocabularyDiversity: {
    ttr: number; // Type-Token Ratio
    uniqueWords: number;
    totalWords: number;
    complexityScore: number;
  };
}

/**
 * 감정 분석 결과
 */
export interface SentimentAnalysis {
  overall: {
    polarity: number; // -1 to 1
    subjectivity: number; // 0 to 1
    intensity: number; // 0 to 1
  };
  emotions: {
    joy: number;
    sadness: number;
    anger: number;
    fear: number;
    surprise: number;
    disgust: number;
  };
  tone: 'positive' | 'negative' | 'neutral';
}

/**
 * 문서 구조 분석
 */
export interface DocumentStructure {
  sections: Array<{
    id: string;
    title: string;
    level: number;
    wordCount: number;
    aiProbability: AIProbabilityScore;
    subsections: string[];
  }>;
  hierarchy: {
    depth: number;
    balance: number; // 구조적 균형도
    coherence: number; // 논리적 일관성
  };
  flow: {
    transitions: number; // 전환 품질
    continuity: number; // 연속성
    progression: number; // 논리적 진행
  };
}

/**
 * 가독성 메트릭
 */
export interface ReadabilityMetrics {
  flesch: number;
  gunningFog: number;
  sentenceLength: {
    average: number;
    median: number;
    std: number;
  };
  wordLength: {
    average: number;
    median: number;
    std: number;
  };
  readingTime: number; // minutes
  grade: 'elementary' | 'middle' | 'high' | 'college' | 'graduate';
}

/**
 * 비교 분석 데이터
 */
export interface ComparisonData {
  current: AnalysisResult;
  previous?: AnalysisResult;
  baseline?: AnalysisResult;
  improvements: Array<{
    metric: string;
    change: number;
    direction: 'improved' | 'worsened' | 'unchanged';
    significance: 'low' | 'medium' | 'high';
  }>;
}

/**
 * 메인 분석 결과
 */
export interface AnalysisResult {
  id: string;
  timestamp: string;
  mode: 'lite' | 'pro';
  status: AnalysisStatus;

  /** 전체 AI 확률 */
  overallProbability: AIProbabilityScore;
  confidence: ConfidenceLevel;
  riskLevel: RiskLevel;

  /** 텍스트 세그먼트별 분석 */
  segments: TextSegmentAnalysis[];

  /** 한국어 특화 메트릭 */
  koreanMetrics: KoreanLanguageMetrics;

  /** Pro 모드 전용 */
  proFeatures?: {
    documentStructure: DocumentStructure;
    sentiment: SentimentAnalysis;
    readability: ReadabilityMetrics;
    comparison?: ComparisonData;
  };

  /** 개선 제안 */
  recommendations: Array<{
    id: string;
    category: 'structure' | 'style' | 'grammar' | 'clarity';
    priority: 'low' | 'medium' | 'high' | 'critical';
    title: string;
    description: string;
    impact: number; // 예상 개선도 0-100
    effort: 'low' | 'medium' | 'high';
  }>;

  /** 성능 메타데이터 */
  metadata: {
    processingTime: number; // ms
    modelVersion: string;
    confidence: number;
    features: string[];
  };
}

/**
 * 차트 데이터 포인트
 */
export interface ChartDataPoint {
  label: string;
  value: number;
  color?: string;
  metadata?: Record<string, unknown>;
}

/**
 * 시계열 데이터
 */
export interface TimeSeriesData {
  timestamp: string;
  value: number;
  metadata?: Record<string, unknown>;
}

/**
 * 히트맵 데이터
 */
export interface HeatmapData {
  x: string | number;
  y: string | number;
  value: number;
  intensity?: number;
}

/**
 * 차트 설정 옵션
 */
export interface ChartOptions {
  responsive: boolean;
  animation: boolean;
  theme: 'light' | 'dark';
  accessibility: {
    enabled: boolean;
    description: string;
  };
  export: {
    enabled: boolean;
    formats: Array<'png' | 'pdf' | 'svg'>;
  };
}

/**
 * 대시보드 위젯 설정
 */
export interface WidgetConfig {
  id: string;
  type: 'gauge' | 'segments' | 'metrics' | 'comparison' | 'trends';
  title: string;
  position: { x: number; y: number; width: number; height: number };
  options: ChartOptions;
  data: unknown;
}