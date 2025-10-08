/**
 * 개선 제안 모델 (ImprovementSuggestion)
 *
 * Pro 모드에서만 제공되는 자연스러운 문체 개선 제안을 표현합니다.
 *
 * 의도: AI 분석 후 텍스트의 어색한 부분을 자연스럽게 개선할 수 있는 구체적 제안 제공
 * 전제: 한국어 텍스트 대상이며, 원본 텍스트의 의미는 보존하면서 자연스러움만 개선
 * 한계: 최대 20개 제안으로 제한, 영향도 기준 자동 정렬, 문맥상 복잡한 의미 변화는 제외
 */

import { z } from 'zod';

/**
 * 개선 제안 유형
 * - vocabulary: 어휘 다양성 개선 (반복 단어, 부자연스러운 표현)
 * - structure: 문장 구조 개선 (어순, 문장 길이, 접속 관계)
 * - rhythm: 문체 리듬감 개선 (문장 호흡, 어조 통일성)
 * - style: 문체 일관성 개선 (존댓말/반말, 격식체/구어체 혼재)
 * - grammar: 문법적 오류 수정 (조사, 어미, 띄어쓰기)
 */
export type SuggestionType =
  | 'vocabulary'
  | 'structure'
  | 'rhythm'
  | 'style'
  | 'grammar';

/**
 * 개선 우선순위
 * - high: 즉시 적용 권장 (의미 전달에 직접 영향)
 * - medium: 적용 고려 (가독성 향상)
 * - low: 선택적 적용 (미세한 개선)
 */
export type SuggestionPriorityType = 'high' | 'medium' | 'low';

/**
 * 개선 제안 인터페이스
 */
export interface ImprovementSuggestion {
  /** 고유 제안 ID (UUID) */
  id: string;

  /** 개선 유형 */
  type: SuggestionType;

  /** 우선순위 (high > medium > low) */
  priority: SuggestionPriorityType;

  /** 제안 제목 (한글, 간결한 설명) */
  title: string;

  /** 상세 설명 (개선 근거와 효과) */
  description: string;

  /** 원본 텍스트 부분 */
  originalText: string;

  /** 개선 제안 텍스트 */
  suggestedText: string;

  /** 텍스트 내 시작 위치 (문자 단위, 0-based) */
  startPosition: number;

  /** 텍스트 내 끝 위치 (문자 단위, exclusive) */
  endPosition: number;

  /** 제안 근거 (왜 이렇게 개선하는지) */
  reasoning: string;

  /** 개선 효과 예상 점수 (0-1, 높을수록 큰 효과) */
  impactScore: number;

  /** 세부 카테고리 (타입 내 세분화) */
  category: string;
}

/**
 * 개선 제안 컬렉션
 * 최대 20개 제한, 영향도 기준 정렬된 상태로 관리
 */
export interface ImprovementSuggestionsCollection {
  /** 제안 목록 (impactScore 내림차순 정렬) */
  suggestions: IImprovementSuggestion[];

  /** 총 제안 개수 */
  totalCount: number;

  /** 유형별 제안 개수 통계 */
  typeStats: {
    vocabulary: number;
    structure: number;
    rhythm: number;
    style: number;
    grammar: number;
  };

  /** 평균 영향도 점수 */
  averageImpactScore: number;
}

// ============================================================================
// Zod 스키마 정의
// ============================================================================

/**
 * 개선 제안 유형 스키마
 */
export const suggestionTypeSchema = z.enum([
  'vocabulary',
  'structure',
  'rhythm',
  'style',
  'grammar',
]);

/**
 * 우선순위 스키마
 */
export const suggestionPrioritySchema = z.enum(['high', 'medium', 'low']);

/**
 * 개선 제안 스키마
 */
