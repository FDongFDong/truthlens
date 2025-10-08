# 🟢 TruthLens Green 단계 실행 계획

**TDD Red 단계 완료**: ✅ 2025-01-27
**다음 목표**: Green 단계 - 모든 실패 테스트를 통과시키는 최소 구현

## 📋 구현해야 할 핵심 기능 목록

### 1. 한국어 텍스트 분석 API (POST /api/analyze)
```typescript
// 요구사항: 계약 테스트에서 정의됨
interface AnalyzeRequest {
  text: string;        // 1-8000자 한국어 텍스트
  mode: 'lite' | 'pro'; // lite: ≤2초, pro: ≤5초
  options?: {
    includeMetrics?: boolean;
    includeSuggestions?: boolean; // Pro 모드만
    maxSuggestions?: number;      // 최대 20개
  };
}

interface AnalyzeResponse {
  id: string;              // UUID
  textHash: string;        // SHA-256 (원문 미저장)
  aiProbability: number;   // 0-100%
  confidence: number;      // 0-1
  mode: 'lite' | 'pro';
  analyzedAt: string;      // ISO datetime
  processingTimeMs: number;
  modelInfo: {
    name: string;
    version: string;       // Semantic versioning
    type: 'hybrid' | 'neural' | 'rule-based';
  };
  textMetrics: {
    characterCount: number;
    wordCount: number;
    sentenceCount: number;
    avgSentenceLength: number;
    vocabularyDiversity: number;
    syntaxComplexity: number;
    koreanSpecific: {
      particlePattern: number;      // 조사 사용 패턴
      endingComplexity: number;     // 어미 복잡성
      hanjaRatio: number;           // 한자어 비율
      loanwordRatio: number;        // 외래어 비율
    };
  };
  suggestions?: Array<{    // Pro 모드만
    id: string;
    type: 'grammar' | 'style' | 'vocabulary' | 'structure' | 'naturalness' | 'clarity';
    content: string;       // 최대 500자
    before: string;
    after: string;
    priority: 1 | 2 | 3;
    confidence: number;
  }>;
}
```

### 2. 한국어 특화 AI 검출 알고리즘
```typescript
// 요구사항: 단위 테스트에서 정의됨
class KoreanAIDetectionAlgorithm {
  // 조사 패턴 분석 (정확성 90% 이상)
  analyzeParticlePatterns(text: string): ParticleAnalysis;

  // 어미 다양성 분석 (복잡성 지수 계산)
  analyzeEndingVariety(text: string): EndingAnalysis;

  // 높임법 일관성 검증 (상황 적절성)
  analyzeHonorificConsistency(text: string): HonorificAnalysis;

  // 통사적 복잡성 (자연스러운 흐름)
  analyzeSyntacticComplexity(text: string): SyntaxAnalysis;

  // 어휘적 특징 (다양성, 구어체 표현)
  analyzeLexicalFeatures(text: string): LexicalAnalysis;

  // 최종 AI 확률 계산 (0-100%)
  calculateAIProbability(features: LanguageFeatures): number;

  // 신뢰도 추정 (0-1)
  calculateConfidence(features: LanguageFeatures): number;

  // 통합 분석 (성능: 1000자/1초)
  detectAI(text: string): AIDetectionResult;
}
```

### 3. 모델 정보 API (GET /api/models)
```typescript
// 요구사항: 계약 테스트에서 정의됨
interface ModelsResponse {
  models: Array<{
    name: string;
    version: string;         // Semantic versioning
    type: 'hybrid' | 'neural' | 'rule-based';
    supportedModes: Array<'lite' | 'pro'>;
    performance: {
      f1Score: number;       // ≥0.85 (Pro 모델)
      auc: number;           // ≥0.90 (Pro 모델)
      precision: number;
      recall: number;
    };
    trainingData: {
      dataset: string;
      size: number;          // ≥100,000 (Pro 모델)
      lastUpdated: string;   // ISO datetime
    };
    supportedLanguages?: string[]; // ['ko'] for Korean
  }>;
}
```

### 4. 피드백 수집 API (POST /api/feedback)
```typescript
// 요구사항: 계약 테스트에서 정의됨
interface FeedbackRequest {
  analysisId: string;      // UUID 형식
  type: 'accuracy' | 'suggestion' | 'performance' | 'general';
  rating: 1 | 2 | 3 | 4 | 5;
  actualAiGenerated?: boolean;
  comment?: string;        // 최대 1000자
}

interface FeedbackResponse {
  id: string;
  message: string;         // 한국어 감사 메시지
  timestamp: string;       // ISO datetime
}
```

## 🏗️ 구현 우선순위 및 단계

### Phase 1: 기본 인프라 (1주차)
1. **Express 서버 설정**
   - 기본 앱 구조 (`src/index.ts`, `src/app.ts`)
   - 미들웨어 (`cors`, `helmet`, `express-rate-limit`)
   - 에러 처리 미들웨어
   - 요청/응답 로깅

