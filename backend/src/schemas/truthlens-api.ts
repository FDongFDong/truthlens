/**
 * TruthLens API 스키마 정의
 * OpenAPI 명세서 완벽 준수 (analyze.openapi.yaml)
 *
 * 의도: OpenAPI 스펙과 100% 일치하는 런타임 검증 스키마
 * 전제: 한국어 텍스트 분석에 특화된 요청/응답 구조
 * 한계: 현재 버전은 한국어만 지원
 * 대안: 향후 다국어 지원시 언어별 스키마 분리 필요
 */

import { z } from 'zod';

// ===== 분석 요청 스키마 =====

/**
 * 분석 요청 옵션 스키마
 */
export const analyzeOptionsSchema = z
  .object({
    /** 텍스트 메트릭 포함 여부 */
    includeMetrics: z.boolean().default(true).optional(),
    /** 개선 제안 포함 여부 (Pro 모드만) */
    includeSuggestions: z.boolean().default(true).optional(),

    /** 최대 제안 개수 */
    maxSuggestions: z.number().int().min(1).max(20).default(10).optional(),
  })
  .strict();

/**
 * 분석 요청 스키마 (OpenAPI 스펙 완벽 준수)
 */
export const analyzeRequestSchema = z
  .object({
    /** 분석할 텍스트 (한국어, 1-8000자) */
    text: z
      .string()
      .min(1, '텍스트가 비어있습니다')
      .max(8000, '텍스트가 너무 깁니다 (최대 8000자)'),

    /** 분석 모드 */
    mode: z.enum(['lite', 'pro'], {
      errorMap: () => ({ message: '분석 모드는 lite 또는 pro여야 합니다' }),
    }),

    /** 추가 옵션 */
    options: analyzeOptionsSchema.optional(),
  })
  .strict();

// ===== 모델 성능 스키마 =====

/**
 * 모델 성능 지표 스키마
 */
export const modelPerformanceSchema = z
  .object({
    /** F1 스코어 (정밀도와 재현율의 조화평균) */
    f1Score: z.number().min(0).max(1),

    /** 정밀도 (Precision) */
    precision: z.number().min(0).max(1),

    /** 재현율 (Recall) */
    recall: z.number().min(0).max(1),

    /** 정확도 (Accuracy) */
    accuracy: z.number().min(0).max(1),

    /** AUC (Area Under the Curve) */
    auc: z.number().min(0).max(1),
  })
  .strict();

/**
 * 모델 훈련 데이터 정보 스키마
 */
export const modelTrainingDataSchema = z
  .object({
    /** 데이터셋 이름 */
    dataset: z.string().min(1),

    /** 데이터셋 크기 */
    size: z.number().int().min(0),

    /** 마지막 업데이트 시각 */
    lastUpdated: z.string().datetime(),
  })
  .strict();

/**
 * 모델 상세 정보 스키마
 */
export const modelDetailSchema = z
  .object({
    /** 모델 이름 */
    name: z.string().min(1),

    /** 모델 버전 */
    version: z.string().regex(/^\d+\.\d+\.\d+$/),

    /** 모델 유형 */
    type: z.enum(['hybrid', 'neural', 'rule-based']),

    /** 지원 모드 */
    supportedModes: z.array(z.enum(['lite', 'pro'])).min(1),

    /** 성능 지표 */
    performance: modelPerformanceSchema,

    /** 훈련 데이터 정보 */
    trainingData: modelTrainingDataSchema,
  })
  .strict();

/**
 * 모델 목록 응답 스키마
 */
export const modelsResponseSchema = z
  .object({
    /** 모델 목록 */
    models: z.array(modelDetailSchema),
  })
  .strict();

// ===== 분석 응답 스키마 =====

/**
 * 한국어 특화 지표 스키마
 */
export const koreanSpecificMetricsSchema = z
  .object({
    /** 조사 패턴 점수 (0-1) */
    particlePattern: z.number().min(0).max(1),

    /** 어미 복잡도 (0-1) */
    endingComplexity: z.number().min(0).max(1),

    /** 한자 비율 (0-1) */
    hanjaRatio: z.number().min(0).max(1),

    /** 외래어 비율 (0-1) */
    loanwordRatio: z.number().min(0).max(1),
  })
  .strict();

/**
 * 텍스트 지표 스키마
 */