export const improvementSuggestionSchema = z
  .object({
    id: z.string().uuid('유효한 UUID 형식이어야 합니다'),

    type: suggestionTypeSchema,

    priority: suggestionPrioritySchema,

    title: z
      .string()
      .min(1, '제목은 필수입니다')
      .max(100, '제목은 100자 이내여야 합니다'),

    description: z
      .string()
      .min(10, '설명은 최소 10자 이상이어야 합니다')
      .max(500, '설명은 500자 이내여야 합니다'),

    originalText: z
      .string()
      .min(1, '원본 텍스트는 필수입니다')
      .max(200, '원본 텍스트는 200자 이내여야 합니다'),

    suggestedText: z
      .string()
      .min(1, '제안 텍스트는 필수입니다')
      .max(200, '제안 텍스트는 200자 이내여야 합니다'),

    startPosition: z
      .number()
      .int('시작 위치는 정수여야 합니다')
      .min(0, '시작 위치는 0 이상이어야 합니다'),

    endPosition: z
      .number()
      .int('끝 위치는 정수여야 합니다')
      .min(0, '끝 위치는 0 이상이어야 합니다'),

    reasoning: z
      .string()
      .min(10, '제안 근거는 최소 10자 이상이어야 합니다')
      .max(300, '제안 근거는 300자 이내여야 합니다'),

    impactScore: z
      .number()
      .min(0, '영향도 점수는 0 이상이어야 합니다')
      .max(1, '영향도 점수는 1 이하여야 합니다'),

    category: z
      .string()
      .min(1, '카테고리는 필수입니다')
      .max(50, '카테고리는 50자 이내여야 합니다'),
  })
  .refine(
    data => {
      // 시작 위치가 끝 위치보다 작아야 함
      return data.startPosition < data.endPosition;
    },
    {
      message: '시작 위치는 끝 위치보다 작아야 합니다',
      path: ['endPosition'],
    }
  );

/**
 * 개선 제안 컬렉션 스키마
 */
export const improvementSuggestionsCollectionSchema = z
  .object({
    suggestions: z
      .array(improvementSuggestionSchema)
      .max(20, '개선 제안은 최대 20개까지 허용됩니다'),

    totalCount: z
      .number()
      .int('총 개수는 정수여야 합니다')
      .min(0, '총 개수는 0 이상이어야 합니다')
      .max(20, '총 개수는 20 이하여야 합니다'),

    typeStats: z.object({
      vocabulary: z.number().int().min(0),
      structure: z.number().int().min(0),
      rhythm: z.number().int().min(0),
      style: z.number().int().min(0),
      grammar: z.number().int().min(0),
    }),

    averageImpactScore: z
      .number()
      .min(0, '평균 영향도는 0 이상이어야 합니다')
      .max(1, '평균 영향도는 1 이하여야 합니다'),
  })
  .refine(
    data => {
      // 배열 길이와 totalCount가 일치해야 함
      return data.suggestions.length === data.totalCount;
    },
    {
      message: '제안 배열의 길이와 totalCount가 일치하지 않습니다',
      path: ['totalCount'],
    }
  )
  .refine(
    data => {
      // typeStats의 합계가 totalCount와 일치해야 함
      const statsSum = Object.values(data.typeStats).reduce(
        (sum, count) => sum + count,
        0
      );
      return statsSum === data.totalCount;
    },
    {
      message: '유형별 통계의 합계가 총 개수와 일치하지 않습니다',
      path: ['typeStats'],
    }
  );

// ============================================================================
// 유틸리티 함수
// ============================================================================

/**
 * 개선 제안 유효성 검증
 *
 * @param suggestion - 검증할 개선 제안 객체
 * @returns 검증된 개선 제안
 * @throws ZodError - 검증 실패 시
 */
export function validateImprovementSuggestion(
  suggestion: unknown
): IImprovementSuggestion {
  return improvementSuggestionSchema.parse(suggestion);
}

/**
 * 개선 제안 컬렉션 유효성 검증
 *
 * @param collection - 검증할 컬렉션 객체
 * @returns 검증된 컬렉션
 * @throws ZodError - 검증 실패 시
 */
export function validateImprovementSuggestionsCollection(
  collection: unknown
): IImprovementSuggestionsCollection {
  return improvementSuggestionsCollectionSchema.parse(collection);
}

