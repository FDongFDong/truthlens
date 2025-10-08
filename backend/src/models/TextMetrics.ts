/**
 * TextMetrics 모델 - 텍스트 분석용 26개 다차원 지표
 *
 * 의도: AI 작성 확률 분석을 위한 포괄적인 텍스트 특성 수치화
 * 전제: 한국어 텍스트를 대상으로 하며, 형태소 분석기 연동 가능
 * 한계: 문맥적 의미 분석은 제외, 통계적/구조적 특성에 집중
 *
 * 성능 고려사항:
 * - POS 전이 매트릭스 최대 크기 제한 (100x100)
 * - 조사 빈도 벡터 최대 길이 제한 (20개)
 * - 메모리 효율적인 객체 구조 설계
 */

import { z } from 'zod';

// 기존 모델과의 호환성을 위한 재사용 타입들 (현재 사용되지 않음)

/**
 * 어휘 다양성 메트릭 (10개 지표) - 확장된 어휘 다양성 분석
 *
 * 텍스트의 어휘적 풍부함과 반복 패턴을 측정
 */
export interface LexicalDiversityMetrics {
  /** Type-Token Ratio: 고유 단어 수 / 전체 단어 수 (0-1) */
  ttr: number;

  /** Moving Average Type-Token Ratio: 윈도우 기반 TTR 평균 (0-1) */
  mattr: number;

  /** Yule's K: 어휘 다양성 측정값 (높을수록 다양함) */
  yulesK: number;

  /** Brunet's W: 어휘 풍부도 지수 (0-1, 높을수록 풍부함) */
  brunetsW: number;

  /** Hapax Ratio: 한 번만 나타나는 단어 비율 (0-1) */
  hapaxRatio: number;

  /** Dislegomena Ratio: 두 번만 나타나는 단어 비율 (0-1) */
  dislegomenaRatio: number;

  /** Honoré's R: 100 * log(N) / (1 - V1/V) */
  honoreR: number;

  /** Guiraud's R: V / sqrt(N) */
  guiraudR: number;

  /** Herdan C: log(V) / log(N) */
  herdan: number;

  /** Maas a²: (log(N) - log(V)) / log²(N) */
  maasA2: number;
}

export const lexicalDiversityMetricsSchema = z.object({
  ttr: z.number().min(0).max(1).finite(),
  mattr: z.number().min(0).max(1).finite(),
  yulesK: z.number().nonnegative().finite(),
  brunetsW: z.number().min(0).max(1).finite(),
  hapaxRatio: z.number().min(0).max(1).finite(),
  dislegomenaRatio: z.number().min(0).max(1).finite(),
  honoreR: z.number().nonnegative().finite(),
  guiraudR: z.number().nonnegative().finite(),
  herdan: z.number().nonnegative().finite(),
  maasA2: z.number().nonnegative().finite(),
});

/**
 * 문장 리듬 메트릭 (6개 지표) - 확장된 리듬 분석
 *
 * 문장 길이의 변화 패턴과 리듬감 측정
 */
export interface SentenceRhythmMetrics {
  /** 평균 문장 길이 (문자 수 기준) */
  avgLength: number;

  /** 문장 길이 표준편차 */
  stdDev: number;

  /** 변동계수 (CV): 표준편차 / 평균 */
  cv: number;

  /** Fano factor: 분산 / 평균 (포아송 분포 대비 변동성) */
  fanoFactor: number;

  /** Allan factor: 구간별 카운트의 분산 */
  allanFactor: number;

  /** Lag-1 자기상관: 인접 문장 길이의 상관관계 */
  lag1Autocorr: number;
}

export const sentenceRhythmMetricsSchema = z.object({
  avgLength: z.number().positive().finite(),
  stdDev: z.number().nonnegative().finite(),
  cv: z.number().nonnegative().finite(),
  fanoFactor: z.number().nonnegative().finite(),
  allanFactor: z.number().nonnegative().finite(),
  lag1Autocorr: z.number().finite(),
});

/**
 * 문자 분포 메트릭 (6개 지표) - 확장된 문자 분석
 *
 * 특정 문자들의 사용 빈도와 패턴 분석
 */
export interface CharacterDistributionMetrics {
  /** 마침표 빈도 (전체 문자 대비) */
  periodFreq: number;

  /** 쉼표 빈도 (전체 문자 대비) */
  commaFreq: number;

  /** 따옴표 빈도 (전체 문자 대비) */
  quoteFreq: number;

  /** 특수문자 전체 비율 */
  specialCharRatio: number;