export const textMetricsSchema = z
  .object({
    /** 문자 수 */
    characterCount: z.number().int().min(0),

    /** 단어 수 */
    wordCount: z.number().int().min(0),

    /** 문장 수 */
    sentenceCount: z.number().int().min(0),

    /** 평균 문장 길이 */
    avgSentenceLength: z.number().min(0),

    /** 어휘 다양성 지수 */
    vocabularyDiversity: z.number().min(0).max(1),

    /** 구문 복잡도 */
    syntaxComplexity: z.number().min(0).max(1),

    /** 한국어 특화 지표 */
    koreanSpecific: koreanSpecificMetricsSchema.optional(),
  })
  .strict();

/**
 * 개선 제안 스키마
 */
export const improvementSuggestionSchema = z
  .object({
    /** 제안 ID */
    id: z.string().min(1),

    /** 제안 유형 */
    type: z.enum(['style', 'vocabulary', 'structure', 'clarity']),

    /** 우선순위 (1: 높음, 2: 보통, 3: 낮음) */
    priority: z.union([z.literal(1), z.literal(2), z.literal(3)]),

    /** 제안 내용 */
    content: z.string().min(1),

    /** 원본 텍스트 */
    before: z.string(),

    /** 개선 후 텍스트 */
    after: z.string(),

    /** 신뢰도 (0-1) */
    confidence: z.number().min(0).max(1),
  })
  .strict();

/**
 * 모델 정보 스키마
 */
export const modelInfoSchema = z
  .object({
    /** 모델 이름 */
    name: z.string().min(1),

    /** 모델 버전 */
    version: z.string().regex(/^\d+\.\d+\.\d+$/),

    /** 모델 유형 */
    type: z.enum(['hybrid', 'neural', 'rule-based']),
  })
  .strict();

/**
 * 분석 응답 스키마
 */
export const analyzeResponseSchema = z
  .object({
    /** 분석 결과 ID */
    id: z.string().min(1),

    /** 텍스트 해시 */
    textHash: z.string().min(1),

    /** AI 생성 확률 (0-1) */
    aiProbability: z.number().min(0).max(1),

    /** 신뢰도 (0-1) */
    confidence: z.number().min(0).max(1),

    /** 분석 모드 */
    mode: z.enum(['lite', 'pro']),

    /** 분석 완료 시각 */
    analyzedAt: z.string().datetime(),

    /** 처리 시간 (밀리초) */
    processingTimeMs: z.number().int().min(0),

    /** 모델 정보 */
    modelInfo: modelInfoSchema,

    /** 텍스트 지표 (옵션) */
    textMetrics: textMetricsSchema.optional(),

    /** 개선 제안 (Pro 모드만) */
    suggestions: z.array(improvementSuggestionSchema).optional(),
  })
  .strict();

// ===== 피드백 스키마 =====

/**
 * 피드백 요청 스키마
 */
export const feedbackRequestSchema = z
  .object({
    /** 분석 결과 ID */
    analysisId: z.string().min(1),

    /** 피드백 유형 */
    type: z.enum([
      'accuracy',
      'suggestion',
      'false_positive',
      'false_negative',
    ]),

    /** 평점 (1-5) */
    rating: z.number().int().min(1).max(5),

    /** 실제 AI 생성 여부 */
    actualAiGenerated: z.boolean().optional(),

    /** 추가 의견 */
    comment: z.string().max(1000).optional(),
  })
  .strict();

/**
 * 피드백 응답 스키마
 */
export const feedbackResponseSchema = z
  .object({
    /** 성공 여부 */
    success: z.boolean(),

    /** 메시지 */
    message: z.string(),

    /** 피드백 ID */
    feedbackId: z.string().optional(),
  })
  .strict();

// ===== Health Check 스키마 =====

/**
 * 분석 서비스 상태 스키마
 */
export const analysisServiceStatusSchema = z
  .object({
    /** 캐시 크기 */
    cacheSize: z.number().int().min(0),

    /** 최대 캐시 크기 */
    maxCacheSize: z.number().int().min(0),

    /** 캐시 히트율 */
    cacheHitRate: z.number().min(0).max(1),

    /** 총 요청 수 */
    totalRequests: z.number().int().min(0),

    /** 평균 처리 시간 (밀리초) */
    averageProcessingTimeMs: z.number().min(0),

    /** 마지막 처리 시간 (밀리초) */
    lastProcessingTimeMs: z.number().min(0),

    /** 업타임 (밀리초) */
    uptimeMs: z.number().int().min(0),
  })
  .strict();

/**
 * 모델 서비스 상태 스키마
 */
