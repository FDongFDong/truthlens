# TruthLens 통합 테스트 및 에러 처리 가이드

## 개요

TruthLens 프론트엔드의 포괄적인 통합 테스트 및 에러 처리 시스템입니다. **Mock를 사용하지 않고** 실제 백엔드와의 통합을 테스트하여 신뢰할 수 있는 검증을 제공합니다.

## 🎯 핵심 특징

### ✅ 실제 통합 테스트
- **Mock 금지**: 실제 백엔드 API와 연동한 진정한 통합 테스트
- **실제 에러 시나리오**: 네트워크 오류, 타임아웃, 서버 에러 등 실제 상황 테스트
- **성능 검증**: 실제 응답 시간, 메모리 사용량, 처리량 측정

### 🛡️ 포괄적 에러 처리
- **지수 백오프 재시도**: 네트워크 불안정성에 대한 스마트한 재시도
- **회로차단기 패턴**: 연속 실패 시 자동 차단 및 복구
- **사용자 친화적 메시지**: 기술적 에러를 이해하기 쉬운 메시지로 변환
- **에러 로깅 및 모니터링**: 체계적인 에러 수집 및 분석

### ⚡ 성능 최적화
- **실시간 성능 모니터링**: Core Web Vitals, API 응답 시간, 메모리 사용량
- **스마트 캐싱**: 요청 중복 제거 및 효율적인 캐시 관리
- **배치 처리**: 여러 요청의 효율적인 일괄 처리
- **요청 우선순위**: 중요한 요청의 우선 처리

## 📁 파일 구조

```
src/
├── shared/
│   ├── api/
│   │   ├── client.ts              # 기본 API 클라이언트 (업그레이드됨)
│   │   ├── enhancedClient.ts      # 향상된 API 클라이언트
│   │   ├── errorHandling.ts       # 포괄적 에러 처리
│   │   ├── enhancedHooks.ts       # 향상된 React Query 훅
│   │   └── hooks.ts              # 기본 React Query 훅
│   └── utils/
│       └── performance.ts         # 성능 모니터링 유틸리티
├── tests/
│   └── integration/
│       ├── api-integration.test.ts           # API 통합 테스트
│       ├── component-integration.test.tsx    # 컴포넌트 통합 테스트
│       ├── performance-integration.test.ts   # 성능 통합 테스트
│       └── chart-performance.test.tsx        # 차트 성능 테스트
└── scripts/
    └── test-integration.sh        # 통합 테스트 실행 스크립트
```

## 🚀 시작하기

### 1. 환경 설정

#### 백엔드 서버 실행
```bash
# 백엔드 서버가 http://localhost:3001에서 실행되어야 함
cd ../backend
npm start
```

#### 환경 변수 설정
```bash
# .env.local 파일 생성
VITE_API_BASE_URL=http://localhost:3001
VITE_TEST_API_URL=http://localhost:3001
VITE_API_TIMEOUT=30000
VITE_RETRY_ATTEMPTS=2
```

### 2. 의존성 설치
```bash
pnpm install
```

### 3. 테스트 실행

#### 빠른 통합 테스트
```bash
pnpm test:integration:quick
```

#### 전체 통합 테스트 (성능 포함)
```bash
pnpm test:integration:performance
```

#### 워치 모드
```bash
pnpm test:integration:watch
```

#### UI 모드
```bash
pnpm test:integration:ui
```

## 📊 테스트 범위

### 1. API 통합 테스트 (`api-integration.test.ts`)

#### 기본 API 클라이언트 테스트
- ✅ 헬스 체크 성공
- ✅ 성능 메트릭 조회
- ✅ 유효한 텍스트 분석 요청
- ✅ 잘못된 요청 에러 처리
- ✅ 대용량 텍스트 처리

#### 향상된 API 클라이언트 테스트
- ✅ 연결 상태 확인
- ✅ 캐시 기능 동작
- ✅ 배치 분석 처리
- ✅ 워밍업 성공

