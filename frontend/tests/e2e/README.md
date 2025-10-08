# TruthLens E2E 테스트 가이드

## 개요

TruthLens 프론트엔드를 위한 **실제 환경 E2E 테스트 스위트**입니다. Mock을 사용하지 않고 실제 백엔드 서버와 통신하여 진정한 end-to-end 테스트를 수행합니다.

## 핵심 특징

- ✅ **No Mock Policy**: 실제 백엔드 서버와의 진짜 통신만 테스트
- 🌐 **실제 네트워크 조건**: 3G, 4G, WiFi, 오프라인 등 다양한 네트워크 환경 시뮬레이션
- 📱 **크로스 브라우저**: Chrome, Firefox, Safari(WebKit) 환경별 검증
- ♿ **접근성 준수**: WCAG 2.1 AA 표준 완전 준수 검증
- ⚡ **실제 성능 측정**: Core Web Vitals 및 실제 사용자 경험 메트릭
- 🔄 **CI/CD 통합**: GitHub Actions, GitLab CI 등 CI/CD 파이프라인 최적화

## 테스트 파일 구조

```
tests/e2e/
├── 01-real-backend-integration.spec.ts     # 실제 백엔드 통합 테스트
├── 02-cross-browser-real-scenarios.spec.ts # 크로스 브라우저 실제 시나리오
├── 03-real-network-conditions.spec.ts      # 실제 네트워크 조건 테스트
├── 04-real-accessibility-compliance.spec.ts # 실제 접근성 준수 검증
├── 05-performance-real-world.spec.ts       # 실제 환경 성능 측정
├── 06-ci-cd-integration.spec.ts           # CI/CD 파이프라인 통합
└── utils/
    ├── real-backend-helpers.ts             # 실제 백엔드 통신 헬퍼
    └── performance-monitoring.ts           # 실제 성능 모니터링 유틸
```

## 테스트 실행

### 기본 실행

```bash
# 모든 E2E 테스트 실행
pnpm test:e2e

# 특정 테스트 파일 실행
npx playwright test 01-real-backend-integration.spec.ts

# UI 모드로 실행 (디버깅용)
npx playwright test --ui
```

### 환경별 실행

```bash
# 개발 환경 (로컬 서버)
TEST_ENV=development pnpm test:e2e

# 스테이징 환경
TEST_ENV=staging STAGING_URL=https://staging.truthlens.ai pnpm test:e2e

# 프로덕션 스모크 테스트
TEST_ENV=production PRODUCTION_URL=https://truthlens.ai pnpm test:e2e
```

### 브라우저별 실행

```bash
# Chrome만
npx playwright test --project=chromium

# Firefox만
npx playwright test --project=firefox

# Safari(WebKit)만
npx playwright test --project=webkit

# 모바일 환경
npx playwright test --project="Mobile Chrome"
```

### 특화 테스트 실행

```bash
# 성능 테스트만
npx playwright test 05-performance-real-world.spec.ts

# 접근성 테스트만
npx playwright test 04-real-accessibility-compliance.spec.ts

# 네트워크 조건 테스트만
npx playwright test 03-real-network-conditions.spec.ts
```

## 필수 전제 조건

### 1. 백엔드 서버 실행

**로컬 개발 환경:**
```bash
cd ../backend
npm run dev
# 또는
pnpm dev

# 백엔드가 http://localhost:8000에서 실행되어야 함
```

**헬스체크 확인:**
```bash
curl http://localhost:8000/api/health
# 응답: {"status": "healthy"}
```

### 2. 환경 변수 설정

`.env.test` 파일 생성:
```env
# 백엔드 서버 URL
BACKEND_URL=http://localhost:8000

# 프론트엔드 서버 URL
FRONTEND_URL=http://localhost:3000

# 테스트 환경
TEST_ENV=development

# CI 설정 (CI 환경에서 자동 설정)
CI=false
```

### 3. 브라우저 설치

```bash
# Playwright 브라우저 설치
npx playwright install

# 특정 브라우저만 설치
npx playwright install chromium firefox webkit
```

## 테스트 카테고리 상세

### 1. 실제 백엔드 통합 테스트 (`01-real-backend-integration.spec.ts`)

**목적**: 실제 백엔드 API와의 완전한 통신 검증

**테스트 범위**:
- ✅ 실제 AI 모델 API 호출 (Lite/Pro 모드)
- ✅ 실제 네트워크 응답 시간 측정
- ✅ 실제 에러 처리 (네트워크 장애, 서버 오류)
- ✅ 다양한 텍스트 타입별 분석 결과 검증
- ✅ 대용량 텍스트 처리 성능

**실행 예시**:
```bash
# 백엔드 연결 상태 확인 후 테스트 실행
npx playwright test 01-real-backend-integration.spec.ts --headed
```

### 2. 크로스 브라우저 실제 시나리오 (`02-cross-browser-real-scenarios.spec.ts`)

