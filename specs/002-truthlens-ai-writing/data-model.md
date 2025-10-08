# Data Model: TruthLens AI 작성 확률 분석

**Phase**: 1 - Design & Contracts
**Date**: 2025-01-27
**Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

## 개요 (Overview)

TruthLens 시스템의 핵심 데이터 엔티티들을 정의합니다. 모든 엔티티는 TypeScript 인터페이스로 정의되며, 런타임 검증을 위한 zod 스키마를 함께 제공합니다.

## 핵심 엔티티 (Core Entities)

### 1. AI 분석 결과 (AnalysisResult)

```typescript
interface AnalysisResult {
  /** 고유 분석 ID */
  id: string;

  /** 분석된 텍스트 해시 (원문 미저장 정책 준수) */
  textHash: string;

  /** AI 작성 확률 (0-100%) */
  aiProbability: number;

  /** 신뢰도 점수 (0-1) */
  confidence: number;

  /** 분석 모드 */
  mode: 'lite' | 'pro';

  /** 분석 시각 */
  analyzedAt: Date;

  /** 처리 시간 (밀리초) */
  processingTimeMs: number;

  /** 사용된 모델 정보 */
  modelInfo: ModelInfo;

  /** 텍스트 메트릭 */
  textMetrics: TextMetrics;

  /** 개선 제안 (Pro 모드만) */
  suggestions?: ImprovementSuggestion[];
}

// zod 스키마
const AnalysisResultSchema = z.object({
  id: z.string().uuid(),
  textHash: z.string().length(64), // SHA-256 해시
  aiProbability: z.number().min(0).max(100),
  confidence: z.number().min(0).max(1),
  mode: z.enum(['lite', 'pro']),
  analyzedAt: z.date(),
  processingTimeMs: z.number().positive(),
  modelInfo: ModelInfoSchema,
  textMetrics: TextMetricsSchema,
  suggestions: z.array(ImprovementSuggestionSchema).optional()
});
```

### 2. 텍스트 메트릭 (TextMetrics)

```typescript
interface TextMetrics {
  /** 총 문자 수 */
  characterCount: number;

  /** 총 단어 수 */
  wordCount: number;

  /** 총 문장 수 */
  sentenceCount: number;

  /** 평균 문장 길이 */
  avgSentenceLength: number;

  /** 어휘 다양성 (TTR: Type-Token Ratio) */
  vocabularyDiversity: number;

  /** 구문 복잡도 점수 (0-1) */
  syntaxComplexity: number;

  /** POS 태깅 결과 */
  posTagging: PosTagResult[];

  /** 단어 빈도 분포 (상위 50개) */
  wordFrequency: WordFrequency[];

  /** 한글 전용 메트릭 */
  koreanSpecific: KoreanMetrics;
}

interface PosTagResult {
  /** 형태소 */
  morpheme: string;

  /** 품사 태그 */
  tag: string;

  /** 문장 내 위치 */
  position: number;
}

interface WordFrequency {
  /** 단어 */
  word: string;

  /** 빈도 수 */
  frequency: number;

  /** 전체 대비 비율 */
  ratio: number;
}

interface KoreanMetrics {
  /** 조사 사용 패턴 점수 */
  particlePattern: number;

  /** 어미 변화 복잡도 */
  endingComplexity: number;

  /** 한자어 비율 */
  hanjaRatio: number;

  /** 외래어 비율 */
  loanwordRatio: number;
}

// zod 스키마
const TextMetricsSchema = z.object({
  characterCount: z.number().nonnegative(),
  wordCount: z.number().nonnegative(),
  sentenceCount: z.number().positive(),
  avgSentenceLength: z.number().positive(),
  vocabularyDiversity: z.number().min(0).max(1),
  syntaxComplexity: z.number().min(0).max(1),
  posTagging: z.array(PosTagResultSchema),
  wordFrequency: z.array(WordFrequencySchema).max(50),
  koreanSpecific: KoreanMetricsSchema
});
```

### 3. 개선 제안 (ImprovementSuggestion)

```typescript
interface ImprovementSuggestion {
  /** 고유 제안 ID */
  id: string;

  /** 제안 유형 */
  type: SuggestionType;

  /** 제안 내용 (한글) */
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

  /** 예상 개선도 (0-1) */
  expectedImprovement: number;
}

type SuggestionType =
  | 'grammar'      // 문법 수정
  | 'style'        // 문체 개선
  | 'vocabulary'   // 어휘 다양성
  | 'structure'    // 문장 구조
  | 'naturalness'  // 자연스러움
  | 'clarity';     // 명확성

// zod 스키마
const ImprovementSuggestionSchema = z.object({
  id: z.string().uuid(),
  type: z.enum(['grammar', 'style', 'vocabulary', 'structure', 'naturalness', 'clarity']),
  content: z.string().min(1).max(500),
  before: z.string().min(1),
  after: z.string().min(1),
  position: z.object({
    start: z.number().nonnegative(),
    end: z.number().nonnegative()
  }),
  priority: z.enum([1, 2, 3]),
  scope: z.enum(['word', 'sentence', 'paragraph']),
  confidence: z.number().min(0).max(1),
  expectedImprovement: z.number().min(0).max(1)
});
```

