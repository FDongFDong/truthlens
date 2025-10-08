/* eslint-disable @typescript-eslint/prefer-readonly-parameter-types */
import type { AnalysisModeType } from './TextAnalysisRequest.js';

export interface ModelDescriptor {
  name: string;
  version: string;
  type: 'hybrid' | 'neural' | 'rule-based';
}

export interface KoreanSpecificMetrics {
  particlePattern: number;
  endingComplexity: number;
  hanjaRatio: number;
  loanwordRatio: number;
}

export interface TextMetrics {
  characterCount: number;
  wordCount: number;
  sentenceCount: number;
  avgSentenceLength: number;
  vocabularyDiversity: number;
  syntaxComplexity: number;
  koreanSpecific?: KoreanSpecificMetrics;
  advancedLinguistics?: unknown; // Pro 모드용 고급 언어학적 분석 결과
  // 품질 지표 (프론트엔드 UI에서 사용)
  readabilityScore?: number; // 가독성 점수 (0-1)
  grammarScore?: number; // 문법 정확성 점수 (0-1)
  structuralScore?: number; // 구조성 점수 (0-1)
}

export interface ImprovementSuggestion {
  id: string;
  type: 'style' | 'vocabulary' | 'structure' | 'clarity';
  priority: 1 | 2 | 3;
  content: string;
  before: string;
  after: string;
  confidence: number;
}

export interface TextAnalysisResultProps {
  id: string;
  textHash: string;
  aiProbability: number;
  confidence: number;
  mode: AnalysisModeType;
  analyzedAt: string;
  processingTimeMs: number;
  modelInfo: ModelDescriptor;
  textMetrics?: TextMetrics | undefined;
  suggestions?: ImprovementSuggestion[] | undefined;
}

export class TextAnalysisResult {
  private constructor(
    private readonly _props: Readonly<TextAnalysisResultProps>
  ) {}

  public static create(
    props: Readonly<TextAnalysisResultProps>
  ): TextAnalysisResult {
    return new TextAnalysisResult({ ...props });
  }

  public toJSON(): TextAnalysisResultProps {
    return { ...this._props };
  }
}

// ===== I-prefix 타입 별칭들 (하위 호환성) =====
export type ITextMetrics = TextMetrics;
export type IImprovementSuggestion = ImprovementSuggestion;
export type ITextAnalysisResultProps = TextAnalysisResultProps;
export type IKoreanSpecificMetrics = KoreanSpecificMetrics;
export type IModelDescriptor = ModelDescriptor;