**목적**: 주요 브라우저에서의 실제 사용자 시나리오 검증

**테스트 범위**:
- 🌐 Chrome, Firefox, Safari 브라우저별 성능 차이
- 📱 모바일 브라우저 호환성 (iOS Safari, Android Chrome)
- 🎨 렌더링 엔진별 UI 일관성
- ⚡ 브라우저별 JavaScript 엔진 성능

**성능 기준**:
- Chrome: Lite ≤3초, Pro ≤8초
- Firefox: Lite ≤4초, Pro ≤10초
- Safari: Lite ≤3.5초, Pro ≤9초

### 3. 실제 네트워크 조건 테스트 (`03-real-network-conditions.spec.ts`)

**목적**: 다양한 실제 네트워크 환경에서의 사용자 경험 검증

**네트워크 조건**:
- 📶 **3G**: 1.5Mbps 다운로드, 750Kbps 업로드, 300ms 지연
- 📶 **4G**: 4Mbps 다운로드, 3Mbps 업로드, 150ms 지연
- 🚀 **WiFi**: 50Mbps 다운로드, 50Mbps 업로드, 20ms 지연
- 🐌 **Slow 3G**: 500Kbps, 2초 지연
- 📴 **오프라인**: 완전한 네트워크 차단

**테스트 시나리오**:
- 네트워크 속도별 분석 성능 차이
- 연결 중단 및 복구 시나리오
- 오프라인 모드 기능 (가능한 경우)
- 느린 네트워크에서의 사용자 경험

### 4. 실제 접근성 준수 검증 (`04-real-accessibility-compliance.spec.ts`)

**목적**: WCAG 2.1 AA 표준 완전 준수 검증

**검증 항목**:
- ♿ **키보드 내비게이션**: Tab 순서, 포커스 관리, 단축키
- 👁️ **스크린 리더 호환성**: ARIA 라벨, 라이브 리전, 시맨틱 마크업
- 🎨 **시각적 접근성**: 색상 대비, 고대비 모드, 확대/축소 지원
- 🧠 **인지적 접근성**: 명확한 에러 메시지, 일관된 내비게이션

**도구 통합**:
- **axe-core**: 자동 접근성 검사
- **실제 키보드 조작**: 마우스 없이 전체 플로우 완주
- **스크린 리더 시뮬레이션**: NVDA, JAWS 호환성

### 5. 실제 환경 성능 측정 (`05-performance-real-world.spec.ts`)

**목적**: 실제 사용자 환경에서의 성능 메트릭 측정

**Core Web Vitals**:
- 🎯 **LCP** (Largest Contentful Paint): ≤2.5초
- ⚡ **FID** (First Input Delay): ≤100ms
- 📐 **CLS** (Cumulative Layout Shift): ≤0.1

**추가 메트릭**:
- 🎨 **FCP** (First Contentful Paint): ≤1.8초
- 🎮 **TTI** (Time to Interactive): ≤3.8초
- 🚫 **TBT** (Total Blocking Time): ≤300ms

**성능 테스트**:
- 텍스트 크기별 분석 성능
- 메모리 사용량 및 누수 모니터링
- CPU 사용률 및 스레드 블로킹
- 네트워크 효율성 분석

### 6. CI/CD 파이프라인 통합 (`06-ci-cd-integration.spec.ts`)

**목적**: CI/CD 환경에서 안정적으로 실행되는 테스트

**CI 환경 지원**:
- 🚀 **GitHub Actions**
- 🦊 **GitLab CI**
- 🔧 **Jenkins**
- ⭕ **Circle CI**

**CI 최적화**:
- 안정성 우선의 테스트 시나리오
- 실패 복구 및 재시도 로직
- 성능 기준선 및 회귀 검사
- 아티팩트 수집 및 리포팅

## 헬퍼 유틸리티

### `real-backend-helpers.ts`

실제 백엔드 서버와의 통신을 위한 유틸리티:

```typescript
// 백엔드 헬스체크
await checkBackendHealth(request, 'http://localhost:8000');

// 실제 분석 API 호출
const result = await callAnalysisAPI(request, baseURL, text, 'lite');

// 페이지에서 실제 분석 수행
const metrics = await performRealAnalysis(page, text, 'pro');

// 부하 테스트
const loadResults = await performLoadTest(request, baseURL, 5, 20);
```

### `performance-monitoring.ts`

실제 성능 모니터링 유틸리티:

```typescript
// Core Web Vitals 측정
const webVitals = await measureCoreWebVitals(page);

// 종합 성능 리포트
const report = await generatePerformanceReport(page);

// 성능 모니터링 세션
const endSession = await startPerformanceMonitoring(page);
const finalReport = await endSession();
```

## 테스트 데이터

### 실제 텍스트 샘플

다양한 AI 작성 확률을 가진 실제 테스트 데이터:

