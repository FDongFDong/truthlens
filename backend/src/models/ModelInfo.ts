import { z } from 'zod';
import { randomUUID } from 'crypto';

/**
 * 모델 훈련 데이터 정보 인터페이스
 *
 * 의도: 모델 학습에 사용된 데이터셋 정보 추적
 * 전제: 데이터셋 크기와 업데이트 날짜로 모델 신뢰성 평가
 * 한계: 데이터셋 내용의 품질은 별도 평가 필요
 */
export interface TrainingData {
  /** 데이터셋 이름 */
  dataset: string;

  /** 학습 샘플 수 */
  size: number;

  /** 마지막 데이터 업데이트 날짜 */
  lastUpdated: Date;
}

/**
 * 모델 성능 메트릭 인터페이스
 *
 * 의도: AI 탐지 모델의 성능 지표 종합 관리
 * 전제: 실제 테스트 데이터셋을 기반으로 한 검증된 지표
 * 한계: 도메인 특화 성능은 별도 측정 필요 (예: 시나 소설)
 */
export interface PerformanceMetrics {
  /** F1 점수 (정밀도와 재현율의 조화평균) */
  f1Score: number;

  /** AUC (Area Under the Curve) */
  auc: number;

  /** 정밀도 (Precision) */
  precision: number;

  /** 재현율 (Recall) */
  recall: number;

  /** 전체 정확도 (Accuracy) */
  accuracy: number;

  /** False Positive Rate (FPR) */
  falsePositiveRate: number;

  /** False Negative Rate (FNR) */
  falseNegativeRate: number;
}

/**
 * AI 모델 정보 인터페이스
 *
 * 의도: 사용 가능한 AI 모델의 메타데이터와 성능 정보 관리
 * 전제: 모델별 버전 호환성 및 성능 추적으로 최적 모델 선택
 * 한계: 실제 모델 파일은 별도 저장, 메타데이터만 관리
 */
export interface ModelInfo {
  /** 모델 고유 ID */
  id: string;

  /** 모델 이름 */
  modelName: string;

  /** 모델 버전 (Semantic Versioning) */
  version: string;

  /** 모델 아키텍처 유형 */
  type: 'hybrid' | 'neural' | 'rule-based';

  /** 모델 기능 목록 */
  capabilities: string[];

  /** 훈련 데이터 정보 */
  trainingData: ITrainingData;

  /** 성능 메트릭 */
  performance: IPerformanceMetrics;

  /** 지원 언어 목록 (ISO 639-1) */
  supportedLanguages: string[];

  /** 활성 상태 */
  isActive: boolean;

  /** 마지막 업데이트 날짜 */
  lastUpdated: Date;

  /** 모델 크기 (MB) */
  modelSize: number;

  /** 평균 추론 시간 (ms) */
  inferenceTime: number;

  /** 메모리 사용량 (MB) */
  memoryUsage: number;

  /** 최소 신뢰도 임계값 */
  minConfidenceThreshold: number;
}

// =============================================================================
// Zod 스키마 정의 (런타임 검증용)
// =============================================================================

/**
 * TrainingData zod 스키마
 */
export const trainingDataSchema = z
  .object({
    dataset: z.string().min(1, '데이터셋 이름은 필수입니다'),
    size: z.number().int().positive('데이터셋 크기는 양의 정수여야 합니다'),
    lastUpdated: z.date().refine(date => date <= new Date(), {
      message: '업데이트 날짜는 현재 시점 이전이어야 합니다',
    }),
  })
  .strict();

/**
 * PerformanceMetrics zod 스키마
 */