#### 에러 처리 통합 테스트
- ✅ 네트워크 에러 분류
- ✅ 타임아웃 에러 처리
- ✅ 에러 로깅 동작
- ✅ 재시도 로직 동작
- ✅ 회로차단기 동작

#### 성능 및 최적화 테스트
- ✅ 동시 요청 처리 (10개 요청)
- ✅ 메모리 사용량 제한 (10MB 이하)
- ✅ 캐시 효율성 (50% 이상 성능 향상)

### 2. 컴포넌트 통합 테스트 (`component-integration.test.tsx`)

#### AnalyzePage 통합 테스트
- ✅ 텍스트 입력 후 실제 API 호출
- ✅ 잘못된 입력 에러 메시지
- ✅ 네트워크 에러 처리

#### 차트 컴포넌트 통합 테스트
- ✅ AIProbabilityGauge 실제 데이터 렌더링
- ✅ TextSegmentChart 세그먼트 데이터 렌더링
- ✅ 차트 리사이즈 동작

#### AnalysisResults 통합 테스트
- ✅ 분석 결과 표시
- ✅ Pro 모드 추가 기능
- ✅ 개선 제안 표시

#### 에러 처리 통합 테스트
- ✅ API 에러 시 사용자 친화적 메시지
- ✅ 네트워크 연결 실패 시 재시도 옵션

#### 성능 테스트
- ✅ 컴포넌트 렌더링 성능 (100ms 이하)
- ✅ 차트 애니메이션 성능 (5초 이하)
- ✅ 대용량 데이터 처리 성능 (1초 이하)

### 3. 성능 통합 테스트 (`performance-integration.test.ts`)

#### API 응답 시간 성능
- ✅ 단일 분석 요청 (3초 이하)
- ✅ 배치 분석 처리 (10초 이하)
- ✅ 대용량 텍스트 분석 (10초 이하)

#### 동시성 및 부하 테스트
- ✅ 동시 요청 처리 (10개 동시 요청)
- ✅ 요청 큐잉 시스템 효율성

#### 메모리 사용량 및 누수 테스트
- ✅ 메모리 사용량 증가 제한 (50MB 이하)
- ✅ 캐시 메모리 효율성 (5MB 이하)

#### 캐시 성능 및 효율성
- ✅ 캐시 적중률 (80% 이상)
- ✅ 캐시 TTL 동작 확인

#### 에러 처리 성능
- ✅ 에러 발생률 (5% 이하)
- ✅ 재시도 로직 성능

### 4. 차트 성능 테스트 (`chart-performance.test.tsx`)

#### AIProbabilityGauge 성능 테스트
- ✅ 기본 렌더링 (100ms 이하)
- ✅ 애니메이션 성능 (2초 이하)
- ✅ 확률 값 변경 업데이트 (50ms 이하)
- ✅ 반응형 리사이즈 (100ms 이하)

#### TextSegmentChart 성능 테스트
- ✅ 소량 데이터 렌더링 (100ms 이하)
- ✅ 대용량 데이터 렌더링 (1초 이하, 500개 세그먼트)
- ✅ 세그먼트 클릭 상호작용 (50ms 이하)
- ✅ 세그먼트 호버 성능 (50ms 이하)

#### 메모리 누수 및 정리 테스트
- ✅ 차트 언마운트 시 메모리 회수 (50% 이상)
- ✅ 이벤트 리스너 정리

#### 반응형 성능 테스트
- ✅ 다양한 화면 크기 성능 일관성
- ✅ 성능 편차 제한 (3배 이하)

#### 접근성 성능 테스트
- ✅ 스크린 리더 지원 성능 영향 (20% 이하)

## 🛠️ 에러 처리 시스템

### 에러 분류

