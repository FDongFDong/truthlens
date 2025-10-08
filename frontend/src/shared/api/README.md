# TruthLens API 클라이언트

TruthLens 프론트엔드를 위한 실제 백엔드 API 클라이언트 구현입니다. **Mock 사용 금지** - 모든 클라이언트는 실제 백엔드 API와만 통신합니다.

## 📁 구조

```
src/shared/api/
├── client.ts              # 기본 API 클라이언트 (업그레이드됨)
├── queries.ts             # React Query 통합
├── services/              # 전문화된 API 서비스들
│   ├── AIDetectionService.ts     # AI 텍스트 검출
│   ├── TextAnalysisService.ts    # 텍스트 메트릭 분석
│   ├── ResultCacheService.ts     # 분석 결과 캐시
│   ├── ServerStatusService.ts    # 서버 상태 모니터링
│   └── index.ts                  # 통합 서비스
├── analysis.ts            # 기존 분석 API (호환성 유지)
├── errorHandling.ts       # 에러 처리
└── hooks.ts              # 기존 훅들 (호환성 유지)
```

## 🚀 주요 기능

### ✅ 실제 백엔드 API 통신
- **POST** `/api/v1/analysis/detect` - AI 텍스트 검출
- **POST** `/api/v1/analysis/metrics` - 텍스트 메트릭 분석
- **GET** `/api/v1/results/{hash}` - 캐시된 결과 조회
- **GET** `/api/health` - 서버 상태 확인
- **GET** `/api/health/metrics` - 상세 시스템 메트릭

### ✅ 고급 기능
- **재시도 로직**: 지수 백오프로 네트워크 오류 자동 복구
- **타임아웃 관리**: 설정 가능한 요청 타임아웃
- **에러 처리**: 사용자 친화적 에러 메시지
- **TypeScript 타입 안정성**: 백엔드 계약과 동기화된 타입
- **React Query 통합**: 캐싱, 리패칭, 동기화

## 🛠️ 사용법

### 기본 API 클라이언트

```typescript
import { apiClient } from '@/shared/api/client';

// AI 검출 분석
const aiResult = await apiClient.detectAIText({
  text: "분석할 텍스트",
  mode: "pro"
});

// 텍스트 메트릭 분석
const metricsResult = await apiClient.analyzeTextMetrics({
  text: "분석할 텍스트",
  mode: "lite"
});

// 서버 상태 확인
const health = await apiClient.getServerHealth();
```

### 전문화된 서비스 사용

```typescript
import {
  aiDetectionService,
  textAnalysisService,
  serverStatusService,
  truthlensAPI
} from '@/shared/api/services';

// AI 검출 서비스
const aiResult = await aiDetectionService.detectAIText("텍스트", "pro");

// 텍스트 분석 서비스
const analysisResult = await textAnalysisService.analyzeTextMetrics("텍스트", "pro");
const koreanMetrics = await textAnalysisService.analyzeKoreanSpecifics("한국어 텍스트");
const qualityScore = await textAnalysisService.calculateQualityScore("텍스트");

// 서버 상태 모니터링
const status = await serverStatusService.getServerStatus();
const metrics = await serverStatusService.getSystemMetrics();

// 통합 분석 (AI 검출 + 텍스트 분석 + 한국어 특화)
const fullResult = await truthlensAPI.analyzeComplete("텍스트", "pro", {
  includeKoreanMetrics: true,
  includeQualityScore: true,
  useCache: true
});
```

### React Query 훅 사용

```typescript
import {
  useFullAnalysisQuery,
  useAIDetectionQuery,
  useTextAnalysisQuery,
  useServerStatusQuery,
  useTextAnalysisComplete
} from '@/shared/api/queries';

function AnalysisComponent() {
  const [text, setText] = useState("");

  // 전체 분석 (추천)
  const { data: fullAnalysis, isLoading, error } = useFullAnalysisQuery(
    text,
    "pro",
    { includeKoreanMetrics: true }
  );

  // 개별 분석들
  const aiQuery = useAIDetectionQuery(text, "pro");
  const metricsQuery = useTextAnalysisQuery(text, "pro");

  // 서버 상태 (자동 갱신)
  const { data: serverStatus } = useServerStatusQuery();

  // 올인원 훅 (AI + 메트릭 + 한국어 + 품질)
  const analysis = useTextAnalysisComplete(text, "pro", {
    enableKorean: true,
    enableQuality: true
  });

  return (
    <div>
      {isLoading && <div>분석 중...</div>}
      {error && <div>오류: {error.message}</div>}
      {fullAnalysis && (
        <div>
          <div>AI 확률: {fullAnalysis.aiDetection.aiDetection.probability}</div>
          <div>문법 점수: {fullAnalysis.textAnalysis.metrics.grammarScore}</div>
          {fullAnalysis.koreanMetrics && (
            <div>조사 일관성: {fullAnalysis.koreanMetrics.particleUsage.consistency}</div>
          )}
        </div>
      )}
    </div>
  );
}
```

### React Hook 형태 사용

```typescript
import { useAIDetection, useTextAnalysis, useServerStatus } from '@/shared/api/services';

function ComponentWithHooks() {
  const aiDetection = useAIDetection();
  const textAnalysis = useTextAnalysis();
  const serverStatus = useServerStatus(true, 30000); // 자동 모니터링, 30초 간격

  const handleAnalyze = async () => {
    try {
      const aiResult = await aiDetection.detectAI("텍스트", "pro");
      const analysisResult = await textAnalysis.analyzeText("텍스트", "pro");

      console.log("AI 검출:", aiResult);
      console.log("텍스트 분석:", analysisResult);
    } catch (error) {
      console.error("분석 실패:", error);
    }
  };

  return (
    <div>
      <button onClick={handleAnalyze} disabled={aiDetection.isLoading}>
        {aiDetection.isLoading ? "분석 중..." : "분석 시작"}
      </button>

      {aiDetection.error && <div>오류: {aiDetection.error}</div>}
      {aiDetection.result && <div>결과: {JSON.stringify(aiDetection.result)}</div>}

      <div>서버 상태: {serverStatus.status?.status}</div>
    </div>
  );
}
```