  /** 말줄임표 빈도 (전체 문자 대비) */
  ellipsisFreq: number;

  /** 구두점 bigram 패턴 엔트로피 */
  punctBigramEntropy: number;
}

export const characterDistributionMetricsSchema = z.object({
  periodFreq: z.number().min(0).max(1).finite(),
  commaFreq: z.number().min(0).max(1).finite(),
  quoteFreq: z.number().min(0).max(1).finite(),
  specialCharRatio: z.number().min(0).max(1).finite(),
  ellipsisFreq: z.number().min(0).max(1).finite(),
  punctBigramEntropy: z.number().nonnegative().finite(),
});

/**
 * 기능어 메트릭 (3개 지표)
 *
 * 문법적 기능을 담당하는 단어들의 사용 패턴
 */
export interface FunctionalWordsMetrics {
  /** 접속사 빈도 (전체 단어 대비) */
  conjunctionFreq: number;

  /** 감탄사 빈도 (전체 단어 대비) */
  exclamationFreq: number;

  /** 조사 빈도 벡터 (주요 조사들의 빈도 분포) */
  particleVector: number[];
}

export const functionalWordsMetricsSchema = z.object({
  conjunctionFreq: z.number().min(0).max(1).finite(),
  exclamationFreq: z.number().min(0).max(1).finite(),
  particleVector: z.array(z.number().nonnegative().finite()).min(1).max(20),
});

/**
 * 텍스트 응집성 메트릭 (2개 지표)
 *
 * 문장간 연결성과 주제 일관성 측정
 */
export interface TextCohesionMetrics {
  /** TF-IDF 기반 문장 연결성 점수 (0-1) */
  tfidfSentenceCoherence: number;

  /** 주제 드리프트: 주제 변화 정도 (0-1, 높을수록 변화 많음) */
  topicDrift: number;
}

export const textCohesionMetricsSchema = z.object({
  tfidfSentenceCoherence: z.number().min(0).max(1).finite(),
  topicDrift: z.number().min(0).max(1).finite(),
});

/**
 * 언어 모델 메트릭 (2개 지표)
 *
 * 통계적 언어 모델 기반 텍스트 특성
 */
export interface LanguageModelMetrics {
  /** N-gram 모델의 perplexity (낮을수록 예측 가능) */
  ngramPerplexity: number;

  /** 문자 단위 엔트로피 (정보량) */
  charEntropy: number;
}

export const languageModelMetricsSchema = z.object({
  ngramPerplexity: z.number().positive().finite(),
  charEntropy: z.number().nonnegative().finite(),
});

/**
 * 오류 패턴 메트릭 (2개 지표)
 *
 * 텍스트 내 잠재적 오류 패턴 탐지
 */
export interface ErrorPatternsMetrics {
  /** 오타 휴리스틱 점수 (0-1, 높을수록 오타 가능성 높음) */
  typoHeuristicScore: number;

  /** 비문 휴리스틱 점수 (0-1, 높을수록 문법 오류 가능성 높음) */
  ungrammaticalScore: number;
}

export const errorPatternsMetricsSchema = z.object({
  typoHeuristicScore: z.number().min(0).max(1).finite(),
  ungrammaticalScore: z.number().min(0).max(1).finite(),
});

/**
 * 가독성 메트릭 (3개 지표)
 *
 * 한국어 텍스트의 읽기 용이성 측정
 */
export interface ReadabilityMetrics {
  /** 평균 어절 길이 (음절 수 기준) */
  avgEojelLength: number;

  /** 조사/어미 비율 (전체 형태소 대비) */
  particleEndingRatio: number;

  /** 종합 가독성 점수 (0-1, 높을수록 읽기 쉬움) */
  readabilityScore: number;
}

export const readabilityMetricsSchema = z.object({
  avgEojelLength: z.number().positive().finite(),
  particleEndingRatio: z.number().min(0).max(1).finite(),
  readabilityScore: z.number().min(0).max(1).finite(),
});

/**
 * 품사 전이 메트릭 (1개 매트릭스)
 *
 * 품사 간 전이 패턴을 나타내는 확률 매트릭스
 */
export interface PosTransitionMetrics {
  /** 품사 전이 확률 매트릭스 (N×N, 각 행의 합=1) */
  transitionMatrix: number[][];
}

export const posTransitionMetricsSchema = z.object({
  transitionMatrix: z
    .array(z.array(z.number().nonnegative().finite()).min(1).max(100))
    .min(1)
    .max(100),
});

/**
 * 스타일 시그니처 메트릭 (1개 좌표셋)
 *
 * 다차원 분석으로 추출한 텍스트 스타일 특성
 */
