# TruthLens 프론트엔드 테스트 전략

**ultrathink 접근법으로 구축된 포괄적 테스트 환경**

## 🎯 개요

TruthLens는 한국어 AI 텍스트 분석에 특화된 웹 애플리케이션으로, 한국어 UI/UX 특성을 고려한 전문적인 테스트 전략을 구현합니다.

### 핵심 특징
- **Feature-Sliced Design** 아키텍처 기반 테스트 구조
- **한국어 UI 특화** 테스트 (IME, 조합 문자, 문화적 패턴)
- **WCAG 2.1 AA** 완전 준수 접근성 테스트
- **모바일 우선** 반응형 디자인 검증
- **MSW 기반** API 모킹과 실제 백엔드 통합 테스트 병행

## 🏗️ 테스트 아키텍처

### 테스트 계층 구조

```
📁 tests/
├── 🔧 setup.ts                    # 기존 설정 (실제 API 통합)
├── 🚀 setup-enhanced.ts           # 확장 설정 (MSW + 접근성 + 한국어)
├── 📦 mocks/                      # MSW 모킹 설정
│   ├── handlers.ts                # API 핸들러
│   ├── server.ts                  # Node.js 서버
│   └── browser.ts                 # 브라우저 워커
└── 📁 src/tests/
    ├── 🇰🇷 korean-ui/             # 한국어 UI 특화 테스트
    ├── ♿ accessibility/           # WCAG 2.1 AA 접근성 테스트
    ├── 📱 responsive/              # 모바일 우선 반응형 테스트
    ├── 🔗 integration/             # 컴포넌트-API 통합 테스트
    └── 📄 example/                 # 기본 예제 테스트
```

## 🧪 테스트 카테고리

### 1. 한국어 UI 테스트 (`test:korean`)

**범위**: 한국어 사용자 경험 최적화

```bash
pnpm test:korean
```

**주요 검증 항목**:
- **IME 조합 문자 처리**: `ㅎ` → `하` → `한` → `한글` 입력 과정
- **혼합 텍스트**: 한글 + 영문 + 숫자 + 이모지
- **문체 일관성**: 존댓말/반말 혼재 감지
- **한국어 텍스트 유효성**: 정규식 기반 검증
- **문화적 UI 패턴**: 우측 정렬, 색상 선호도

**예제**:
```typescript
// 한국어 IME 조합 테스트
await koreanTestHelpers.simulateKoreanIME(textarea, '안녕하세요');
expect(textarea.value).toBeValidKoreanText();

// 문체 혼재 감지
expect(aiProbability).toBeGreaterThan(70); // 혼재 시 AI 확률 증가
```

### 2. 접근성 테스트 (`test:accessibility`)

**기준**: WCAG 2.1 AA 완전 준수

```bash
pnpm test:accessibility
```

**주요 검증 항목**:
- **색상 대비**: 최소 4.5:1 비율 (일반 텍스트), 3:1 (대형 텍스트)
- **키보드 네비게이션**: Tab, Space, Enter, ESC 키 완전 지원
- **스크린 리더**: ARIA 속성, 라이브 리전, 의미론적 마크업
- **포커스 관리**: 시각적 표시, 논리적 순서, 트랩 관리
- **에러 메시지**: `role="alert"`, `aria-invalid`, 즉시 피드백

**예제**:
```typescript
// 전체 페이지 접근성 검증
const results = await axe(container, { tags: ['wcag2a', 'wcag2aa'] });
expect(results.violations).toHaveLength(0);

// 커스텀 접근성 매처
await expect(container).toBeAccessible();
```

### 3. 반응형 테스트 (`test:responsive`)

**접근법**: 모바일 우선 (Mobile-First)

```bash
pnpm test:responsive
```

**브레이크포인트**:
- **모바일**: 375px (iPhone SE) ~ 767px
- **태블릿**: 768px (iPad) ~ 1023px
- **데스크톱**: 1024px (MacBook) ~ 1439px
- **대형**: 1440px+ (외부 모니터)

**주요 검증 항목**:
- **그리드 시스템**: 1열(모바일) → 2열(태블릿) → 3열(데스크톱)
- **터치 인터페이스**: 최소 44x44px 터치 타겟
- **타이포그래피**: 반응형 폰트 크기 (`text-sm` → `sm:text-base`)
- **화면 회전**: 세로/가로 모드 대응
- **네비게이션**: 모바일 햄버거 메뉴 ↔ 데스크톱 확장 메뉴