#### ErrorType 열거형
```typescript
enum ErrorType {
  NETWORK = 'NETWORK',        // 네트워크 연결 오류
  TIMEOUT = 'TIMEOUT',        // 요청 시간 초과
  SERVER = 'SERVER',          // 서버 내부 오류
  CLIENT = 'CLIENT',          // 클라이언트 요청 오류
  VALIDATION = 'VALIDATION',  // 데이터 검증 오류
  RATE_LIMIT = 'RATE_LIMIT', // 요청 제한 초과
  UNKNOWN = 'UNKNOWN'         // 알 수 없는 오류
}
```

### 재시도 로직

#### 지수 백오프 설정
```typescript
const defaultRetryConfig = {
  maxAttempts: 3,           // 최대 재시도 횟수
  baseDelay: 1000,          // 기본 지연 시간 (1초)
  maxDelay: 30000,          // 최대 지연 시간 (30초)
  backoffMultiplier: 2,     // 지수 증가 배수
  jitter: true,             // 지터 추가 (±25%)
  retryCondition: (error) => error.retryable  // 재시도 조건
};
```

#### 재시도 가능한 에러
- **NETWORK**: 네트워크 연결 오류
- **TIMEOUT**: 요청 시간 초과
- **SERVER**: 5xx 서버 오류, 429 Rate Limit
- **RATE_LIMIT**: 요청 제한 초과

### 회로차단기 패턴

#### 설정
```typescript
const circuitBreaker = new CircuitBreaker(
  5,      // 실패 임계값 (5번 연속 실패)
  60000,  // 타임아웃 (1분)
  10000   // 모니터링 주기 (10초)
);
```

#### 상태 전환
1. **CLOSED**: 정상 동작
2. **OPEN**: 연속 실패로 차단됨
3. **HALF_OPEN**: 복구 시도 중

### 사용자 친화적 메시지

#### 에러 타입별 메시지
- **NETWORK**: "네트워크 연결을 확인해주세요"
- **TIMEOUT**: "요청 시간이 초과되었습니다. 다시 시도해주세요"
- **SERVER**: "서버에 일시적인 문제가 발생했습니다"
- **VALIDATION**: "입력 데이터를 확인해주세요"
- **RATE_LIMIT**: "요청이 너무 많습니다. 잠시 후 다시 시도해주세요"

## ⚡ 성능 최적화

### API 요청 최적화

#### 요청 중복 제거
```typescript
// 동일한 요청을 캐시하여 중복 제거
const cacheKey = generateCacheKey(method, endpoint, data);
if (cache.has(cacheKey)) {
  return cache.get(cacheKey);
}
```

#### 요청 우선순위
```typescript
interface RequestOptions {
  priority: 'low' | 'normal' | 'high';  // 요청 우선순위
}

// 높은 우선순위 요청이 먼저 처리됨
this.requestQueue.sort((a, b) => b.priority - a.priority);
```

#### 배치 처리
```typescript
// 여러 분석 요청을 배치로 처리
const results = await enhancedApiClient.analyzeBatch(requests);
```

### 차트 렌더링 최적화

#### 가상화 (Virtualization)
```typescript
<TextSegmentChart
  segments={largeData}
  virtualizing={true}  // 대용량 데이터 가상화
/>
```

#### 지연 로딩 (Lazy Loading)
```typescript
const LazyChart = lazy(() => import('./Chart'));

<Suspense fallback={<ChartSkeleton />}>
  <LazyChart data={data} />
</Suspense>
```

#### 메모화 (Memoization)
```typescript
const MemoizedChart = memo(Chart, (prevProps, nextProps) => {
  return prevProps.data === nextProps.data;
});
```

### 메모리 최적화

#### 자동 캐시 정리
```typescript
// 30초마다 만료된 캐시 정리
setInterval(() => {
  this.cleanupCache();
}, 30000);
```

#### 이벤트 리스너 정리
```typescript
useEffect(() => {
  const handler = () => { /* ... */ };
  window.addEventListener('resize', handler);

  return () => {
    window.removeEventListener('resize', handler);
  };
}, []);
```