export interface StyleSignatureMetrics {
  /** PCA 차원 축소 좌표 */
  pcaCoordinates: number[];

  /** UMAP 차원 축소 좌표 */
  umapCoordinates: number[];
}

export const styleSignatureMetricsSchema = z.object({
  pcaCoordinates: z.array(z.number().finite()).min(1).max(10),
  umapCoordinates: z.array(z.number().finite()).min(1).max(10),
});

/**
 * 확장 텍스트 메트릭 인터페이스
 *
 * 26개 다차원 지표를 구조화된 형태로 관리
 * 기존 TextMetrics를 포함하여 AI 분석을 위한 고도화된 메트릭 제공
 */
export interface ExtendedTextMetrics {
  // ===== 기본 통계 지표 (4개) =====
  /** 총 문자 수 */
  characterCount: number;

  /** 총 단어 수 */
  wordCount: number;

  /** 총 문장 수 */
  sentenceCount: number;

  /** 평균 문장 길이 */
  avgSentenceLength: number;

  // ===== 세부 메트릭 그룹들 (22개 지표) =====
  /** 어휘 다양성 지표 (4개 세부 메트릭) */
  lexicalDiversity: ILexicalDiversityMetrics;

  /** 문장 리듬 지표 (4개 세부 메트릭) */
  sentenceRhythm: ISentenceRhythmMetrics;

  /** 문자 분포 지표 (4개 세부 메트릭) */
  characterDistribution: ICharacterDistributionMetrics;

  /** 기능어 지표 (3개 세부 메트릭) */
  functionalWords: IFunctionalWordsMetrics;

  /** 텍스트 응집성 지표 (2개 세부 메트릭) */
  textCohesion: ITextCohesionMetrics;

  /** 언어 모델 지표 (2개 세부 메트릭) */
  languageModel: ILanguageModelMetrics;

  /** 오류 패턴 지표 (2개 세부 메트릭) */
  errorPatterns: IErrorPatternsMetrics;

  /** 가독성 지표 (3개 세부 메트릭) */
  readability: IReadabilityMetrics;

  /** 품사 전이 지표 (1개 매트릭스) */
  posTransition: IPosTransitionMetrics;

  /** 스타일 시그니처 지표 (1개 좌표셋) */
  styleSignature: IStyleSignatureMetrics;
}

/**
 * ExtendedTextMetrics Zod 스키마
 *
 * 런타임 타입 검증 및 데이터 무결성 보장
 */
export const extendedTextMetricsSchema = z.object({
  // 기본 통계 지표 검증
  characterCount: z.number().nonnegative().finite(),
  wordCount: z.number().nonnegative().finite(),
  sentenceCount: z.number().positive().finite(),
  avgSentenceLength: z.number().positive().finite(),

  // 세부 메트릭 그룹 검증
  lexicalDiversity: lexicalDiversityMetricsSchema,
  sentenceRhythm: sentenceRhythmMetricsSchema,
  characterDistribution: characterDistributionMetricsSchema,
  functionalWords: functionalWordsMetricsSchema,
  textCohesion: textCohesionMetricsSchema,
  languageModel: languageModelMetricsSchema,
  errorPatterns: errorPatternsMetricsSchema,
  readability: readabilityMetricsSchema,
  posTransition: posTransitionMetricsSchema,
  styleSignature: styleSignatureMetricsSchema,
});

/**
 * TextMetrics 도메인 에러
 *
 * 텍스트 메트릭 관련 검증 실패 및 도메인 에러 처리
 */
export class TextMetricsError extends Error {
  constructor(
    message: string,
    public readonly code:
      | 'VALIDATION_FAILED'
      | 'INVALID_METRICS'
      | 'PROCESSING_ERROR',
    public readonly context?: Readonly<Record<string, unknown>>
  ) {
    super(message);
    this.name = 'TextMetricsError';
  }
}

/**
 * ExtendedTextMetrics 객체 생성 헬퍼 함수
 *
 * 의도: 타입 안전성을 보장하며 ExtendedTextMetrics 객체 생성
 * 전제: 입력 데이터가 기본적인 형태는 갖추고 있음
 * 한계: 복잡한 비즈니스 로직 검증은 별도 서비스에서 처리
 */