export const performanceMetricsSchema = z
  .object({
    f1Score: z
      .number()
      .min(0, 'F1 점수는 0 이상이어야 합니다')
      .max(1, 'F1 점수는 1 이하여야 합니다'),
    auc: z
      .number()
      .min(0, 'AUC는 0 이상이어야 합니다')
      .max(1, 'AUC는 1 이하여야 합니다'),
    precision: z
      .number()
      .min(0, '정밀도는 0 이상이어야 합니다')
      .max(1, '정밀도는 1 이하여야 합니다'),
    recall: z
      .number()
      .min(0, '재현율은 0 이상이어야 합니다')
      .max(1, '재현율은 1 이하여야 합니다'),
    accuracy: z
      .number()
      .min(0, '정확도는 0 이상이어야 합니다')
      .max(1, '정확도는 1 이하여야 합니다'),
    falsePositiveRate: z
      .number()
      .min(0, 'FPR은 0 이상이어야 합니다')
      .max(1, 'FPR은 1 이하여야 합니다'),
    falseNegativeRate: z
      .number()
      .min(0, 'FNR은 0 이상이어야 합니다')
      .max(1, 'FNR은 1 이하여야 합니다'),
  })
  .strict()
  .refine(
    metrics => {
      // F1 점수가 정밀도와 재현율의 조화평균과 일치하는지 검증
      const calculatedF1 =
        (2 * metrics.precision * metrics.recall) /
        (metrics.precision + metrics.recall);
      return Math.abs(calculatedF1 - metrics.f1Score) < 0.02; // 2% 오차 허용
    },
    {
      message: 'F1 점수는 정밀도와 재현율의 조화평균이어야 합니다',
      path: ['f1Score'],
    }
  );

/**
 * ModelInfo zod 스키마
 */
export const modelInfoSchema = z
  .object({
    id: z.string().uuid('모델 ID는 UUID 형식이어야 합니다'),
    modelName: z
      .string()
      .min(1, '모델 이름은 필수입니다')
      .max(100, '모델 이름은 100자를 초과할 수 없습니다'),
    version: z
      .string()
      .regex(
        /^\d+\.\d+\.\d+$/,
        '버전은 semantic versioning 형식이어야 합니다 (예: 1.0.0)'
      ),
    type: z.enum(['hybrid', 'neural', 'rule-based'], {
      errorMap: () => ({
        message: '모델 타입은 hybrid, neural, rule-based 중 하나여야 합니다',
      }),
    }),
    capabilities: z
      .array(z.string().min(1))
      .min(1, '최소 하나의 기능이 필요합니다'),
    trainingData: trainingDataSchema,
    performance: performanceMetricsSchema,
    supportedLanguages: z
      .array(z.string().length(2, 'ISO 639-1 형식의 2글자 언어 코드'))
      .min(1, '최소 하나의 언어 지원 필요'),
    isActive: z.boolean(),
    lastUpdated: z.date(),
    modelSize: z
      .number()
      .positive('모델 크기는 양수여야 합니다')
      .max(5120, '모델 크기는 5GB를 초과할 수 없습니다'),
    inferenceTime: z
      .number()
      .nonnegative('추론 시간은 0 이상이어야 합니다')
      .max(30000, '추론 시간은 30초를 초과할 수 없습니다'),
    memoryUsage: z
      .number()
      .positive('메모리 사용량은 양수여야 합니다')
      .max(8192, '메모리 사용량은 8GB를 초과할 수 없습니다'),
    minConfidenceThreshold: z
      .number()
      .min(0, '신뢰도 임계값은 0 이상이어야 합니다')
      .max(1, '신뢰도 임계값은 1 이하여야 합니다'),
  })
  .strict();

// =============================================================================
// 유틸리티 함수
// =============================================================================

/**
 * 새로운 모델 정보를 생성합니다.
 *
 * 의도: 기본 설정으로 새 모델 등록 (한국어 우선)
 * 전제: 모델 성능은 별도 측정 후 업데이트 필요
 * 한계: 초기 성능 지표는 더미 데이터로 설정
 *
 * @param config 모델 기본 설정
 * @returns 새로운 ModelInfo 객체
 */