## 📈 성능 모니터링

### Core Web Vitals

#### 실시간 모니터링
```typescript
const vitals = performanceMonitor.getCoreWebVitals();
console.log('LCP:', vitals.lcp);  // Largest Contentful Paint
console.log('FID:', vitals.fid);  // First Input Delay
console.log('CLS:', vitals.cls);  // Cumulative Layout Shift
```

#### 임계값
- **LCP**: < 2.5초 (좋음), < 4초 (개선 필요)
- **FID**: < 100ms (좋음), < 300ms (개선 필요)
- **CLS**: < 0.1 (좋음), < 0.25 (개선 필요)

### API 성능 메트릭

#### 응답 시간 모니터링
```typescript
// API 요청 시간 자동 측정
const duration = performance.now() - startTime;
performanceMonitor.addMetric({
  name: 'api_request_duration',
  value: duration,
  category: 'api'
});
```

#### 임계값
- **단일 요청**: < 3초
- **배치 요청**: < 10초
- **대용량 처리**: < 30초

### 메모리 사용량 모니터링

#### 자동 수집
```typescript
// 5초마다 메모리 사용량 수집
setInterval(() => {
  const memory = performance.memory;
  performanceMonitor.addMetric({
    name: 'memory_usage',
    value: memory.usedJSHeapSize,
    category: 'memory'
  });
}, 5000);
```

#### 임계값
- **일반 사용**: < 100MB
- **대용량 처리**: < 500MB
- **메모리 누수 경고**: > 90% 사용률

## 🔧 설정 및 사용법

### 환경 변수

```bash
# API 설정
VITE_API_BASE_URL=http://localhost:3001
VITE_TEST_API_URL=http://localhost:3001
VITE_API_TIMEOUT=30000
VITE_RETRY_ATTEMPTS=2

# 성능 설정
VITE_PERFORMANCE_MONITORING=true
VITE_ERROR_LOGGING=true
```

### API 클라이언트 사용

#### 기본 사용법
```typescript
import { enhancedApiClient } from '@/shared/api/enhancedClient';

// 단일 분석
const result = await enhancedApiClient.analyzeText({
  text: 'analyze this text',
  mode: 'lite'
});

// 배치 분석
const results = await enhancedApiClient.analyzeBatch([
  { text: 'text 1', mode: 'lite' },
  { text: 'text 2', mode: 'pro' }
]);
```

#### 고급 옵션
```typescript
const result = await enhancedApiClient.analyzeText(request, {
  priority: 'high',           // 높은 우선순위
  timeout: 30000,            // 30초 타임아웃
  retry: {                   // 커스텀 재시도 설정
    maxAttempts: 2,
    baseDelay: 2000
  },
  skipCache: false           // 캐시 사용
});
```

### React Query 훅 사용

#### 향상된 훅
```typescript
import { useEnhancedAnalyzeText } from '@/shared/api/enhancedHooks';

const AnalyzeComponent = () => {
  const analyzeText = useEnhancedAnalyzeText({
    enableRetry: true,              // 자동 재시도
    enablePerformanceMonitoring: true,  // 성능 모니터링
    showErrorToast: true,           // 에러 토스트
    showSuccessToast: true,         // 성공 토스트
    priority: 'high'               // 요청 우선순위
  });

  const handleAnalyze = () => {
    analyzeText.mutate({
      text: inputText,
      mode: 'lite'
    });
  };

  return (
    <button
      onClick={handleAnalyze}
      disabled={analyzeText.isPending}
    >
      {analyzeText.isPending ? '분석 중...' : '분석 시작'}
    </button>
  );
};
```