/**
 * 개선 제안 목록을 영향도 기준 내림차순으로 정렬
 * 영향도가 같으면 우선순위 기준으로 정렬 (high > medium > low)
 *
 * @param suggestions - 정렬할 제안 목록
 * @returns 정렬된 제안 목록
 */
export function sortSuggestionsByImpact(
  suggestions: IImprovementSuggestion[]
): IImprovementSuggestion[] {
  const priorityOrder = { high: 3, medium: 2, low: 1 };

  return [...suggestions].sort((a, b) => {
    // 1차: impactScore 내림차순
    if (a.impactScore !== b.impactScore) {
      return b.impactScore - a.impactScore;
    }

    // 2차: priority 내림차순 (high > medium > low)
    return priorityOrder[b.priority] - priorityOrder[a.priority];
  });
}

/**
 * 개선 제안 목록에서 유형별 통계 생성
 *
 * @param suggestions - 통계를 생성할 제안 목록
 * @returns 유형별 통계 객체
 */
export function generateTypeStats(
  suggestions: IImprovementSuggestion[]
): IImprovementSuggestionsCollection['typeStats'] {
  const stats = {
    vocabulary: 0,
    structure: 0,
    rhythm: 0,
    style: 0,
    grammar: 0,
  };

  suggestions.forEach(suggestion => {
    stats[suggestion.type]++;
  });

  return stats;
}

/**
 * 개선 제안 목록에서 평균 영향도 점수 계산
 *
 * @param suggestions - 계산할 제안 목록
 * @returns 평균 영향도 점수 (0-1)
 */
export function calculateAverageImpactScore(
  suggestions: IImprovementSuggestion[]
): number {
  if (suggestions.length === 0) return 0;

  const totalScore = suggestions.reduce(
    (sum, suggestion) => sum + suggestion.impactScore,
    0
  );
  return Math.round((totalScore / suggestions.length) * 1000) / 1000; // 소수점 3자리까지
}

/**
 * 개선 제안 컬렉션 생성 헬퍼 함수
 * 제안 목록을 받아서 정렬, 제한, 통계 생성된 컬렉션으로 변환
 *
 * @param suggestions - 원본 제안 목록
 * @param maxCount - 최대 제안 개수 (기본: 20)
 * @returns 완성된 제안 컬렉션
 */
export function createImprovementSuggestionsCollection(
  suggestions: IImprovementSuggestion[],
  maxCount: number = 20
): IImprovementSuggestionsCollection {
  // 영향도 기준 정렬 후 최대 개수만큼 제한
  const sortedSuggestions = sortSuggestionsByImpact(suggestions).slice(
    0,
    maxCount
  );

  const collection: IImprovementSuggestionsCollection = {
    suggestions: sortedSuggestions,
    totalCount: sortedSuggestions.length,
    typeStats: generateTypeStats(sortedSuggestions),
    averageImpactScore: calculateAverageImpactScore(sortedSuggestions),
  };

  // 생성된 컬렉션 유효성 검증
  return validateImprovementSuggestionsCollection(collection);
}

/**
 * 유형별 기본 카테고리 매핑
 * 새로운 제안 생성 시 참고용
 */
export const DEFAULT_CATEGORIES_BY_TYPE: Record<SuggestionType, string[]> = {
  vocabulary: [
    '반복 단어 다양화',
    '부자연스러운 표현 개선',
    '더 적절한 어휘 선택',
    '구어체 표현 개선',
  ],
  structure: [
    '문장 길이 조정',
    '어순 개선',
    '접속 관계 명확화',
    '주어-서술어 호응',
  ],
  rhythm: ['문장 호흡 개선', '어조 통일성', '읽기 흐름 향상', '리듬감 조정'],
  style: [
    '존댓말/반말 통일',
    '격식체/구어체 일관성',
    '문체 톤 조정',
    '대상 독자 적합성',
  ],
  grammar: ['조사 사용 오류', '어미 변화 오류', '띄어쓰기 오류', '맞춤법 오류'],
};

// ===== I-prefix 타입 별칭들 (하위 호환성) =====
export type IImprovementSuggestion = ImprovementSuggestion;
export type IImprovementSuggestionsCollection =
  ImprovementSuggestionsCollection;
