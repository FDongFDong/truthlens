/**
 * AnalysisResult 모델 정의
 *
 * 의도: AI 텍스트 작성 확률 분석 결과를 나타내는 핵심 엔티티
 * 전제: data-model.md의 AnalysisResult 엔티티 스펙을 완벽히 준수
 * 한계: 현재 한국어 텍스트만 지원, AI 모델 성능은 별도 서비스에서 처리
 * 대안: 다국어 지원시 언어별 메트릭 인터페이스 분리 필요
 */

import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';

// ===== 한국어 특화 메트릭 =====

/**
 * 한국어 특화 메트릭 인터페이스
 *
 * 의도: 한국어 텍스트의 AI 작성 여부 판단에 중요한 언어적 특성 수집
 * 전제: 한국어 형태소 분석이 선행되어야 함
 * 한계: 방언, 신조어, 외래어 혼용 텍스트에서 정확도 감소 가능
 */
export interface KoreanMetrics {
  /** 조사 사용 패턴 점수 (0-1, 높을수록 자연스러움) */
  particlePattern: number;

  /** 어미 변화 복잡도 (0-1, 높을수록 복잡함) */
  endingComplexity: number;

  /** 한자어 비율 (0-1) */
  hanjaRatio: number;

  /** 외래어 비율 (0-1) */
  loanwordRatio: number;
}

export const koreanMetricsSchema = z.object({
  particlePattern: z.number().min(0).max(1),
  endingComplexity: z.number().min(0).max(1),
  hanjaRatio: z.number().min(0).max(1),
  loanwordRatio: z.number().min(0).max(1),
});

// ===== POS 태깅 관련 =====

/**
 * 품사 태깅 결과 인터페이스
 */
export interface PosTagResult {
  /** 형태소 */
  morpheme: string;

  /** 품사 태그 (세종 품사 태그 기준) */
  tag: string;

  /** 문장 내 위치 */
  position: number;
}

export const posTagResultSchema = z.object({
  morpheme: z.string().min(1),
  tag: z.string().min(1),
  position: z.number().nonnegative(),
});

// ===== 단어 빈도 관련 =====

/**
 * 단어 빈도 분석 결과
 */
export interface WordFrequency {
  /** 단어 */
  word: string;

  /** 빈도 수 */
  frequency: number;

  /** 전체 대비 비율 (0-1) */
  ratio: number;
}

export const wordFrequencySchema = z.object({
  word: z.string().min(1),
  frequency: z.number().nonnegative(),
  ratio: z.number().min(0).max(1),
});

// ===== 텍스트 메트릭 =====

/**
 * 텍스트 메트릭 인터페이스
 *
 * 의도: 텍스트의 언어학적 특성을 정량화하여 AI 작성 여부 판단 근거 제공
 * 전제: 텍스트가 한국어이며 형태소 분석이 완료되어야 함
 * 한계: 복잡한 문학적 표현이나 전문 용어가 많은 텍스트에서 정확도 감소
 * 수정: export 추가하여 다른 모듈에서 사용 가능하도록 함
 */
export interface TextMetrics {
  /** 총 문자 수 (공백 포함) */
  characterCount: number;

  /** 총 단어 수 */
  wordCount: number;

  /** 총 문장 수 */
  sentenceCount: number;

  /** 평균 문장 길이 (문자 기준) */
  avgSentenceLength: number;

  /** 어휘 다양성 - TTR (Type-Token Ratio, 0-1) */
  vocabularyDiversity: number;

  /** 구문 복잡도 점수 (0-1, 높을수록 복잡함) */
  syntaxComplexity: number;

  /** POS 태깅 결과 배열 (최대 1000개 토큰) */
  posTagging: IPosTagResult[];

  /** 단어 빈도 분포 (상위 50개) */
  wordFrequency: IWordFrequency[];

  /** 한글 전용 메트릭 */
  koreanSpecific: IKoreanMetrics;
}

export const textMetricsSchema = z.object({
  characterCount: z.number().nonnegative(),
  wordCount: z.number().nonnegative(),
  sentenceCount: z.number().positive(),
  avgSentenceLength: z.number().positive(),
  vocabularyDiversity: z.number().min(0).max(1),
  syntaxComplexity: z.number().min(0).max(1),
  posTagging: z.array(posTagResultSchema).max(1000), // 성능 고려 최대 1000개 제한
  wordFrequency: z.array(wordFrequencySchema).max(50), // 상위 50개만 저장
  koreanSpecific: koreanMetricsSchema,
});