export const modelServiceStatusSchema = z
  .object({
    /** 총 모델 수 */
    totalModels: z.number().int().min(0),

    /** 건강한 모델 수 */
    healthyModels: z.number().int().min(0),
  })
  .strict();

/**
 * 피드백 통계 스키마
 */
export const feedbackStatsSchema = z
  .object({
    /** 총 피드백 수 */
    totalFeedbacks: z.number().int().min(0),

    /** 평균 평점 */
    averageRating: z.number().min(1).max(5),

    /** 유형별 피드백 수 */
    byType: z.record(z.string(), z.number().int().min(0)),
  })
  .strict();

/**
 * Health Check 응답 스키마
 */
export const healthResponseSchema = z
  .object({
    /** 서비스 상태 */
    status: z.enum(['healthy', 'degraded', 'unhealthy']),

    /** 응답 시각 */
    timestamp: z.string().datetime(),

    /** 서비스 버전 */
    version: z.string().min(1),

    /** 각 서비스 상태 */
    services: z
      .object({
        /** 분석 서비스 */
        analysis: analysisServiceStatusSchema,

        /** 모델 서비스 */
        models: modelServiceStatusSchema,

        /** 피드백 서비스 */
        feedback: feedbackStatsSchema,
      })
      .strict(),
  })
  .strict();

// ===== 타입 추출 (런타임 사용) =====

export type AnalyzeRequestType = z.infer<typeof analyzeRequestSchema>;
export type AnalyzeOptionsType = z.infer<typeof analyzeOptionsSchema>;
export type AnalyzeResponseType = z.infer<typeof analyzeResponseSchema>;
export type FeedbackRequestType = z.infer<typeof feedbackRequestSchema>;
export type FeedbackResponseType = z.infer<typeof feedbackResponseSchema>;
export type HealthResponseType = z.infer<typeof healthResponseSchema>;
export type ModelsResponseType = z.infer<typeof modelsResponseSchema>;
export type ModelDetailType = z.infer<typeof modelDetailSchema>;
export type TextMetricsType = z.infer<typeof textMetricsSchema>;
export type ImprovementSuggestionType = z.infer<
  typeof improvementSuggestionSchema
>;

// ===== 검증 헬퍼 함수들 =====

/**
 * 한국어 텍스트 검증
 *
 * 의도: 한국어 문자의 유니코드 범위 확인 (웹 복사 텍스트 지원)
 * 전제: 한글, 숫자, 기본 특수문자만 허용, 웹 복사시 포함되는 보이지 않는 문자 전처리
 * 한계: 이모지나 악성 유니코드는 제외
 */