### 4. 사용자 세션 (UserSession)

```typescript
interface UserSession {
  /** 세션 ID */
  sessionId: string;

  /** 생성 시각 */
  createdAt: Date;

  /** 마지막 활동 시각 */
  lastActivityAt: Date;

  /** 분석 기록 */
  analysisHistory: AnalysisRecord[];

  /** UI 설정 */
  uiSettings: UiSettings;

  /** 데이터 처리 동의 */
  dataConsent: DataConsent;
}

interface AnalysisRecord {
  /** 분석 결과 ID */
  analysisId: string;

  /** 분석 시각 */
  timestamp: Date;

  /** 텍스트 길이 (원문 미저장) */
  textLength: number;

  /** AI 확률 */
  aiProbability: number;

  /** 사용된 모드 */
  mode: 'lite' | 'pro';

  /** 사용자 피드백 (선택사항) */
  userFeedback?: UserFeedback;
}

interface UiSettings {
  /** 테마 */
  theme: 'light' | 'dark' | 'auto';

  /** 언어 설정 */
  language: 'ko' | 'en';

  /** 기본 분석 모드 */
  defaultMode: 'lite' | 'pro';

  /** 실시간 분석 활성화 */
  realtimeAnalysis: boolean;

  /** 결과 표시 형식 */
  resultFormat: 'simple' | 'detailed';
}

interface DataConsent {
  /** 로컬 저장 동의 */
  localStorage: boolean;

  /** 성능 개선 목적 익명 데이터 수집 동의 */
  analytics: boolean;

  /** 동의 날짜 */
  consentedAt: Date;

  /** 동의 버전 */
  version: string;
}

// zod 스키마
const UserSessionSchema = z.object({
  sessionId: z.string().uuid(),
  createdAt: z.date(),
  lastActivityAt: z.date(),
  analysisHistory: z.array(AnalysisRecordSchema).max(100), // 최대 100개 기록
  uiSettings: UiSettingsSchema,
  dataConsent: DataConsentSchema
});
```

### 5. 모델 정보 (ModelInfo)

```typescript
interface ModelInfo {
  /** 모델 이름 */
  name: string;

  /** 모델 버전 */
  version: string;

  /** 모델 유형 */
  type: 'hybrid' | 'neural' | 'rule-based';

  /** 훈련 데이터 정보 */
  trainingData: {
    /** 데이터셋 이름 */
    dataset: string;

    /** 데이터 크기 */
    size: number;

    /** 마지막 업데이트 */
    lastUpdated: Date;
  };

  /** 성능 메트릭 */
  performance: {
    /** F1 점수 */
    f1Score: number;

    /** AUC */
    auc: number;

    /** 정밀도 */
    precision: number;

    /** 재현율 */
    recall: number;
  };

  /** 지원 언어 */
  supportedLanguages: string[];
}

// zod 스키마
const ModelInfoSchema = z.object({
  name: z.string().min(1),
  version: z.string().regex(/^\d+\.\d+\.\d+$/), // Semantic Versioning
  type: z.enum(['hybrid', 'neural', 'rule-based']),
  trainingData: z.object({
    dataset: z.string(),
    size: z.number().positive(),
    lastUpdated: z.date()
  }),
  performance: z.object({
    f1Score: z.number().min(0).max(1),
    auc: z.number().min(0).max(1),
    precision: z.number().min(0).max(1),
    recall: z.number().min(0).max(1)
  }),
  supportedLanguages: z.array(z.string().length(2))
});
```

### 6. 사용자 피드백 (UserFeedback)

```typescript
interface UserFeedback {
  /** 피드백 ID */
  id: string;

  /** 연결된 분석 ID */
  analysisId: string;

  /** 피드백 유형 */
  type: 'accuracy' | 'suggestion' | 'performance' | 'general';

  /** 만족도 점수 (1-5) */
  rating: 1 | 2 | 3 | 4 | 5;

  /** 상세 피드백 (선택사항, 최대 1000자) */
  comment?: string;

  /** 정확도 평가 (실제 AI 작성 여부) */
  actualAiGenerated?: boolean;

  /** 제출 시각 */
  submittedAt: Date;
}

// zod 스키마
const UserFeedbackSchema = z.object({
  id: z.string().uuid(),
  analysisId: z.string().uuid(),
  type: z.enum(['accuracy', 'suggestion', 'performance', 'general']),
  rating: z.enum([1, 2, 3, 4, 5]),
  comment: z.string().max(1000).optional(),
  actualAiGenerated: z.boolean().optional(),
  submittedAt: z.date()
});
```