// ===== 개선 제안 =====

/**
 * 개선 제안 유형
 * 수정: export 추가하여 다른 모듈에서 사용 가능하도록 함
 */
export type SuggestionTypeType =
  | 'grammar' // 문법 수정
  | 'style' // 문체 개선
  | 'vocabulary' // 어휘 다양성
  | 'structure' // 문장 구조
  | 'naturalness' // 자연스러움
  | 'clarity'; // 명확성

/**
 * 개선 제안 인터페이스 (Pro 모드 전용)
 *
 * 의도: AI 텍스트로 판정된 부분에 대해 자연스러운 한국어로 개선하는 구체적 제안
 * 전제: AI 확률이 높은 텍스트 구간에 대해서만 생성
 * 한계: 맥락 의존적인 의미나 전문 용어는 부정확할 수 있음
 * 수정: export 추가하여 다른 모듈에서 사용 가능하도록 함
 */
export interface ImprovementSuggestion {
  /** 고유 제안 ID */
  id: string;

  /** 제안 유형 */
  type: SuggestionTypeType;

  /** 제안 내용 (한글, 최대 500자) */
  content: string;

  /** 적용 전 텍스트 */
  before: string;

  /** 적용 후 텍스트 */
  after: string;

  /** 텍스트 내 위치 (문자 단위) */
  position: {
    start: number;
    end: number;
  };

  /** 우선순위 (1: 높음, 2: 보통, 3: 낮음) */
  priority: 1 | 2 | 3;

  /** 적용 범위 */
  scope: 'word' | 'sentence' | 'paragraph';

  /** 신뢰도 점수 (0-1) */
  confidence: number;

  /** 예상 개선도 (0-1, 자연스러움 향상 정도) */
  expectedImprovement: number;
}

export const improvementSuggestionSchema = z.object({
  id: z.string().uuid(),
  type: z.enum([
    'grammar',
    'style',
    'vocabulary',
    'structure',
    'naturalness',
    'clarity',
  ]),
  content: z.string().min(1).max(500),
  before: z.string().min(1),
  after: z.string().min(1),
  position: z
    .object({
      start: z.number().nonnegative(),
      end: z.number().nonnegative(),
    })
    .refine(pos => pos.start <= pos.end, {
      message: '시작 위치가 끝 위치보다 클 수 없습니다',
    }),
  priority: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  scope: z.enum(['word', 'sentence', 'paragraph']),
  confidence: z.number().min(0).max(1),
  expectedImprovement: z.number().min(0).max(1),
});

// ===== 분석 결과 메인 인터페이스 =====

/**
 * 분석 결과 인터페이스
 *
 * 의도: AI 텍스트 작성 확률 분석의 최종 결과를 담는 핵심 엔티티
 * 전제:
 *   - textHash는 SHA-256 해시 (원문 미저장 정책 준수)
 *   - Pro 모드일 때만 suggestions 포함
 *   - 처리 시간은 성능 모니터링용
 * 한계: 현재 한국어만 지원, 모델 성능은 지속적 개선 필요
 * 대안: 향후 다국어 지원시 language 필드 추가 고려
 * 수정: export 추가하여 다른 모듈에서 사용 가능하도록 함
 */
export interface AnalysisResult {
  /** 고유 분석 ID (UUID v4) */
  id: string;

  /** 분석된 텍스트 해시 (SHA-256, 64자 16진수) */
  textHash: string;

  /** AI 작성 확률 (0-100%, 소수점 2자리까지) */
  aiProbability: number;

  /** 신뢰도 점수 (0-1, 소수점 3자리까지) */
  confidence: number;

  /** 분석 처리 시간 (밀리초, 성능 모니터링용) */
  processingTimeMs: number;

  /** 텍스트 메트릭 (언어학적 분석 결과) */
  textMetrics: ITextMetrics;

  /** 개선 제안 (Pro 모드만, 최대 20개) */
  suggestions?: IImprovementSuggestion[] | undefined;

  /** 사용된 모델 버전 (Semantic Versioning) */
  modelVersion: string;

  /** 분석 모드 */
  analysisMode: 'lite' | 'pro';

  /** 분석 완료 시각 */
  createdAt: Date;
}