export function createExtendedTextMetrics(
  data: Readonly<IExtendedTextMetrics>
): IExtendedTextMetrics {
  // 깊은 복사를 통한 불변성 보장
  return {
    characterCount: data.characterCount,
    wordCount: data.wordCount,
    sentenceCount: data.sentenceCount,
    avgSentenceLength: data.avgSentenceLength,

    lexicalDiversity: { ...data.lexicalDiversity },
    sentenceRhythm: { ...data.sentenceRhythm },
    characterDistribution: { ...data.characterDistribution },
    functionalWords: {
      ...data.functionalWords,
      particleVector: [...data.functionalWords.particleVector],
    },
    textCohesion: { ...data.textCohesion },
    languageModel: { ...data.languageModel },
    errorPatterns: { ...data.errorPatterns },
    readability: { ...data.readability },
    posTransition: {
      transitionMatrix: data.posTransition.transitionMatrix.map(
        (row: readonly number[]) => [...row]
      ),
    },
    styleSignature: {
      pcaCoordinates: [...data.styleSignature.pcaCoordinates],
      umapCoordinates: [...data.styleSignature.umapCoordinates],
    },
  };
}

/**
 * ExtendedTextMetrics 검증 함수
 *
 * 의도: Zod 스키마를 이용한 런타임 타입 검증
 * 전제: 입력이 JSON 직렬화 가능한 형태
 * 한계: 메트릭간 상관관계나 비즈니스 룰 검증은 미포함
 *
 * @throws {TextMetricsError} 검증 실패시 도메인 에러 발생
 */
export function validateExtendedTextMetrics(
  data: unknown
): IExtendedTextMetrics {
  try {
    return extendedTextMetricsSchema.parse(data);
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new TextMetricsError(
        `TextMetrics 검증 실패: ${error.errors.map((e: Readonly<{ message: string }>) => e.message).join(', ')}`,
        'VALIDATION_FAILED',
        {
          errors: error.errors,
          receivedData: data,
        }
      );
    }
    throw new TextMetricsError(
      'TextMetrics 처리 중 알 수 없는 오류 발생',
      'PROCESSING_ERROR',
      { originalError: error, receivedData: data }
    );
  }
}

/**
 * 기본 ExtendedTextMetrics 템플릿
 *
 * 테스트나 초기화 목적으로 사용할 수 있는 기본값
 */
export const DEFAULT_EXTENDED_TEXT_METRICS: Readonly<IExtendedTextMetrics> = {
  characterCount: 0,
  wordCount: 0,
  sentenceCount: 1,
  avgSentenceLength: 0,

  lexicalDiversity: {
    ttr: 0,
    mattr: 0,
    yulesK: 0,
    brunetsW: 0,
    hapaxRatio: 0,
    dislegomenaRatio: 0,
    honoreR: 0,
    guiraudR: 0,
    herdan: 0,
    maasA2: 0,
  },

  sentenceRhythm: {
    avgLength: 0,
    stdDev: 0,
    cv: 0,
    fanoFactor: 1,
    allanFactor: 1,
    lag1Autocorr: 0,
  },

  characterDistribution: {
    periodFreq: 0,
    commaFreq: 0,
    quoteFreq: 0,
    specialCharRatio: 0,
    ellipsisFreq: 0,
    punctBigramEntropy: 0,
  },

  functionalWords: {
    conjunctionFreq: 0,
    exclamationFreq: 0,
    particleVector: [0],
  },

  textCohesion: {
    tfidfSentenceCoherence: 0,
    topicDrift: 0,
  },

  languageModel: {
    ngramPerplexity: 1,
    charEntropy: 0,
  },

  errorPatterns: {
    typoHeuristicScore: 0,
    ungrammaticalScore: 0,
  },

  readability: {
    avgEojelLength: 1,
    particleEndingRatio: 0,
    readabilityScore: 0.5,
  },

  posTransition: {
    transitionMatrix: [[1]],
  },

  styleSignature: {
    pcaCoordinates: [0],
    umapCoordinates: [0],
  },
} as const;

// ===== I-prefix 타입 별칭들 (하위 호환성) =====
export type ILexicalDiversityMetrics = LexicalDiversityMetrics;
export type ISentenceRhythmMetrics = SentenceRhythmMetrics;
export type ICharacterDistributionMetrics = CharacterDistributionMetrics;
export type IFunctionalWordsMetrics = FunctionalWordsMetrics;
export type ITextCohesionMetrics = TextCohesionMetrics;
export type ILanguageModelMetrics = LanguageModelMetrics;
export type IErrorPatternsMetrics = ErrorPatternsMetrics;
export type IReadabilityMetrics = ReadabilityMetrics;
export type IPosTransitionMetrics = PosTransitionMetrics;
export type IStyleSignatureMetrics = StyleSignatureMetrics;
export type IExtendedTextMetrics = ExtendedTextMetrics;