export function createModelInfo(config: {
  modelName: string;
  version: string;
  type: 'hybrid' | 'neural' | 'rule-based';
  capabilities: string[];
  supportedLanguages?: string[];
}): IModelInfo {
  const now = new Date();

  return {
    id: randomUUID(),
    modelName: config.modelName,
    version: config.version,
    type: config.type,
    capabilities: config.capabilities,
    trainingData: {
      dataset: 'default-dataset',
      size: 100000,
      lastUpdated: now,
    },
    performance: {
      f1Score: 0.75,
      auc: 0.8,
      precision: 0.75,
      recall: 0.75,
      accuracy: 0.75,
      falsePositiveRate: 0.25,
      falseNegativeRate: 0.25,
    },
    supportedLanguages: config.supportedLanguages ?? ['ko'],
    isActive: true,
    lastUpdated: now,
    modelSize: 100,
    inferenceTime: 2000,
    memoryUsage: 256,
    minConfidenceThreshold: 0.7,
  };
}

/**
 * ModelInfo 객체의 유효성을 검증합니다.
 *
 * 의도: 런타임에서 타입 안전성 보장
 * 전제: zod 스키마를 통한 엄격한 검증
 * 한계: 검증 실패 시 ZodError 발생
 *
 * @param data 검증할 데이터
 * @returns 검증된 ModelInfo 객체
 * @throws ZodError 검증 실패 시
 */
export function validateModelInfo(data: Readonly<unknown>): IModelInfo {
  return modelInfoSchema.parse(data);
}

/**
 * 모델의 성능 메트릭을 업데이트합니다.
 *
 * 의도: 지속적인 모델 성능 모니터링 및 개선
 * 전제: 실제 테스트 결과를 바탕으로 한 검증된 지표
 * 한계: 업데이트 시 성능 히스토리는 별도 관리 필요
 *
 * @param model 현재 모델 정보
 * @param metrics 업데이트할 성능 지표 (부분 업데이트 가능)
 * @returns 업데이트된 모델 정보
 */
export function updatePerformanceMetrics(
  model: IModelInfo,
  metrics: Partial<IPerformanceMetrics>
): IModelInfo {
  return {
    ...model,
    performance: {
      ...model.performance,
      ...metrics,
    },
    lastUpdated: new Date(),
  };
}

/**
 * 모델이 활성 상태인지 확인합니다.
 *
 * 의도: 비활성 모델 필터링으로 서비스 안정성 보장
 * 전제: 관리자가 수동으로 활성/비활성 상태 관리
 * 한계: 자동 비활성화 로직은 별도 구현 필요
 *
 * @param model 확인할 모델
 * @returns 모델 활성 상태
 */
export function isModelActive(model: Readonly<IModelInfo>): boolean {
  return model.isActive;
}

/**
 * 두 모델 버전을 비교합니다.
 *
 * 의도: Semantic Versioning 기반 버전 비교로 호환성 확인
 * 전제: major.minor.patch 형식의 유효한 버전 문자열
 * 한계: pre-release, build metadata는 지원하지 않음
 *
 * @param versionA 첫 번째 버전
 * @param versionB 두 번째 버전
 * @returns 비교 결과 (-1: A < B, 0: A == B, 1: A > B)
 */
export function compareModelVersions(
  versionA: string,
  versionB: string
): number {
  const parseVersion = (
    version: Readonly<string>
  ): [number, number, number] => {
    const parts = version.split('.').map(Number);
    return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
  };

  const [majorA, minorA, patchA] = parseVersion(versionA);
  const [majorB, minorB, patchB] = parseVersion(versionB);

  if (majorA !== majorB) return majorA - majorB;
  if (minorA !== minorB) return minorA - minorB;
  return patchA - patchB;
}

/**
 * 모델 목록에서 최신 버전을 찾습니다.
 *
 * 의도: 자동으로 최신 모델 선택하여 서비스 품질 향상
 * 전제: 높은 버전일수록 개선된 성능 기대
 * 한계: 버전만으로는 성능을 보장할 수 없음, 별도 성능 평가 필요
 *
 * @param models 비교할 모델 목록
 * @returns 최신 버전의 모델 (없으면 undefined)
 */