export const analysisResultSchema = z.object({
  id: z.string().uuid(),
  textHash: z
    .string()
    .length(64)
    .regex(/^[a-f0-9]{64}$/i, 'SHA-256 해시 형식이어야 합니다'),
  aiProbability: z.number().min(0).max(100),
  confidence: z.number().min(0).max(1),
  processingTimeMs: z.number().positive(),
  textMetrics: textMetricsSchema,
  suggestions: z.array(improvementSuggestionSchema).max(20).optional(),
  modelVersion: z
    .string()
    .regex(/^\d+\.\d+\.\d+$/, 'Semantic Versioning 형식이어야 합니다'),
  analysisMode: z.enum(['lite', 'pro']),
  createdAt: z.date(),
});

// ===== 유틸리티 함수들 =====

/**
 * AnalysisResult 런타임 검증 함수
 *
 * 의도: API 요청/응답에서 타입 안전성 보장
 * 전제: zod 스키마와 TypeScript 타입이 동기화되어 있어야 함
 * 한계: 깊은 중첩 객체에서 상세한 에러 메시지 제공 제한
 */
export function validateAnalysisResult(
  data: Readonly<unknown>
): IAnalysisResult {
  return analysisResultSchema.parse(data);
}

/**
 * AnalysisResult 생성 헬퍼 함수
 *
 * 의도: 필수 필드만 제공하여 일관된 객체 생성
 * 전제: textHash는 이미 SHA-256으로 해싱된 상태
 * 한계: 생성 시점에서 비즈니스 규칙 검증은 별도 서비스에서 처리
 */
export function createAnalysisResult(
  params: Readonly<Omit<IAnalysisResult, 'id' | 'createdAt'>>
): IAnalysisResult {
  const result: IAnalysisResult = {
    id: uuidv4(),
    createdAt: new Date(),
    ...params,
  };

  // Pro 모드일 때 suggestions 배열이 없으면 빈 배열로 초기화
  if (result.analysisMode === 'pro' && result.suggestions === undefined) {
    result.suggestions = [];
  }

  return result;
}

/**
 * Pro 모드 전용 AnalysisResult 생성 함수
 *
 * 의도: Pro 모드의 비즈니스 규칙을 강제하여 일관성 보장
 * 전제: suggestions 배열이 반드시 필요함
 * 한계: 개선 제안 생성 로직은 별도 AI 서비스에서 처리
 */
export function createProAnalysisResult(
  params: Readonly<
    Omit<IAnalysisResult, 'id' | 'createdAt' | 'analysisMode' | 'suggestions'>
  >,
  suggestions: IImprovementSuggestion[]
): IAnalysisResult {
  return createAnalysisResult({
    ...params,
    analysisMode: 'pro',
    suggestions,
  });
}

/**
 * Lite 모드 전용 AnalysisResult 생성 함수
 *
 * 의도: Lite 모드의 빠른 처리를 위해 suggestions 제외
 * 전제: 2초 이내 처리 목표
 * 한계: 개선 제안 없이 확률 정보만 제공
 */
export function createLiteAnalysisResult(
  params: Readonly<
    Omit<IAnalysisResult, 'id' | 'createdAt' | 'analysisMode' | 'suggestions'>
  >
): IAnalysisResult {
  const result = createAnalysisResult({
    ...params,
    analysisMode: 'lite',
  });
  // Lite 모드에서는 suggestions를 undefined로 설정
  result.suggestions = undefined;
  return result;
}

// 타입 가드 함수들

/**
 * Pro 모드 결과 여부 확인
 */
export function isProResult(
  result: Readonly<IAnalysisResult>
): result is IAnalysisResult & { suggestions: IImprovementSuggestion[] } {
  return result.analysisMode === 'pro' && Array.isArray(result.suggestions);
}

/**
 * Lite 모드 결과 여부 확인
 */
export function isLiteResult(
  result: Readonly<IAnalysisResult>
): result is IAnalysisResult & { suggestions: undefined } {
  return result.analysisMode === 'lite' && result.suggestions === undefined;
}

// ===== I-prefix 타입 별칭들 (하위 호환성) =====
export type IKoreanMetrics = KoreanMetrics;
export type IPosTagResult = PosTagResult;
export type IWordFrequency = WordFrequency;
export type ITextMetrics = TextMetrics;
export type IImprovementSuggestion = ImprovementSuggestion;
export type IAnalysisResult = AnalysisResult;
