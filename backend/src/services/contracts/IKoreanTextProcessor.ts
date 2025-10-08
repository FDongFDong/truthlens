/**
 * KoreanTextProcessor 계약 인터페이스
 * T021: 한국어 텍스트 처리 및 메트릭 계산 서비스 계약 정의
 */
import { z } from 'zod';

/**
 * 한국어 텍스트 처리 요청 스키마
 */
export const KoreanTextProcessRequestSchema = z.object({
  text: z.string().min(1, '텍스트는 필수입니다'),
  options: z
    .object({
      includeReadability: z.boolean().default(true),
      includeSentiment: z.boolean().default(true),
      includeComplexity: z.boolean().default(true),
      includeStructural: z.boolean().default(true),
      includeGrammar: z.boolean().default(false),
      maxProcessingTime: z.number().optional(),
    })
    .default({}),
});

export type KoreanTextProcessRequest = z.infer<
  typeof KoreanTextProcessRequestSchema
>;

/**
 * 한국어 문법 분석 결과
 */
export const KoreanGrammarAnalysisSchema = z.object({
  particles: z.array(
    z.object({
      text: z.string(),
      type: z.string(),
      position: z.number(),
    })
  ),
  honorifics: z.array(
    z.object({
      text: z.string(),
      level: z.enum(['formal', 'informal', 'honorific']),
      position: z.number(),
    })
  ),
  verbForms: z.array(
    z.object({
      text: z.string(),
      tense: z.string(),
      mood: z.string(),
      position: z.number(),
    })
  ),
  errors: z.array(
    z.object({
      type: z.string(),
      message: z.string(),
      position: z.number(),
      suggestion: z.string().optional(),
    })
  ),
});

export type KoreanGrammarAnalysis = z.infer<typeof KoreanGrammarAnalysisSchema>;

/**
 * 한국어 가독성 메트릭
 */
export interface KoreanReadabilityMetrics {
  /** 평균 문장 길이 (어절 기준) */
  averageSentenceLength: number;
  /** 평균 어절 길이 (글자 기준) */
  averageWordLength: number;
  /** 복잡한 문장 비율 (20어절 초과) */
  complexSentenceRatio: number;
  /** 한자 사용 비율 */
  chineseCharacterRatio: number;
  /** 외래어 사용 비율 */
  foreignWordRatio: number;
  /** 가독성 점수 (0-100, 높을수록 읽기 쉬움) */
  readabilityScore: number;
}

/**
 * 한국어 가독성 분석 결과 (전체 결과)
 */
export interface KoreanReadabilityAnalysis {
  metrics: IKoreanReadabilityMetrics;
  sentenceAnalysis: Array<{
    text: string;
    complexity: number;
    wordCount: number;
    readabilityScore: number;
  }>;
  suggestions: string[];
}

/**
 * 한국어 감정 분석 결과
 */
export interface KoreanSentimentAnalysis {
  /** 전체 감정 점수 (-1: 부정, 0: 중립, 1: 긍정) */
  overallScore: number;
  /** 감정 분포 */
  distribution: {
    positive: number;
    neutral: number;
    negative: number;
  };
  /** 문장별 감정 분석 */
  sentences: Array<{
    text: string;
    score: number;
    confidence: number;
  }>;
}

/**
 * 품사 태깅 결과
 */
export interface PosTagResult {
  token: string;
  pos: string;
  start: number;
  end: number;
  confidence: number;
}

/**
 * 단어 빈도 분석 결과
 */
export interface WordFrequency {
  word: string;
  count: number;
  frequency: number;
  pos?: string;
}

/**
 * 메트릭 계산 성능 계약
 */
export interface MetricsPerformanceContract {
  /** 메트릭 계산 최대 처리 시간 (밀리초) */
  readonly METRICS_MAX_PROCESSING_TIME: 1000;
  /** 대용량 텍스트 처리 최대 시간 (10KB 이상, 밀리초) */
  readonly LARGE_TEXT_MAX_PROCESSING_TIME: 3000;
  /** 메트릭 정확도 최소 임계값 */
  readonly MIN_ACCURACY_THRESHOLD: 0.85;
}

/**
 * KoreanTextProcessor 계약 인터페이스
 */
export interface KoreanTextProcessor extends IMetricsPerformanceContract {
  /**
   * 한국어 텍스트 메트릭 계산
   * @param request 텍스트 처리 요청
   * @returns 계산된 텍스트 메트릭
   * @throws {ValidationError} 입력 검증 실패 시
   * @throws {ProcessingError} 텍스트 처리 오류 시
   */
  calculateMetrics(
    request: Readonly<KoreanTextProcessRequest>
  ): Promise<ITextMetrics>;

  /**
   * 한국어 문법 분석
   * @param text 분석할 텍스트
   * @returns 문법 분석 결과
   */
  analyzeGrammar(text: Readonly<string>): Promise<KoreanGrammarAnalysis>;

  /**
   * 한국어 가독성 분석
   * @param text 분석할 텍스트
   * @returns 가독성 메트릭
   */
  analyzeReadability(
    text: Readonly<string>
  ): Promise<IKoreanReadabilityMetrics>;

  /**
   * 한국어 감정 분석
   * @param text 분석할 텍스트
   * @returns 감정 분석 결과
   */
  analyzeSentiment(text: Readonly<string>): Promise<IKoreanSentimentAnalysis>;

  /**
   * 텍스트 구조 분석
   * @param text 분석할 텍스트
   * @returns 구조 정보 (문장수, 문단수, 어절수 등)
   */
  analyzeStructure(text: Readonly<string>): Promise<{
    sentenceCount: number;
    paragraphCount: number;
    wordCount: number;
    characterCount: number;
    averageSentenceLength: number;
  }>;

  /**
   * 한국어 특수 패턴 감지
   * @param text 분석할 텍스트
   * @returns 감지된 패턴들
   */
  detectPatterns(text: Readonly<string>): Promise<{
    emailPatterns: string[];
    urlPatterns: string[];
    phonePatterns: string[];
    datePatterns: string[];
    addressPatterns: string[];
  }>;

  /**
   * 처리기 상태 확인
   * @returns 처리기 가용 여부
   */
  isReady(): boolean;
}

/**
 * 처리 에러 타입
 */
export class ProcessingError extends Error {
  constructor(
    message: string,
    public processingStep?: string
  ) {
    super(message);
    this.name = 'ProcessingError';
  }
}

/**
 * 메트릭 계산 에러 타입
 */
export class MetricsCalculationError extends Error {
  constructor(
    message: string,
    public metric?: string
  ) {
    super(message);
    this.name = 'MetricsCalculationError';
  }
}

// I-prefix 타입 별칭 (하위 호환성)
export type IKoreanTextProcessor = KoreanTextProcessor;
export type IKoreanTextProcessRequest = KoreanTextProcessRequest;
export type IKoreanGrammarAnalysis = KoreanGrammarAnalysis;
export type IKoreanReadabilityMetrics = KoreanReadabilityMetrics;
export type IKoreanSentimentAnalysis = KoreanSentimentAnalysis;
export type IMetricsPerformanceContract = MetricsPerformanceContract;

// models에서 import할 타입들은 여기서 re-export
import type { ITextMetrics, IExtendedTextMetrics } from '../../models/index.js';
export type { ITextMetrics, IExtendedTextMetrics };