#### 에러 복구
```typescript
import { useErrorRecovery } from '@/shared/api/enhancedHooks';

const { attemptRecovery, recoveryAttempts } = useErrorRecovery();

// 에러 발생 시 자동 복구 시도
if (error instanceof TruthLensError) {
  const recovered = await attemptRecovery(error);
  if (recovered) {
    console.log('에러가 복구되었습니다');
  }
}
```

### 성능 모니터링 사용

#### 실시간 모니터링
```typescript
import { globalPerformanceMonitor } from '@/shared/utils/performance';

// 성능 알림 리스너
window.addEventListener('performance-alert', (event) => {
  const { level, metrics } = event.detail;
  console.warn(`성능 경고 (${level}):`, metrics);
});

// 메트릭 수동 추가
globalPerformanceMonitor.addMetric({
  name: 'custom_operation',
  value: 1500,
  unit: 'ms',
  timestamp: Date.now(),
  category: 'user',
  severity: 'info'
});
```

#### 성능 요약 조회
```typescript
const summary = globalPerformanceMonitor.getPerformanceSummary();

console.log('전체 성능:', summary.overall);
console.log('Core Web Vitals:', summary.coreWebVitals);
console.log('권장사항:', summary.recommendations);
```

## 📝 테스트 실행 가이드

### 1. 전체 테스트 스위트

```bash
# 모든 테스트 실행 (단위 + 통합 + E2E)
pnpm test:all

# 통합 테스트만 실행
pnpm test:integration

# 빠른 통합 테스트 (기본 API + 컴포넌트)
pnpm test:integration:quick

# 성능 테스트 포함 전체 통합 테스트
pnpm test:integration:performance
```

### 2. 특정 테스트 실행

```bash
# API 통합 테스트만
pnpm vitest run src/tests/integration/api-integration.test.ts

# 컴포넌트 통합 테스트만
pnpm vitest run src/tests/integration/component-integration.test.tsx

# 성능 테스트만
pnpm vitest run src/tests/integration/performance-integration.test.ts

# 차트 성능 테스트만
pnpm vitest run src/tests/integration/chart-performance.test.tsx
```

### 3. 개발 모드

```bash
# 워치 모드 (파일 변경 시 자동 재실행)
pnpm test:integration:watch

# UI 모드 (브라우저에서 테스트 결과 확인)
pnpm test:integration:ui

# 커버리지 포함
pnpm test:coverage:integration
```

## 📊 테스트 결과 분석

### 테스트 리포트 위치

```
test-results/
├── integration-basic.json         # 기본 통합 테스트 결과
├── integration-component.json     # 컴포넌트 통합 테스트 결과
├── performance-integration.json   # 성능 테스트 결과
├── performance-chart-performance.json  # 차트 성능 테스트 결과
├── integration-full.json         # 전체 통합 테스트 결과
├── integration-report.html       # HTML 리포트
└── integration-summary.md        # 테스트 요약
```

### 커버리지 리포트

```
coverage/
├── index.html              # 커버리지 HTML 리포트
├── coverage-summary.json   # 커버리지 요약
└── lcov.info              # LCOV 형식 리포트
```

### 성능 메트릭

#### API 성능
- 응답 시간: 평균, 최소, 최대
- 처리량: 초당 요청 수
- 에러율: 실패한 요청 비율
- 캐시 적중률: 캐시에서 처리된 요청 비율

#### 렌더링 성능
- 렌더링 시간: 컴포넌트 마운트 시간
- 애니메이션 성능: 애니메이션 완료 시간
- 상호작용 응답성: 클릭/호버 응답 시간
- 메모리 사용량: 컴포넌트별 메모리 소비

#### Core Web Vitals
- LCP (Largest Contentful Paint): 최대 콘텐츠 렌더링
- FID (First Input Delay): 첫 입력 지연
- CLS (Cumulative Layout Shift): 누적 레이아웃 변화

## 🐛 문제 해결

### 일반적인 문제들

#### 백엔드 서버 연결 실패
```bash
Error: 백엔드 서버에 연결할 수 없습니다: http://localhost:3001
```