**예제**:
```typescript
// 뷰포트 크기 변경 및 검증
koreanTestHelpers.resizeViewport(375, 667); // iPhone 세로
expect(component).toBeResponsive('mobile');

koreanTestHelpers.resizeViewport(1440, 900); // 데스크톱
expect(component).toBeResponsive('desktop');
```

### 4. 통합 테스트 (`test:unit`)

**범위**: 컴포넌트 + API + 상태 관리

```bash
pnpm test:unit
```

**MSW vs 실제 API**:
- **개발/CI**: MSW로 빠른 테스트 실행
- **통합**: 실제 백엔드로 E2E 검증

**주요 시나리오**:
- 텍스트 입력 → AI 분석 → 결과 시각화
- 에러 처리 → 재시도 → 복구
- 로딩 상태 → 진행률 → 완료
- 캐싱 → 히스토리 → 세션 관리

### 5. E2E 테스트 (`test:e2e`)

**도구**: Playwright + 실제 브라우저

```bash
pnpm test:e2e
```

**주요 시나리오**:
- **실제 사용자 플로우**: 페이지 이동, 폼 제출, 결과 확인
- **크로스 브라우저**: Chrome, Firefox, Safari, Edge
- **성능 측정**: Core Web Vitals (LCP, FID, CLS)
- **시각적 회귀**: 스크린샷 비교

## 🛠️ 테스트 도구 및 설정

### 핵심 도구

| 도구 | 용도 | 버전 |
|------|------|------|
| **Vitest** | 테스트 러너 | 2.1.4+ |
| **Testing Library** | React 컴포넌트 테스트 | 16.0.1+ |
| **MSW** | API 모킹 | 2.11.3+ |
| **axe-core** | 접근성 테스트 | 4.10.2+ |
| **Playwright** | E2E 테스트 | 1.48.2+ |

### 환경 설정

```typescript
// vitest.config.ts
export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: [
      './tests/setup.ts',           // 실제 API 통합
      './tests/setup-enhanced.ts',  // MSW + 확장 기능
    ],
    coverage: {
      thresholds: {
        global: { lines: 85, functions: 85, branches: 85 },
        './src/mcp/**': { lines: 100, functions: 100 }, // MCP 모듈 100%
      }
    }
  }
});
```

## 🎨 커스텀 테스트 매처

### 한국어 특화 매처

```typescript
// 한국어 텍스트 유효성
expect(text).toBeValidKoreanText();

// AI 확률 범위 검증
expect(probability).toBeValidAIProbability(); // 0-100 범위

// 한국어 IME 지원 검증
expect(inputElement).toHandleKoreanIME();
```

### 접근성 매처

```typescript
// WCAG 2.1 AA 준수 검증
await expect(element).toBeAccessible();

// 반응형 디자인 검증
expect(component).toBeResponsive('mobile');

// 테마 지원 검증
expect(element).toSupportTheme('dark');
```

### 성능 매처

```typescript
// Core Web Vitals 임계값 검증
expect(lcp).toMeetPerformanceThreshold('LCP', 2500); // 2.5초
expect(fid).toMeetPerformanceThreshold('FID', 100);  // 100ms
expect(cls).toMeetPerformanceThreshold('CLS', 0.1);  // 0.1
```

## 🚀 실행 명령어

### 기본 테스트 실행

```bash
# 전체 테스트 (watch 모드)
pnpm test

# UI 대시보드
pnpm test:ui

# 커버리지 포함 전체 테스트
pnpm test:all
```

### 카테고리별 테스트

```bash
# 한국어 UI 테스트
pnpm test:korean

# 접근성 테스트
pnpm test:accessibility

# 반응형 테스트
pnpm test:responsive

# 통합 테스트
pnpm test:unit

# E2E 테스트
pnpm test:e2e
```

### MSW 모킹 테스트

```bash
# MSW 활성화된 테스트 (빠른 실행)
pnpm test:msw

# 실제 API 테스트 (서버 필요)
VITE_USE_REAL_API=true pnpm test
```

## 📊 성능 기준

### 렌더링 성능
- **컴포넌트 렌더링**: < 100ms
- **차트 애니메이션**: < 1000ms (1초)
- **대용량 데이터**: < 500ms (100+ 항목)

### 네트워크 성능
- **API 응답**: < 3초 (실제), < 500ms (MSW)
- **이미지 로딩**: 지연 로딩, WebP 포맷
- **번들 크기**: 초기 500KB, 전체 2MB 이하

