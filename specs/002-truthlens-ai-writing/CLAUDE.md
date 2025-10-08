# TruthLens - Claude Code 컨텍스트

**프로젝트**: TruthLens AI 작성 확률 분석 웹앱
**버전**: 1.0.0
**최종 업데이트**: 2025-01-27

## 프로젝트 개요

한국어 텍스트를 분석하여 AI 작성 확률(0-100%)을 판정하고 자연스러운 문체 개선 제안을 제공하는 웹 애플리케이션입니다.

### 핵심 기능
- **실시간 분석**: Lite ≤2초, Pro ≤5초 (1000자 기준)
- **한국어 특화**: 조사, 어미, 어휘 패턴 분석
- **개선 제안**: Pro 모드에서 문체 자연스러움 개선안 제공
- **프라이버시 우선**: 원문 텍스트 서버 미저장

## 기술 스택

### Frontend
- **React 18** + **TypeScript** + **Vite 5**
- **@tanstack/react-router**: 타입 안전 라우팅
- **@tanstack/react-query**: 서버 상태 관리
- **zustand**: 클라이언트 상태 관리
- **react-hook-form** + **zod**: 폼 검증
- **Tailwind CSS v4** + **shadcn/ui**: 스타일링
- **Vitest** + **@testing-library/react**: 테스팅

### Backend
- **Node.js 20+** + **Express.js** + **TypeScript**
- **zod**: 런타임 타입 검증
- **cors**: CORS 미들웨어
- **helmet**: 보안 헤더
- **Vitest**: 단위/통합 테스트

### AI/ML
- **TensorFlow.js** / **ONNX.js**: 브라우저 내 모델 실행
- **하이브리드 접근법**: 경량 모델 + 규칙 기반 로직

### Architecture
- **Feature-Sliced Design**: app/pages/widgets/features/entities/shared
- **의존성 주입**: React Context 기반 서비스 주입
- **레이어 분리**: UI/서비스/도메인/인프라

## 헌법 (Constitution)

### 🚨 절대 규칙
1. **전면 TDD**: 모든 기능은 실패하는 테스트 → 최소 구현 → 리팩터링
2. **오버엔지니어링 금지**: 요구사항 범위 내에서만 구현 (YAGNI)
3. **한글 주석 필수**: 복잡한 로직과 공개 함수에 의도/전제/한계 명시
4. **성능 목표**: Lite ≤2초, Pro ≤5초 (P95)
5. **프라이버시**: 원문 텍스트 서버 저장 금지, 해시만 보관

### 품질 기준
- **테스트 커버리지**: 전체 80%, 핵심 경로 100%
- **린트**: `eslint --max-warnings=0` 통과 필수
- **타입**: `tsc --noEmit` 에러 0개
- **빌드**: 프론트/백엔드 모든 환경 빌드 성공

### 작업 완료 조건
```bash
pnpm test      # 모든 테스트 통과
pnpm lint      # 린트 에러 0개
pnpm typecheck # 타입 에러 0개
pnpm build     # 빌드 성공
```

## 개발 패턴

### 1. TDD 사이클 엄수
```typescript
// RED: 실패하는 테스트 먼저 작성
test('텍스트 분석 시 AI 확률 반환', async () => {
  const result = await analyzeText('한글 텍스트', 'lite');
  expect(result.aiProbability).toBeGreaterThanOrEqual(0);
  expect(result.aiProbability).toBeLessThanOrEqual(100);
});

// GREEN: 최소 구현으로 테스트 통과
export async function analyzeText(text: string, mode: 'lite' | 'pro') {
  return { aiProbability: 50 }; // 최소 구현
}

// REFACTOR: 실제 로직 구현 및 리팩터링
```