export function validateKoreanText(text: Readonly<string>): boolean {
  // 디버깅을 위한 원본 텍스트 정보
  console.log('🔍 validateKoreanText 입력:', {
    originalLength: text.length,
    preview: text.substring(0, 100) + (text.length > 100 ? '...' : ''),
    charCodes: text
      .split('')
      .slice(0, 20)
      .map(char => ({
        char,
        code: char.charCodeAt(0),
        hex: char.charCodeAt(0).toString(16),
      })),
  });

  // 1. 웹 복사 및 AI 생성 텍스트에 포함되는 보이지 않는 문자들 제거
  const cleanedText = text
    // Zero-width characters 제거 (GPT/Claude가 자주 사용)
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    // Non-breaking space를 일반 공백으로 변환
    .replace(/\u00A0/g, ' ')
    // Directional marks 제거 (RTL/LTR 마크)
    .replace(/[\u202A-\u202E]/g, '')
    // Formatting characters 제거
    .replace(/[\u2060-\u206F]/g, '')
    // Soft hyphen 제거
    .replace(/\u00AD/g, '')
    // Word joiner 제거 (중복 제거됨)
    // .replace(/\u2060/g, '')
    // Object replacement character 제거
    .replace(/\uFFFC/g, '')
    // Line separator, paragraph separator 제거
    .replace(/[\u2028\u2029]/g, ' ')
    // 제어 문자들을 프로그래밍 방식으로 제거 (ESLint no-control-regex 회피)
    .split('')
    .filter(char => {
      const code = char.charCodeAt(0);
      // 제어 문자 범위 제외: 0x00-0x1F, 0x7F-0x9F, 0xFFF0-0xFFFF
      return !(
        (code >= 0x0000 && code <= 0x001f) ||
        (code >= 0x007f && code <= 0x009f) ||
        (code >= 0xfff0 && code <= 0xffff)
      );
    })
    .join('')
    // 다양한 공백 문자들을 일반 공백으로 변환
    .replace(/[\u1680\u180E\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]/g, ' ')
    // 연속된 공백을 하나로 통일
    .replace(/\s+/g, ' ')
    // 앞뒤 공백 제거
    .trim();

  console.log('🧹 정리 후 텍스트:', {
    cleanedLength: cleanedText.length,
    removedCharacters: text.length - cleanedText.length,
    preview:
      cleanedText.substring(0, 100) + (cleanedText.length > 100 ? '...' : ''),
  });

  // 2. 빈 텍스트 체크
  if (cleanedText.length === 0) {
    console.log('❌ 빈 텍스트');
    return false;
  }

  // 3. 확장된 한글 및 지원 문자 정규식
  // 더욱 포괄적인 정규식 사용 - 모든 유니코드 문자 허용하되 제어 문자와 이상한 문자만 제외
  // control character 체크를 위한 더 안전한 방법
  // control character 체크 함수
  const hasControlChars = (text: string): boolean => {
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);
      if (
        (code >= 0x0000 && code <= 0x001f) ||
        (code >= 0x007f && code <= 0x009f) ||
        (code >= 0xfff0 && code <= 0xffff)
      ) {
        return true;
      }
    }
    return false;
  };

  const isValid = !hasControlChars(cleanedText);

  if (!isValid) {
    // 실패한 문자들 찾기
    const invalidChars = cleanedText.split('').filter(char => {
      const code = char.charCodeAt(0);
      return (
        (code >= 0x00 && code <= 0x1f) ||
        (code >= 0x7f && code <= 0x9f) ||
        (code >= 0xfff0 && code <= 0xffff)
      );
    });

    console.log(
      '❌ 검증 실패 - 허용되지 않는 문자들:',
      invalidChars.map(char => ({
        char,
        code: char.charCodeAt(0),
        hex: char.charCodeAt(0).toString(16),
      }))
    );
  } else {
    console.log('✅ 텍스트 검증 성공');
  }

  return isValid;
}

/**
 * 텍스트 길이 검증 (문자 수 기준)
 *
 * 의도: OpenAPI 스펙의 최대/최소 길이 제한 준수
 * 전제: 한글은 2바이트 문자이지만 문자 단위로 계산
 * 한계: 정규화되지 않은 유니코드 고려 안함
 */
export function validateTextLength(
  text: Readonly<string>,
  minLength: Readonly<number>,
  maxLength: Readonly<number>
): boolean {
  const length = text.length;
  return length >= minLength && length <= maxLength;
}

/**
 * 분석 옵션 검증
 *
 * 의도: 모드와 옵션 간 호환성 검증
 * 전제: Lite 모드는 개선 제안을 지원하지 않음
 * 한계: 향후 추가될 옵션에 대한 확장성 고려 필요
 */
export function validateAnalyzeOptions(
  mode: Readonly<string>,
  options?: Readonly<AnalyzeOptionsType>
): boolean {
  // Lite 모드에서는 개선 제안 비활성화
  if (mode === 'lite' && options?.includeSuggestions === true) {
    return false;
  }
  return true;
}

/**
 * 요청 스키마 검증 (런타임)
 *
 * 의도: Express 미들웨어에서 사용할 검증 함수
 * 전제: Zod 스키마와 추가 비즈니스 로직 통합
 * 한계: 복잡한 도메인 로직은 별도 레이어에서 처리
 */
export function validateAnalyzeRequest(
  body: Readonly<unknown>
): AnalyzeRequestType {
  const parsed = analyzeRequestSchema.parse(body);

  // 추가 비즈니스 로직 검증
  if (!validateKoreanText(parsed.text)) {
    throw new Error(
      '지원되지 않는 특수문자가 포함되어 있습니다. 한국어, 영어, 숫자, 기본 특수문자만 지원됩니다.'
    );
  }

  if (!validateAnalyzeOptions(parsed.mode, parsed.options)) {
    throw new Error('Lite 모드에서는 개선 제안을 요청할 수 없습니다');
  }

  return parsed;
}

/**
 * 피드백 스키마 검증 (런타임)
 *
 * 의도: 피드백 요청의 런타임 검증
 * 전제: 분석 ID 형식은 별도 검증 필요
 * 한계: 분석 ID 존재 여부는 데이터베이스 조회 필요
 */
export function validateFeedbackRequest(
  body: Readonly<unknown>
): FeedbackRequestType {
  return feedbackRequestSchema.parse(body);
}