## ⚙️ 환경 설정

`.env.local` 파일에 다음 환경변수들을 설정하세요:

```bash
# 필수 설정
VITE_API_BASE_URL=http://localhost:3001

# 성능 설정
VITE_API_TIMEOUT=30000
VITE_RETRY_ATTEMPTS=2

# 분석 설정
VITE_MAX_TEXT_LENGTH=50000
VITE_DEFAULT_ANALYSIS_MODE=lite
```

## 🔧 고급 설정

### 재시도 설정 커스터마이징

```typescript
import { APIClient } from '@/shared/api/client';

const customClient = new APIClient(
  'http://localhost:3001/api/v1',
  30000, // 타임아웃
  {
    attempts: 3,
    delay: 2000,
    backoff: 'exponential',
    retryableStatuses: [408, 429, 500, 502, 503, 504]
  }
);
```

### 배치 처리

```typescript
// 여러 텍스트 동시 분석
const texts = ["텍스트1", "텍스트2", "텍스트3"];
const results = await aiDetectionService.detectAITextBatch(texts, "pro");

// 통합 배치 분석
const fullResults = await truthlensAPI.analyzeCompleteBatch(texts, "pro", {
  maxConcurrency: 3,
  useCache: true
});
```

### 캐시 관리

```typescript
import { resultCacheService } from '@/shared/api/services';

// 캐시 조회
const cached = await resultCacheService.getCachedResult(textHash);

// 캐시 통계
const stats = await resultCacheService.getCacheStats();

// 캐시 무효화
await resultCacheService.invalidateCache(textHash);
await resultCacheService.invalidateAllCache();
```

### 서버 모니터링

```typescript
import { serverStatusService } from '@/shared/api/services';

// 실시간 모니터링 시작
serverStatusService.startMonitoring(30000, (status) => {
  console.log("서버 상태 변경:", status);
});

// 개별 프로브 체크
const liveness = await serverStatusService.checkLiveness();
const readiness = await serverStatusService.checkReadiness();
const startup = await serverStatusService.checkStartup();

// 복구 시도
const recovery = await serverStatusService.attemptRecovery();
```

## 🔒 타입 안정성

모든 API 응답과 요청은 TypeScript로 강타입됩니다:

```typescript
interface AIDetectionResult {
  textHash: string;
  aiDetection: {
    probability: number;
    confidence: number;
    modelInfo: {
      name: string;
      version: string;
      accuracy: number;
    };
  };
  segments?: TextSegment[];
  processingTime: number;
  mode: 'lite' | 'pro';
  cached: boolean;
}

interface TextAnalysisResult {
  textHash: string;
  metrics: {
    characterCount: number;
    wordCount: number;
    sentenceCount: number;
    paragraphCount: number;
    readabilityScore: number;
    grammarScore: number;
    structuralScore: number;
  };
  suggestions: ImprovementSuggestion[];
  processingTime: number;
  mode: 'lite' | 'pro';
}
```

## 📊 성능 최적화

- **병렬 처리**: AI 검출과 텍스트 분석을 동시 실행
- **캐싱**: 클라이언트 사이드 + 서버 사이드 캐싱
- **재시도 로직**: 지수 백오프로 네트워크 복구
- **React Query**: 중복 요청 제거, 백그라운드 업데이트
- **배치 처리**: 여러 텍스트 동시 분석

## 🐛 에러 처리

모든 API 클라이언트는 일관된 에러 처리를 제공합니다:

```typescript
try {
  const result = await aiDetectionService.detectAIText(text, "pro");
} catch (error) {
  if (error instanceof Error) {
    switch (true) {
      case error.message.includes('네트워크'):
        // 네트워크 오류 처리
        break;
      case error.message.includes('시간이 초과'):
        // 타임아웃 처리
        break;
      case error.message.includes('500'):
        // 서버 오류 처리
        break;
      default:
        // 기타 오류 처리
        break;
    }
  }
}
```

## 🔄 호환성

기존 코드와의 호환성을 위해 레거시 API도 지원합니다:

```typescript
// 기존 방식 (여전히 작동)
import { analyzeText, healthCheck } from '@/shared/api/analysis';

const result = await analyzeText({
  text: "텍스트",
  mode: "lite"
});

// 새로운 방식 (권장)
import { aiDetectionService } from '@/shared/api/services';

const result = await aiDetectionService.detectAIText("텍스트", "lite");
```

## 📝 개발 가이드

새로운 API 엔드포인트 추가 시:

1. `client.ts`에 기본 메소드 추가
2. `services/` 폴더에 전문화된 서비스 생성
3. `queries.ts`에 React Query 훅 추가
4. 타입 정의 업데이트
5. 테스트 코드 작성

## 🧪 테스트

```bash
# API 클라이언트 테스트
npm test src/shared/api

# 통합 테스트
npm run test:e2e
```

---

**⚠️ 중요**: 이 API 클라이언트는 실제 백엔드 서버와만 통신합니다. Mock이나 가짜 데이터는 사용하지 않으므로 백엔드 서버가 실행 중이어야 정상 작동합니다.