### 2. 한글 주석 패턴
```typescript
/**
 * 한국어 텍스트의 AI 작성 확률을 분석합니다.
 *
 * 의도: 형태소 분석과 통계적 패턴 매칭으로 AI 생성 여부 판단
 * 전제: 입력 텍스트는 한국어이며 10자 이상이어야 함
 * 한계: 현재 버전은 GPT-3.5/4, Claude, Gemini 패턴만 학습됨
 * 대안: 다국어 지원시 언어별 모델 분리 필요
 */
export async function analyzeKoreanText(
  text: string,
  mode: AnalysisMode
): Promise<AnalysisResult>
```

### 3. 에러 처리 패턴
```typescript
// 도메인 기준 에러 분류 + 한글 메시지
export class TextAnalysisError extends Error {
  constructor(
    public code: 'EMPTY_TEXT' | 'TEXT_TOO_LONG' | 'ANALYSIS_FAILED',
    message: string,
    public context?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'TextAnalysisError';
  }
}

// 사용 예시
throw new TextAnalysisError(
  'TEXT_TOO_LONG',
  '텍스트가 너무 깁니다 (최대 8000자)',
  { length: text.length, maxLength: 8000 }
);
```

### 4. 타입 안전성 패턴
```typescript
// zod 스키마와 TypeScript 타입 동기화
export const AnalysisRequestSchema = z.object({
  text: z.string().min(1).max(8000),
  mode: z.enum(['lite', 'pro']),
  options: z.object({
    includeMetrics: z.boolean().default(true)
  }).optional()
});

export type AnalysisRequest = z.infer<typeof AnalysisRequestSchema>;

// 런타임 검증 함수
export function validateAnalysisRequest(data: unknown): AnalysisRequest {
  return AnalysisRequestSchema.parse(data);
}
```

## 프로젝트 구조

```
src/
├── app/                 # 앱 설정, 라우터, 전역 스타일
│   ├── providers/       # Context Provider들
│   ├── router/          # @tanstack/react-router 설정
│   └── styles/          # 전역 CSS, Tailwind 설정
├── pages/               # 페이지 컴포넌트 (라우트별)
│   ├── home/            # 메인 페이지
│   ├── analyze/         # 분석 페이지
│   └── results/         # 결과 페이지
├── widgets/             # 독립적인 UI 블록
│   ├── header/          # 헤더 위젯
│   ├── text-input/      # 텍스트 입력 위젯
│   └── result-panel/    # 결과 표시 위젯
├── features/            # 비즈니스 기능
│   ├── text-analysis/   # 텍스트 분석 기능
│   ├── improvement-suggestions/ # 개선 제안 기능
│   └── user-feedback/   # 사용자 피드백 기능
├── entities/            # 비즈니스 엔티티
│   ├── analysis-result/ # 분석 결과 엔티티
│   ├── text-metrics/    # 텍스트 메트릭 엔티티
│   └── user-session/    # 사용자 세션 엔티티
└── shared/              # 재사용 가능한 코드
    ├── api/             # API 클라이언트
    ├── lib/             # 외부 라이브러리 래퍼
    ├── ui/              # 공통 UI 컴포넌트
    └── utils/           # 유틸리티 함수
```

## API 엔드포인트

### POST /api/analyze
텍스트 AI 작성 확률 분석
```typescript
interface AnalyzeRequest {
  text: string;        // 1-8000자 한국어 텍스트
  mode: 'lite' | 'pro'; // lite: ≤2초, pro: ≤5초
  options?: {
    includeMetrics?: boolean;
    includeSuggestions?: boolean; // Pro 모드만
  };
}

interface AnalyzeResponse {
  id: string;              // UUID
  textHash: string;        // SHA-256 (원문 미저장)
  aiProbability: number;   // 0-100%
  confidence: number;      // 0-1
  processingTimeMs: number;
  textMetrics: TextMetrics;
  suggestions?: ImprovementSuggestion[]; // Pro 모드만
}
```

### GET /api/models
사용 가능한 모델 목록 조회 (1시간 캐싱)

### POST /api/feedback
사용자 피드백 수집 (익명화)

## 성능 최적화