export function getLatestModelVersion(
  models: IModelInfo[]
): IModelInfo | undefined {
  if (models.length === 0) return undefined;

  return models.reduce((latest, current) =>
    compareModelVersions(current.version, latest.version) > 0 ? current : latest
  );
}

/**
 * 모델의 종합 점수를 계산합니다.
 *
 * 의도: 성능과 효율성을 고려한 모델 랭킹 시스템
 * 전제: F1 점수가 가장 중요하고, 속도와 메모리 효율성도 고려
 * 한계: 가중치는 도메인별 조정 필요, 현재는 일반적인 값 사용
 *
 * @param model 점수를 계산할 모델
 * @returns 0-1 사이의 종합 점수
 */
export function calculateModelScore(model: Readonly<IModelInfo>): number {
  const performanceScore =
    model.performance.f1Score * 0.4 +
    model.performance.auc * 0.3 +
    model.performance.accuracy * 0.2;

  // 속도 보정: 빠를수록 좋음 (2초 기준으로 정규화)
  const speedScore = Math.min(1, 2000 / model.inferenceTime) * 0.05;

  // 메모리 효율성 보정: 적게 사용할수록 좋음 (256MB 기준으로 정규화)
  const memoryScore = Math.min(1, 256 / model.memoryUsage) * 0.05;

  return Math.min(1, performanceScore + speedScore + memoryScore);
}

/**
 * 모델이 특정 기능을 지원하는지 확인합니다.
 *
 * 의도: 기능별 모델 필터링으로 적절한 모델 선택
 * 전제: capabilities 배열에 기능명이 정확히 등록되어 있음
 * 한계: 기능명 표준화 필요, 현재는 문자열 매칭만 지원
 *
 * @param model 확인할 모델
 * @param capability 확인할 기능
 * @returns 기능 지원 여부
 */
export function hasCapability(
  model: IModelInfo,
  capability: Readonly<string>
): boolean {
  return model.capabilities.includes(capability);
}

/**
 * 언어별로 모델을 필터링합니다.
 *
 * 의도: 다국어 지원 서비스에서 언어별 최적 모델 선택
 * 전제: supportedLanguages에 ISO 639-1 표준 언어 코드 사용
 * 한계: 방언이나 지역별 변형은 별도 처리 필요
 *
 * @param models 필터링할 모델 목록
 * @param language 필요한 언어 코드 (ISO 639-1)
 * @returns 해당 언어를 지원하는 모델 목록
 */
export function filterModelsByLanguage(
  models: IModelInfo[],
  language: string
): IModelInfo[] {
  return models.filter(model => model.supportedLanguages.includes(language));
}

/**
 * 성능 임계값을 만족하는 모델을 필터링합니다.
 *
 * 의도: 최소 품질 기준을 충족하는 모델만 서비스에 사용
 * 전제: 임계값은 서비스 요구사항에 따라 설정
 * 한계: 단일 지표만으로는 모델 품질을 완전히 평가하기 어려움
 *
 * @param models 필터링할 모델 목록
 * @param minF1Score 최소 F1 점수
 * @param minAccuracy 최소 정확도
 * @returns 임계값을 만족하는 모델 목록
 */
export function filterModelsByPerformance(
  models: IModelInfo[],
  minF1Score: number = 0.7,
  minAccuracy: number = 0.7
): IModelInfo[] {
  return models.filter(
    model =>
      model.performance.f1Score >= minF1Score &&
      model.performance.accuracy >= minAccuracy
  );
}

// ===== I-prefix 타입 별칭들 (하위 호환성) =====
export type ITrainingData = TrainingData;
export type IPerformanceMetrics = PerformanceMetrics;
export type IModelInfo = ModelInfo;