## 데이터 관계 (Data Relationships)

```
UserSession (1) ────→ (N) AnalysisRecord
     │                        │
     │                        │ analysisId
     │                        ▼
     │                 AnalysisResult (1) ────→ (N) ImprovementSuggestion
     │                        │
     │                        │ modelInfo
     │                        ▼
     │                   ModelInfo
     │
     │ uiSettings
     ▼
 UiSettings

AnalysisResult (1) ────→ (0..1) UserFeedback
```

## 저장소 설계 (Storage Design)

### 클라이언트 측 (Browser)

```typescript
// localStorage: 사용자 설정 (영구)
const USER_SETTINGS_KEY = 'truthlens:settings';

// sessionStorage: 현재 세션 데이터 (임시)
const CURRENT_SESSION_KEY = 'truthlens:session';

// IndexedDB: 분석 기록 및 캐시 (용량 제한 해제)
interface TruthLensDB {
  analysisHistory: AnalysisRecord[];
  modelCache: ModelInfo[];
  userFeedback: UserFeedback[];
}
```

### 서버 측 (Memory/Cache Only)

```typescript
// 서버는 영구 저장소 없음 (프라이버시 준수)
// Redis/메모리 캐시만 사용 (세션 유지용)

interface ServerCache {
  /** 활성 세션 (최대 4시간) */
  activeSessions: Map<string, UserSession>;

  /** 모델 메타데이터 (갱신 가능) */
  modelRegistry: ModelInfo[];

  /** 집계된 피드백 (개인 식별 불가) */
  aggregatedFeedback: {
    totalRatings: number;
    avgRating: number;
    modelAccuracy: number;
  };
}
```

## 성능 고려사항 (Performance Considerations)

### 메모리 최적화
- `AnalysisResult.textMetrics.posTagging`: 최대 1000개 토큰로 제한
- `UserSession.analysisHistory`: 최대 100개 기록으로 제한
- `TextMetrics.wordFrequency`: 상위 50개 단어만 저장

### 캐싱 전략
- 모델 정보: 1시간 캐싱 (서버/클라이언트 모두)
- 분석 결과: 동일 텍스트 해시 기준 24시간 캐싱
- UI 설정: localStorage 영구 저장

### 인덱싱 (IndexedDB)
```typescript
// 분석 기록 검색용 인덱스
const indexes = {
  'by-timestamp': 'timestamp',
  'by-mode': 'mode',
  'by-probability': 'aiProbability'
};
```

## 데이터 검증 규칙 (Validation Rules)

### 필수 검증
1. **AI 확률**: 0-100% 범위 내, 소수점 2자리까지
2. **신뢰도**: 0-1 범위 내, 소수점 3자리까지
3. **텍스트 해시**: SHA-256 형식, 64자 16진수
4. **처리 시간**: 양수, 최대 30,000ms (30초)

### 비즈니스 규칙
1. **Pro 모드**: 반드시 `suggestions` 배열 포함
2. **Lite 모드**: `suggestions` 필드 제외
3. **한글 메트릭**: 한국어 텍스트에만 적용
4. **개선 제안**: 최대 20개까지 제한

## 마이그레이션 전략 (Migration Strategy)

### 버전 호환성
```typescript
interface DataVersion {
  version: string;         // '1.0.0'
  migrationRequired: boolean;
  backwardCompatible: boolean;
}

// 향후 스키마 변경 시 마이그레이션 함수
async function migrateData(
  oldVersion: string,
  newVersion: string,
  data: unknown
): Promise<unknown> {
  // 버전별 마이그레이션 로직 구현
}
```

## 헌법 준수 검증 (Constitution Compliance)

### ✅ 모듈화 원칙
- 엔티티별 독립적인 zod 스키마
- 순환 참조 없는 데이터 관계 설계

### ✅ 프라이버시 보호
- 원문 텍스트 미저장 (해시만 보관)
- 사용자 동의 기반 데이터 수집

### ✅ 타입 안전성
- TypeScript 인터페이스와 zod 스키마 일치
- 런타임 타입 검증 포함

### ✅ 성능 고려
- 메모리 사용량 제한
- 효율적인 인덱싱 전략

---

**Status**: Phase 1 Complete - 핵심 데이터 모델 정의 완료 ✅