### 클라이언트 사이드
- **Code Splitting**: 라우트별 지연 로딩
- **Service Worker**: 모델 파일 캐싱
- **Web Workers**: 메인 스레드 블로킹 방지
- **Virtual Scrolling**: 긴 결과 목록 최적화

### 서버 사이드
- **메모리 캐시**: 동일 텍스트 해시 24시간 캐싱
- **클러스터링**: CPU 코어별 프로세스 분산
- **압축**: gzip/brotli 응답 압축
- **Rate Limiting**: 분당 100회 요청 제한

## 테스트 전략

### 테스트 피라미드
```
E2E Tests (10%)     - Playwright
├─ 사용자 플로우: 텍스트 입력 → 분석 → 결과 확인
└─ 크로스 브라우저: Chrome, Firefox, Safari

Integration Tests (20%) - Vitest
├─ API 계약 테스트
├─ 컴포넌트 통합 테스트
└─ 상태 관리 테스트

Unit Tests (70%)    - Vitest + Testing Library
├─ 순수 함수 (유틸, 계산 로직)
├─ 커스텀 훅
├─ 컴포넌트 로직
└─ API 클라이언트
```

### 테스트 명명 규칙
```typescript
// ✅ 좋은 예: 한글로 의도 명확히 표현
test('한국어 텍스트 분석 시 AI 확률 0-100% 범위 반환', () => {});
test('빈 텍스트 입력 시 EMPTY_TEXT 에러 발생', () => {});
test('Pro 모드에서 개선 제안 최대 20개 제한', () => {});

// ❌ 나쁜 예: 영어로 모호하게 표현
test('should return valid result', () => {});
test('handles error correctly', () => {});
```

## 보안 및 프라이버시

### 데이터 보호
- **원문 미저장**: 텍스트 SHA-256 해시만 보관
- **로컬 우선**: 가능한 클라이언트 사이드 처리
- **암호화 통신**: HTTPS 강제, HSTS 적용
- **CORS 정책**: 허용 도메인 엄격 관리

### 보안 헤더
```typescript
// helmet 미들웨어 설정
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
    }
  }
}));
```

## 배포 및 환경

### 환경별 설정
- **development**: Hot reload, 상세 로그, 개발 도구
- **staging**: 프로덕션 유사, E2E 테스트 실행
- **production**: 최적화 빌드, 에러 모니터링, 캐싱

### 배포 전략
- **Frontend**: Vercel (Edge 배포)
- **Backend**: Docker 컨테이너 (Railway/Fly.io)
- **모델 파일**: CDN 분리 (Cloudflare R2)

## 모니터링 및 로깅

### 성능 메트릭
- **Core Web Vitals**: LCP <2.5s, FID <100ms, CLS <0.1
- **API 응답시간**: P95 기준 Lite ≤2s, Pro ≤5s
- **에러율**: <0.1% 목표

### 로그 포맷
```typescript
// 구조화된 로깅 (JSON)
logger.info('텍스트 분석 완료', {
  analysisId: 'uuid',
  mode: 'lite',
  processingTimeMs: 1250,
  aiProbability: 35.7,
  textLength: 120,
  modelVersion: '1.2.0'
});
```

## 문제해결 가이드

### 자주 발생하는 이슈
1. **타입 에러**: `pnpm typecheck` 실행 후 단계별 수정
2. **테스트 실패**: `pnpm test --reporter=verbose`로 상세 확인
3. **빌드 실패**: `pnpm clean && pnpm install` 후 재시도
4. **성능 저하**: Chrome DevTools Performance 탭 분석

### 디버깅 도구
- **React DevTools**: 컴포넌트 상태 추적
- **React Query DevTools**: 서버 상태 디버깅
- **VSCode Debugger**: 백엔드 코드 단계별 실행

---

**Version**: 1.0.0 | **Updated**: 2025-01-27
**Status**: Phase 1 Complete - Claude Code 컨텍스트 파일 생성 완료 ✅