2. **API 라우트 스켈레톤**
   - `src/routes/analyze.ts` (기본 구조)
   - `src/routes/models.ts` (정적 응답)
   - `src/routes/feedback.ts` (기본 저장)

3. **데이터 모델 완성**
   - Zod 스키마 정의
   - TypeScript 타입 동기화
   - 입력 검증 로직

### Phase 2: 한국어 처리 엔진 (2-3주차)
1. **KoreanTextProcessor 구현**
   ```bash
   src/algorithms/korean/
   ├── ParticleAnalyzer.ts      # 조사 분석 (이/가, 을/를, 에/에서)
   ├── EndingAnalyzer.ts        # 어미 분석 (다양성, 복잡성)
   ├── HonorificAnalyzer.ts     # 높임법 분석 (일관성, 적절성)
   └── LexicalAnalyzer.ts       # 어휘 분석 (다양성, 구어체)
   ```

2. **AI 검출 알고리즘**
   ```bash
   src/algorithms/ai-detection/
   ├── FeatureExtractor.ts      # 특징 추출
   ├── ProbabilityCalculator.ts # 확률 계산
   ├── ConfidenceEstimator.ts   # 신뢰도 추정
   └── ModelManager.ts          # 모델 관리
   ```

### Phase 3: API 완성 (4주차)
1. **POST /api/analyze 완전 구현**
   - 실제 텍스트 분석 로직 연결
   - 성능 최적화 (Lite ≤2초, Pro ≤5초)
   - 캐싱 구현 (SHA-256 해시 기반)
   - Pro 모드 개선 제안 생성

2. **GET /api/models 구현**
   - 실제 모델 정보 반환
   - 캐싱 (1시간, ETag 지원)
   - 조건부 요청 지원 (304 Not Modified)

3. **POST /api/feedback 구현**
   - 익명화된 피드백 저장
   - 데이터 검증 및 정제

### Phase 4: 최적화 및 완성 (5주차)
1. **성능 최적화**
   - 메모리 캐싱 구현
   - 병렬 처리 최적화
   - 프로파일링 및 병목 제거

2. **품질 검증**
   - 모든 테스트 통과 확인
   - 실데이터 정확도 검증
   - 성능 벤치마크 달성

## 🧪 테스트 기반 개발 가이드

### 개발 워크플로우
```bash
# 1. 특정 테스트 실행 (실패 확인)
npm test -- KoreanTextProcessor.contract.test.ts

# 2. 최소 구현 작성 (테스트 통과시키기)
# - 하드코딩된 값 반환도 OK
# - 목표는 테스트 통과, 완벽한 로직 아님

# 3. 점진적 개선 (리팩터링)
# - 하드코딩 → 실제 로직
# - 성능 최적화
# - 코드 품질 향상

# 4. 다음 테스트로 진행
npm test -- AIDetectionService.contract.test.ts
```

### 테스트 우선순위
1. **계약 테스트** (인터페이스 정의)
2. **실데이터 테스트** (실제 동작 검증)
3. **통합 테스트** (API 엔드포인트)
4. **단위 테스트** (알고리즘 로직)

## 📊 성공 지표

### 테스트 통과 목표
- [ ] 모든 API 계약 테스트 통과
- [ ] 모든 서비스 계약 테스트 통과
- [ ] 실데이터 분석 테스트 통과
- [ ] API 통합 테스트 통과
- [ ] 핵심 알고리즘 단위 테스트 통과

### 성능 목표 달성
- [ ] Lite 모드: 1000자 ≤2초
- [ ] Pro 모드: 1000자 ≤5초
- [ ] 모델 조회: ≤1초 (캐싱)
- [ ] 전체 처리량: 100 req/min

### 정확도 목표 달성
- [ ] F1@0.5 ≥ 0.85
- [ ] AUC ≥ 0.90
- [ ] 거짓 양성률 ≤ 5%
- [ ] 거짓 음성률 ≤ 10%
- [ ] 한국어 특화 정확도 ≥ 85%

## 🚀 시작 명령어

```bash
# 현재 실패 테스트 확인
cd backend
npm test

# 개발 서버 시작 (구현 시)
npm run dev

# 특정 테스트 감시 모드
npm test -- --watch KoreanTextProcessor

# 커버리지 확인
npm run test:coverage
```

## 📝 다음 액션 아이템

1. **즉시 시작**: Express 기본 서버 설정
2. **1일 차**: POST /api/analyze 기본 라우트 구현
3. **2일 차**: 첫 번째 계약 테스트 통과시키기
4. **3일 차**: 기본 한국어 텍스트 메트릭 계산
5. **1주차 말**: Phase 1 완료 및 기본 API 동작

---

**현재 상태**: 🔴 TDD Red 단계 완료 (모든 테스트 실패 중)
**목표 상태**: 🟢 TDD Green 단계 (모든 테스트 통과)
**최종 목표**: 🔵 TDD Refactor 단계 (코드 품질 최적화)