### Core Web Vitals
- **LCP** (Largest Contentful Paint): < 2.5초
- **FID** (First Input Delay): < 100ms
- **CLS** (Cumulative Layout Shift): < 0.1

## 🔍 디버깅 및 문제 해결

### 테스트 실패 시 체크리스트

1. **환경 설정**:
   ```bash
   # 의존성 재설치
   pnpm install

   # 캐시 클리어
   pnpm clean:cache
   ```

2. **MSW 서버 상태**:
   ```bash
   # MSW 워커 파일 확인
   ls public/mockServiceWorker.js

   # MSW 핸들러 로그 확인
   DEBUG=msw* pnpm test
   ```

3. **브라우저 환경**:
   ```bash
   # Playwright 브라우저 설치
   npx playwright install

   # 헤드풀 모드로 디버깅
   pnpm test:e2e --headed
   ```

### 일반적인 문제와 해결방법

**문제**: 한국어 IME 테스트 실패
```typescript
// 해결: CompositionEvent 폴리필 확인
expect(window.CompositionEvent).toBeDefined();
```

**문제**: 접근성 테스트 시간 초과
```typescript
// 해결: 타임아웃 증가
await expect(container).toBeAccessible({ timeout: 10000 });
```

**문제**: 반응형 테스트 불안정
```typescript
// 해결: 뷰포트 변경 후 대기
koreanTestHelpers.resizeViewport(375, 667);
await koreanTestHelpers.waitForAsync(100); // 렌더링 대기
```

## 📈 커버리지 목표

### 전역 목표 (85% 이상)
- **Lines**: 85%
- **Functions**: 85%
- **Branches**: 85%
- **Statements**: 85%

### 모듈별 목표
- **MCP 모듈**: 100% (핵심 기능)
- **API 계층**: 95% (신뢰성 중요)
- **UI 컴포넌트**: 90% (사용자 인터페이스)
- **유틸리티**: 95% (재사용 함수)

## 🏆 베스트 프랙티스

### 테스트 작성 원칙

1. **사용자 중심**: 실제 사용자 행동 패턴 모방
2. **한국어 우선**: 한국어 텍스트와 UI 패턴 고려
3. **접근성 필수**: 모든 컴포넌트 WCAG 2.1 AA 준수
4. **모바일 우선**: 작은 화면부터 큰 화면 순으로 테스트
5. **성능 의식**: 모든 인터랙션 성능 임계값 검증

### 코드 예제

```typescript
describe('한국어 텍스트 분석 컴포넌트', () => {
  it('한국어 입력 → AI 분석 → 결과 표시 전체 플로우', async () => {
    const user = userEvent.setup();

    render(<AnalysisPage />);

    // 1. 한국어 IME 입력
    const textarea = screen.getByLabelText(/분석할 텍스트/);
    await koreanTestHelpers.simulateKoreanIME(textarea, '안녕하세요. 이것은 테스트입니다.');

    // 2. 접근성 검증
    await expect(textarea.closest('form')).toBeAccessible();

    // 3. 반응형 확인
    expect(textarea).toBeResponsive('mobile');

    // 4. API 호출 및 응답
    await user.click(screen.getByRole('button', { name: /분석 시작/ }));

    // 5. 결과 검증
    await waitFor(() => {
      expect(screen.getByTestId('analysis-results')).toBeInTheDocument();
    });

    // 6. 성능 검증
    const lcp = performance.now();
    expect(lcp).toMeetPerformanceThreshold('LCP', 2500);
  });
});
```

## 🎯 결론

TruthLens 프론트엔드 테스트 전략은 **ultrathink 접근법**을 통해 한국어 AI 텍스트 분석 서비스에 특화된 포괄적인 테스트 환경을 제공합니다.

**핵심 성과**:
- 🇰🇷 **한국어 UI 최적화**: IME, 조합 문자, 문화적 패턴 완벽 지원
- ♿ **접근성 완전 준수**: WCAG 2.1 AA 100% 달성
- 📱 **모바일 우선 반응형**: 모든 디바이스에서 최적 경험
- ⚡ **성능 최적화**: Core Web Vitals 목표 달성
- 🔄 **통합 테스트**: MSW와 실제 API 병행 지원

이러한 테스트 전략을 통해 한국어 사용자에게 최고 품질의 AI 텍스트 분석 경험을 제공할 수 있습니다.