**해결책:**
1. 백엔드 서버가 실행 중인지 확인
2. 포트 번호가 올바른지 확인
3. 방화벽 설정 확인
4. `VITE_API_BASE_URL` 환경 변수 확인

#### 테스트 타임아웃
```bash
Error: Test timed out in 60000ms
```

**해결책:**
1. `TEST_TIMEOUT` 환경 변수 증가
2. 네트워크 연결 상태 확인
3. 백엔드 서버 성능 확인
4. 대용량 데이터 테스트 시 타임아웃 개별 설정

#### 메모리 부족
```bash
Error: JavaScript heap out of memory
```

**해결책:**
1. Node.js 메모리 제한 증가: `--max-old-space-size=4096`
2. 테스트 간 메모리 정리 확인
3. 대용량 데이터 테스트 분할
4. 가비지 컬렉션 강제 실행

#### 포트 충돌
```bash
Error: Port 5173 is already in use
```

**해결책:**
1. 다른 포트 사용: `FRONTEND_PORT=5174`
2. 실행 중인 프로세스 종료
3. `lsof -i :5173`으로 포트 사용 확인

### 성능 문제 디버깅

#### 느린 API 응답
1. 네트워크 탭에서 요청 시간 확인
2. 백엔드 로그 확인
3. 데이터베이스 쿼리 최적화
4. 캐싱 전략 검토

#### 차트 렌더링 느림
1. 데이터 크기 확인 (가상화 고려)
2. 브라우저 개발자 도구에서 Performance 탭 사용
3. 메모화 적용 여부 확인
4. 애니메이션 최적화

#### 메모리 누수
1. Chrome DevTools Memory 탭 사용
2. 컴포넌트 언마운트 시 이벤트 리스너 정리 확인
3. 타이머/인터벌 정리 확인
4. React DevTools Profiler 사용

## 🔮 향후 개선 계획

### 1. 테스트 확장
- [ ] 모바일 기기 테스트 추가
- [ ] 다양한 브라우저 호환성 테스트
- [ ] 네트워크 속도별 성능 테스트
- [ ] 접근성 자동화 테스트 강화

### 2. 성능 최적화
- [ ] 서비스 워커 기반 캐싱
- [ ] WebAssembly 활용 고려
- [ ] CDN 통합 및 최적화
- [ ] Progressive Web App 기능

### 3. 모니터링 강화
- [ ] 실시간 성능 대시보드
- [ ] 에러 알림 시스템 연동
- [ ] 사용자 행동 분석 통합
- [ ] A/B 테스트 프레임워크

### 4. 개발자 경험 개선
- [ ] 테스트 데이터 생성기 개선
- [ ] 시각적 회귀 테스트 도구
- [ ] 성능 벤치마크 자동화
- [ ] 테스트 결과 슬랙 알림

## 📚 참고 자료

### 문서
- [Vitest 공식 문서](https://vitest.dev/)
- [Testing Library 가이드](https://testing-library.com/)
- [React Query 테스팅](https://tanstack.com/query/latest/docs/react/guides/testing)
- [Web Vitals 가이드](https://web.dev/vitals/)

### 모범 사례
- [통합 테스트 모범 사례](https://kentcdodds.com/blog/integration-tests)
- [에러 처리 패턴](https://blog.bitsrc.io/error-handling-patterns-in-react-f8b3dbd00fc3)
- [성능 최적화 가이드](https://react.dev/learn/render-and-commit)
- [접근성 테스팅](https://web.dev/accessibility-testing/)

---

## 📞 지원

문제가 발생하거나 개선 제안이 있으시면:

1. **GitHub Issues**: 버그 리포트 및 기능 요청
2. **토론**: 아키텍처 및 설계 논의
3. **위키**: 상세한 문서 및 가이드
4. **슬랙**: 실시간 지원 및 질의응답

**Happy Testing! 🎉**