- **Human-like**: 자연스러운 인간 작성 스타일 (AI 확률 0-30%)
- **AI-like**: AI가 생성할 법한 형식적 텍스트 (AI 확률 70-100%)
- **Mixed**: 혼합된 스타일의 텍스트 (AI 확률 30-70%)

### 다국어 지원

- 🇰🇷 **한국어**: 한국어 특화 표현 및 문법 패턴
- 🇺🇸 **영어**: 영어 자연 표현 및 관용구

## 성능 벤치마크

### 목표 성능 지표

| 메트릭 | 목표 | 허용 범위 | 측정 방법 |
|--------|------|-----------|----------|
| 페이지 로드 | ≤2초 | ≤3초 | Navigation Timing API |
| Lite 모드 분석 | ≤3초 | ≤5초 | 실제 API 응답 시간 |
| Pro 모드 분석 | ≤8초 | ≤12초 | 실제 API 응답 시간 |
| LCP | ≤2.5초 | ≤4초 | Performance Observer |
| FID | ≤100ms | ≤300ms | Performance Observer |
| CLS | ≤0.1 | ≤0.25 | Performance Observer |

### 네트워크별 성능 기준

| 네트워크 | Lite 모드 | Pro 모드 | 허용 지연 |
|----------|-----------|----------|-----------|
| WiFi | ≤2초 | ≤6초 | 최고 성능 |
| 4G | ≤3초 | ≤8초 | 표준 성능 |
| 3G | ≤5초 | ≤12초 | 저속 네트워크 |

## 디버깅 및 문제 해결

### 일반적인 문제

**1. 백엔드 서버 연결 실패**
```bash
# 백엔드 서버 상태 확인
curl http://localhost:8000/api/health

# 백엔드 서버 재시작
cd ../backend && npm run dev
```

**2. 브라우저 설치 문제**
```bash
# 브라우저 강제 재설치
npx playwright install --force
```

**3. 테스트 타임아웃**
```bash
# 타임아웃 증가해서 실행
npx playwright test --timeout=60000
```

### 디버깅 모드

```bash
# UI 모드로 디버깅
npx playwright test --ui

# 헤드풀 모드 (브라우저 화면 보기)
npx playwright test --headed

# 디버그 모드 (단계별 실행)
npx playwright test --debug

# 특정 테스트만 디버깅
npx playwright test 01-real-backend-integration.spec.ts --debug
```

### 로그 및 아티팩트

테스트 실행 후 다음 위치에 결과물 생성:

```
test-results/
├── playwright-artifacts/     # 스크린샷, 비디오
├── playwright-results.json   # 테스트 결과 JSON
├── junit.xml                # JUnit 형식 결과
└── performance-reports/      # 성능 리포트
```

## CI/CD 통합 가이드

### GitHub Actions 설정

`.github/workflows/e2e-tests.yml`:
```yaml
name: E2E Tests

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  e2e-tests:
    runs-on: ubuntu-latest

    steps:
    - uses: actions/checkout@v4

    - name: Setup Node.js
      uses: actions/setup-node@v4
      with:
        node-version: '20'
        cache: 'pnpm'

    - name: Install dependencies
      run: pnpm install

    - name: Install Playwright browsers
      run: npx playwright install --with-deps

    - name: Start backend server
      run: |
        cd backend
        npm run dev &
        sleep 10

    - name: Run E2E tests
      run: pnpm test:e2e
      env:
        CI: true
        TEST_ENV: staging

    - name: Upload test results
      if: always()
      uses: actions/upload-artifact@v4
      with:
        name: playwright-report
        path: test-results/
```

### 환경별 설정

**개발 환경 (.env.development)**:
```env
BACKEND_URL=http://localhost:8000
FRONTEND_URL=http://localhost:3000
TEST_ENV=development
```

**스테이징 환경 (.env.staging)**:
```env
BACKEND_URL=https://api-staging.truthlens.ai
FRONTEND_URL=https://staging.truthlens.ai
TEST_ENV=staging
```

## 기여 가이드

### 새로운 테스트 추가

1. **파일 명명 규칙**: `nn-descriptive-name.spec.ts`
2. **실제 백엔드 사용**: Mock 금지, 실제 API 호출만
3. **성능 측정**: 모든 테스트에서 응답 시간 기록
4. **에러 처리**: 실제 네트워크 에러 시나리오 포함
5. **브라우저 호환성**: 주요 브라우저에서 동작 확인

### 코드 스타일

```typescript
// ✅ 좋은 예: 실제 백엔드 통신
await page.locator('[data-testid="analyze-button"]').click();
await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 10000 });

// ❌ 나쁜 예: Mock 사용
await page.route('/api/analyze', route => route.fulfill({ ... }));
```

### 성능 고려사항

- 모든 테스트에서 응답 시간 측정 및 로깅
- 메모리 사용량 모니터링
- 네트워크 요청 수 최소화
- CI 환경에서 안정적인 실행

## 라이센스

MIT License - 자세한 내용은 [LICENSE](../../LICENSE) 파일 참조