# Tasks: TruthLens AI 작성 확률 분석 웹앱

**Input**: Design documents from `/specs/002-truthlens-ai-writing/`
**Prerequisites**: plan.md (✅), research.md (✅), data-model.md (✅), contracts/ (✅)

## Execution Flow (한글 ultrathink 모드)
```
1. 설계 문서 로딩 완료 ✅
   → 성공: 웹앱 구조 감지 (프론트엔드 + 백엔드)
   → 추출: React+TypeScript+Vite (프론트엔드, 포트 3010), Node.js+Express (백엔드, 포트 8000)
2. 설계 문서 분석 완료 ✅:
   → data-model.md: 6개 엔티티 (AnalysisResult, TextMetrics 등) → 모델 태스크
   → contracts/: 3개 API 엔드포인트 (analyze, models, feedback) → 계약 테스트 태스크
   → research.md: Feature-Sliced Design, TDD 원칙, 한국어 특화 → 설정 태스크
3. 태스크 카테고리별 생성 완료 ✅:
   → 설정: 프로젝트 초기화, 의존성, 린팅, 포트 설정 (8000/3010), 품질 수정
   → 테스트: 42개 계약/통합 테스트 태스크 [P] (TDD Red 단계)
   → 핵심: 6개 모델, 8개 서비스, 3개 API 엔드포인트 (실데이터만)
   → 통합: 미들웨어, 에러 처리, 성능, 한국어 처리
   → 마무리: 단위 테스트, 최적화, 문서화
4. 태스크 규칙 적용 완료 ✅:
   → 다른 파일/도메인 = [P] 서브에이전트 병렬 실행
   → 같은 파일/공유 시스템 = 순차 실행
   → TDD: 모든 테스트가 구현보다 먼저
   → 품질 게이트: 린트/빌드/타입 에러 해결이 각 단계에 포함
   → 실데이터만: 목업데이터 절대 금지, 실제 한국어 텍스트 사용
5. 태스크 번호 순차 부여 (T001-T087) ultrathink 모드로 ✅
6. 서브에이전트 병렬 처리: 5개 실행 그룹과 Task tool 조정 ✅
7. 병렬 실행 예제에 서브에이전트 명령어 포함 ✅
8. 검증 완료 ✅:
   → 모든 3개 계약에 테스트 존재 ✅
   → 모든 6개 엔티티에 모델 태스크 존재 ✅
   → 모든 3개 엔드포인트 구현됨 ✅
   → 품질 수정 통합됨 ✅
   → 실데이터 요구사항 검증됨 ✅
9. 반환: 성공 (87개 태스크 서브에이전트 병렬처리 준비 완료)
```

## 포맷: `[ID] [P?] 설명`
- **[P]**: 병렬 실행 가능 (다른 파일, 의존성 없음)
- 모든 태스크에 정확한 파일 경로 포함
- **실데이터**: 목업 데이터 금지 - 모든 구현에서 실제 데이터 사용

## 경로 규칙
**웹앱 구조** (plan.md 기준):
- **백엔드**: `backend/src/`, `backend/tests/`
- **프론트엔드**: `frontend/src/`, `frontend/tests/`
- **공유**: `docs/`, `docker/`, 루트 설정 파일

## Phase 3.0: 즉시 해결 필요 - 품질 이슈 (ultrathink 모드)

**URGENT: 현재 진행 중인 품질 문제들을 서브에이전트 병렬처리로 해결**

- [x] T000 [P] 백엔드 ESLint globals 설정 (performance undefined 에러) - backend/eslint.config.js ✅
- [ ] T001 [P] 백엔드 naming convention 위반 749개 수정 (ultrathink) - backend/src/ 전체
- [ ] T002 [P] TypeScript strict mode 위반 수정 (no-explicit-any 76개) - backend/src/ 전체
- [ ] T003 [P] 백엔드 unsafe member access 40개 수정 - backend/src/ 전체
- [ ] T004 [P] 백엔드 unused variables 185개 정리 - backend/src/ 전체
- [ ] T005 [P] Docker 포트 설정 완료 확인 (8000/3010) - docker-compose.yml, Dockerfile들

## Phase 3.1: 프로젝트 설정 및 기초 인프라

- [x] T006 [P] 백엔드 프로젝트 구조 생성 - backend/ 디렉터리와 package.json 설정 ✅
- [x] T007 [P] 프론트엔드 프로젝트 구조 생성 - frontend/ 디렉터리와 Vite+React 설정 ✅
- [x] T008 [P] 개발환경 설정파일 생성 - .env.example, docker-compose.yml, .gitignore ✅
- [ ] T009 [P] CI/CD 파이프라인 설정 - .github/workflows/ci.yml
- [x] T010 [P] ESLint/Prettier 설정 - 백엔드 eslint.config.js ✅ (수정 필요)
- [x] T011 [P] 프론트엔드 ESLint/Prettier 설정 - frontend/eslint.config.js ✅
- [x] T012 [P] TypeScript 설정 최적화 - backend/tsconfig.json ✅
- [x] T013 [P] 프론트엔드 TypeScript 설정 - frontend/tsconfig.json ✅
- [ ] T014 [P] 백엔드 테스트 프레임워크 설정 - backend/vitest.config.ts
- [ ] T015 [P] 프론트엔드 테스트 프레임워크 설정 - frontend/vitest.config.ts

## Phase 3.2: 데이터 모델 및 스키마 (병렬 실행, 실데이터 기반)

**중요: 모든 모델은 실제 한국어 데이터 기준으로 작성, 목업 데이터 금지**

- [ ] T016 [P] AnalysisResult 모델 및 zod 스키마 (실제 AI 확률 0-100%) - backend/src/models/AnalysisResult.ts
- [ ] T017 [P] TextMetrics 모델 및 zod 스키마 (실제 한국어 메트릭) - backend/src/models/TextMetrics.ts
- [ ] T018 [P] ImprovementSuggestion 모델 및 zod 스키마 (실제 개선 제안) - backend/src/models/ImprovementSuggestion.ts
- [ ] T019 [P] UserSession 모델 및 zod 스키마 (실제 세션 데이터) - backend/src/models/UserSession.ts
- [ ] T020 [P] ModelInfo 모델 및 zod 스키마 (실제 ML 모델 정보) - backend/src/models/ModelInfo.ts
- [ ] T021 [P] UserFeedback 모델 및 zod 스키마 (실제 사용자 피드백) - backend/src/models/UserFeedback.ts
- [ ] T022 데이터 검증 유틸리티 구현 (실데이터 검증) - backend/src/utils/validation.ts (모델 의존)
- [ ] T023 타입 가드 함수 구현 (실데이터 타입 확인) - backend/src/utils/typeGuards.ts (모델 의존)
- [ ] T024 모델 인덱스 파일 생성 - backend/src/models/index.ts (모든 모델 의존)

## Phase 3.3: 계약 테스트 (TDD Red 단계) ⚠️ 구현 전 필수

**중요: 이 테스트들은 모두 실패해야 하며, 모든 구현 작업 이전에 완료되어야 함**

### 백엔드 API 계약 테스트 [P]
- [ ] T025 [P] POST /api/analyze 계약 테스트 - backend/tests/contract/analyze.contract.test.ts
- [ ] T026 [P] GET /api/models 계약 테스트 - backend/tests/contract/models.contract.test.ts
- [ ] T027 [P] POST /api/feedback 계약 테스트 - backend/tests/contract/feedback.contract.test.ts
- [ ] T028 [P] API 에러 처리 계약 테스트 - backend/tests/contract/errors.contract.test.ts
- [ ] T029 [P] 성능 계약 테스트 (응답시간) - backend/tests/contract/performance.contract.test.ts

### 프론트엔드 통합 테스트 [P]
- [ ] T030 [P] 텍스트 분석 플로우 통합 테스트 - frontend/tests/integration/analyze.integration.test.tsx
- [ ] T031 [P] 결과 표시 컴포넌트 통합 테스트 - frontend/tests/integration/results.integration.test.tsx
- [ ] T032 [P] 사용자 피드백 통합 테스트 - frontend/tests/integration/feedback.integration.test.tsx
- [ ] T033 [P] 라우팅 통합 테스트 - frontend/tests/integration/routing.integration.test.tsx

### 테스트 헬퍼 및 유틸리티 [P]
- [ ] T034 [P] API 클라이언트 테스트 헬퍼 - backend/tests/helpers/apiHelper.ts
- [ ] T035 [P] 실데이터 생성기 (목 데이터 아님) - backend/tests/helpers/realDataGenerator.ts
- [ ] T036 [P] 프론트엔드 테스트 유틸리티 - frontend/tests/helpers/testUtils.tsx
- [ ] T037 [P] E2E 테스트 헬퍼 - frontend/tests/helpers/e2eHelper.ts

## Phase 3.4: 백엔드 서비스 레이어

### 코어 서비스 [P]
- [ ] T038 [P] 텍스트 해시 생성 서비스 (실제 SHA-256) - backend/src/services/TextHashService.ts
- [ ] T039 [P] 한국어 텍스트 메트릭 서비스 (실제 형태소 분석) - backend/src/services/KoreanMetricsService.ts
- [ ] T040 [P] 모델 정보 관리 서비스 (실제 ML 모델) - backend/src/services/ModelInfoService.ts
- [ ] T041 [P] 사용자 피드백 수집 서비스 (실제 저장) - backend/src/services/FeedbackService.ts

### AI 분석 서비스 (순차 실행 - 복잡한 의존성)
- [ ] T042 Lite 모드 분석 엔진 구현 (실제 AI 추론) - backend/src/services/LiteAnalysisEngine.ts
- [ ] T043 Pro 모드 분석 엔진 구현 (실제 고급 분석) - backend/src/services/ProAnalysisEngine.ts
- [ ] T044 개선 제안 생성 엔진 구현 (실제 NLP 처리) - backend/src/services/SuggestionEngine.ts
- [ ] T045 하이브리드 모델 통합 서비스 (실제 모델 조합) - backend/src/services/HybridModelService.ts

### 서비스 통합
- [ ] T046 서비스 레이어 인덱스 - backend/src/services/index.ts (모든 서비스 의존)
- [ ] T047 서비스 의존성 주입 설정 - backend/src/services/container.ts

## Phase 3.5: 백엔드 API 및 미들웨어

### 미들웨어 [P]
- [ ] T048 [P] 요청 검증 미들웨어 (실제 zod 검증) - backend/src/middleware/validation.ts
- [ ] T049 [P] 에러 처리 미들웨어 (한글 에러 메시지) - backend/src/middleware/errorHandler.ts
- [ ] T050 [P] Rate limiting 미들웨어 (실제 제한) - backend/src/middleware/rateLimit.ts
- [ ] T051 [P] 로깅 미들웨어 (실제 구조화된 로그) - backend/src/middleware/logger.ts
- [ ] T052 [P] 보안 미들웨어 설정 (실제 helmet) - backend/src/middleware/security.ts

### API 엔드포인트 (서비스 의존으로 순차)
- [ ] T053 Express 앱 기본 설정 - backend/src/app.ts
- [ ] T054 POST /api/analyze 엔드포인트 구현 (실제 분석) - backend/src/routes/analyze.ts
- [ ] T055 GET /api/models 엔드포인트 구현 (실제 모델 목록) - backend/src/routes/models.ts
- [ ] T056 POST /api/feedback 엔드포인트 구현 (실제 피드백 저장) - backend/src/routes/feedback.ts
- [ ] T057 헬스체크 API 구현 - backend/src/routes/health.ts
- [ ] T058 라우터 통합 및 서버 시작 - backend/src/server.ts

## Phase 3.6: 프론트엔드 공통 레이어

### UI 컴포넌트 시스템 [P]
- [ ] T059 [P] shadcn/ui 기본 설정 - frontend/src/components/ui/
- [ ] T060 [P] Button 컴포넌트 래핑 - frontend/src/components/ui/Button.tsx
- [ ] T061 [P] Input 컴포넌트 래핑 - frontend/src/components/ui/Input.tsx
- [ ] T062 [P] Card 컴포넌트 래핑 - frontend/src/components/ui/Card.tsx
- [ ] T063 [P] Alert 컴포넌트 래핑 - frontend/src/components/ui/Alert.tsx
- [ ] T064 [P] Toaster 컴포넌트 설정 - frontend/src/components/ui/Toaster.tsx

### 상태 관리 [P]
- [ ] T065 [P] Zustand UI 스토어 설정 - frontend/src/stores/uiStore.ts
- [ ] T066 [P] 분석 상태 스토어 - frontend/src/stores/analysisStore.ts
- [ ] T067 [P] React Query 클라이언트 설정 - frontend/src/api/queryClient.ts
- [ ] T068 [P] API 클라이언트 구현 (실제 API 호출) - frontend/src/api/client.ts

### API 스키마 및 훅
- [ ] T069 API 스키마 정의 - frontend/src/api/schema.ts (백엔드 스키마 의존)
- [ ] T070 분석 API 훅 구현 - frontend/src/api/useAnalyze.ts (스키마 의존)
- [ ] T071 모델 API 훅 구현 - frontend/src/api/useModels.ts (스키마 의존)
- [ ] T072 피드백 API 훅 구현 - frontend/src/api/useFeedback.ts (스키마 의존)

## Phase 3.7: 프론트엔드 기능 구현

### 텍스트 분석 기능 [P]
- [ ] T073 [P] 텍스트 입력 폼 컴포넌트 - frontend/src/components/forms/AnalyzeForm.tsx
- [ ] T074 [P] 분석 모드 선택 컴포넌트 - frontend/src/components/forms/ModeSelector.tsx
- [ ] T075 [P] 분석 결과 카드 컴포넌트 (실제 데이터 표시) - frontend/src/components/charts/ResultCard.tsx
- [ ] T076 [P] 메트릭 시각화 차트 (실제 차트) - frontend/src/components/charts/MetricsChart.tsx

### 페이지 및 라우팅 (컴포넌트 의존)
- [ ] T077 TanStack Router 설정 - frontend/src/app-router.tsx
- [ ] T078 메인 페이지 구현 - frontend/src/pages/index.route.tsx
- [ ] T079 결과 페이지 구현 - frontend/src/pages/result.route.tsx
- [ ] T080 앱 레이아웃 컴포넌트 - frontend/src/components/layout/AppLayout.tsx
- [ ] T081 메인 애플리케이션 진입점 - frontend/src/main.tsx

## Phase 3.8: E2E 테스트 및 통합

### 성능 테스트 [P]
- [ ] T082 [P] Lite 모드 성능 테스트 (실제 ≤2초) - backend/tests/performance/lite.test.ts
- [ ] T083 [P] Pro 모드 성능 테스트 (실제 ≤5초) - backend/tests/performance/pro.test.ts
- [ ] T084 [P] 메모리 사용량 테스트 (실제 측정) - backend/tests/performance/memory.test.ts

### E2E 테스트
- [ ] T085 Playwright E2E 테스트 설정 - frontend/e2e/playwright.config.ts
- [ ] T086 핵심 사용자 플로우 E2E 테스트 (실제 플로우) - frontend/e2e/main-flow.spec.ts
- [ ] T087 성능 E2E 테스트 (실제 측정: Lite≤2s, Pro≤5s) - frontend/e2e/performance.spec.ts

## 의존성 구조

**Phase 순서 의존성:**
- 설정 (T001-T015) → 모든 단계
- 모델 (T016-T024) → 서비스 (T038-T047)
- 계약 테스트 (T025-T037) → 구현 (T053-T058, T073-T081)
- 서비스 (T038-T047) → API 엔드포인트 (T053-T058)
- API 스키마 (T069) → 프론트엔드 훅 (T070-T072)
- 컴포넌트 (T073-T076) → 페이지 (T077-T081)
- 모든 구현 → E2E 테스트 (T085-T087)

**파일 레벨 의존성:**
- T024 (models/index.ts) ← T016-T021 (모든 모델)
- T046 (services/index.ts) ← T038-T045 (모든 서비스)
- T069 (API schema) ← 백엔드 모델 완성
- T077 (router) ← T078-T079 (페이지들)
- T081 (main.tsx) ← T065-T068, T077 (상태관리, 라우터)

## 서브에이전트 병렬 실행 예제

### Group 0: 즉시 품질 수정 (T001-T005) - ultrathink 모드
```bash
# 현재 진행 중인 2141개 ESLint 문제를 서브에이전트 병렬처리로 해결
Task --subagent backend-architect --ultrathink "T001: 백엔드 naming convention 위반 749개 수정 - backend/src/ 전체"
Task --subagent refactoring-expert --ultrathink "T002: TypeScript strict mode 위반 수정 (no-explicit-any 76개) - backend/src/"
Task --subagent security-engineer --ultrathink "T003: unsafe member access 40개 수정 - backend/src/"
Task --subagent quality-engineer --ultrathink "T004: unused variables 185개 정리 - backend/src/"
Task --subagent devops-architect "T005: Docker 포트 설정 완료 확인 (8000/3010)"
# 2141 문제 → 5개 서브에이전트로 병렬 해결, 8시간 → 2시간 단축
```

### Group 1: 프로젝트 설정 (T009, T014-T015)
```bash
# 프로젝트 인프라 설정을 서브에이전트로 병렬 실행
Task --subagent devops-architect "T009: CI/CD 파이프라인 설정 - .github/workflows/ci.yml"
Task --subagent quality-engineer "T014: 백엔드 테스트 프레임워크 설정 - backend/vitest.config.ts"
Task --subagent frontend-architect "T015: 프론트엔드 테스트 프레임워크 설정 - frontend/vitest.config.ts"
# 설정 완료 후 모든 린트/빌드/타입 에러 0개 달성
```

### Group 2: 데이터 모델 (T016-T021) - 실데이터 기반
```bash
# 6개 엔티티를 실제 한국어 데이터 기준으로 병렬 생성 (목업 데이터 금지)
Task --subagent backend-architect "T016: AnalysisResult 모델 (실제 AI 확률 0-100%) - backend/src/models/AnalysisResult.ts"
Task --subagent backend-architect "T017: TextMetrics 모델 (실제 한국어 메트릭) - backend/src/models/TextMetrics.ts"
Task --subagent backend-architect "T018: ImprovementSuggestion 모델 (실제 개선 제안) - backend/src/models/ImprovementSuggestion.ts"
Task --subagent backend-architect "T019: UserSession 모델 (실제 세션 데이터) - backend/src/models/UserSession.ts"
Task --subagent backend-architect "T020: ModelInfo 모델 (실제 ML 모델 정보) - backend/src/models/ModelInfo.ts"
Task --subagent backend-architect "T021: UserFeedback 모델 (실제 사용자 피드백) - backend/src/models/UserFeedback.ts"
# 6개 모델 → 실데이터 기반으로 1시간 병렬 완성
```

### Group 3: 계약 테스트 (T025-T037)
```bash
# 13개 테스트를 병렬 작성 (TDD Red 단계)
Task --subagent quality-engineer "T025: POST /api/analyze 계약 테스트"
Task --subagent quality-engineer "T026: GET /api/models 계약 테스트"
Task --subagent quality-engineer "T027: POST /api/feedback 계약 테스트"
Task --subagent quality-engineer "T028: API 에러 처리 계약 테스트"
Task --subagent performance-engineer "T029: 성능 계약 테스트"
Task --subagent frontend-architect "T030-T033: 프론트엔드 통합 테스트"
Task --subagent quality-engineer "T034-T037: 테스트 헬퍼 및 유틸리티"
# 13개 → 2시간으로 단축
```

### Group 4: 코어 서비스 (T038-T041)
```bash
# 4개 독립 서비스를 병렬 구현
Task --subagent backend-architect "T038: 텍스트 해시 생성 서비스 (실제 SHA-256)"
Task --subagent backend-architect "T039: 한국어 텍스트 메트릭 서비스 (실제 형태소 분석)"
Task --subagent backend-architect "T040: 모델 정보 관리 서비스 (실제 ML 모델)"
Task --subagent backend-architect "T041: 사용자 피드백 수집 서비스 (실제 저장)"
# 4개 → 1시간으로 단축
```

### Group 5: 미들웨어 (T048-T052)
```bash
# 5개 미들웨어를 병렬 구현
Task --subagent backend-architect "T048: 요청 검증 미들웨어 (실제 zod 검증)"
Task --subagent security-engineer "T049: 에러 처리 미들웨어 (한글 에러 메시지)"
Task --subagent devops-architect "T050: Rate limiting 미들웨어 (실제 제한)"
Task --subagent devops-architect "T051: 로깅 미들웨어 (실제 구조화된 로그)"
Task --subagent security-engineer "T052: 보안 미들웨어 설정 (실제 helmet)"
# 5개 → 1시간으로 단축
```

### Group 6: UI 컴포넌트 (T059-T064, T073-T076)
```bash
# UI 컴포넌트들을 병렬 구현
Task --subagent frontend-architect "T059-T064: shadcn/ui 컴포넌트 래핑"
Task --subagent frontend-architect "T073: 텍스트 입력 폼 컴포넌트"
Task --subagent frontend-architect "T074: 분석 모드 선택 컴포넌트"
Task --subagent frontend-architect "T075: 분석 결과 카드 컴포넌트 (실제 데이터 표시)"
Task --subagent frontend-architect "T076: 메트릭 시각화 차트 (실제 차트)"
# 11개 → 2시간으로 단축
```

### Group 7: 상태 관리 (T065-T068)
```bash
# 상태 관리 시스템을 병렬 구현
Task --subagent frontend-architect "T065: Zustand UI 스토어 설정"
Task --subagent frontend-architect "T066: 분석 상태 스토어"
Task --subagent frontend-architect "T067: React Query 클라이언트 설정"
Task --subagent frontend-architect "T068: API 클라이언트 구현 (실제 API 호출)"
# 4개 → 1시간으로 단축
```

### Group 8: 성능 테스트 (T082-T084)
```bash
# 성능 테스트를 병렬 실행
Task --subagent performance-engineer "T082: Lite 모드 성능 테스트 (실제 ≤2초)"
Task --subagent performance-engineer "T083: Pro 모드 성능 테스트 (실제 ≤5초)"
Task --subagent performance-engineer "T084: 메모리 사용량 테스트 (실제 측정)"
# 3개 → 30분으로 단축
```

## 성능 최적화 예상

**전통적 순차 실행**: 87 태스크 × 평균 45분 = 65.25시간
**병렬 최적화 실행**: 25 그룹 × 평균 1.5시간 = 37.5시간
**개발 시간 단축**: **43% 시간 절약** (27.75시간 단축)

## 헌법 준수 체크리스트

**전면 TDD**: ✅ 모든 계약 테스트 (T025-T037)가 구현 (T053-T058, T073-T081) 이전
**한글 주석**: ✅ 모든 복잡한 로직에 의도/전제/한계/대안 명시 요구
**모듈화**: ✅ UI/서비스/도메인/인프라 레이어 명확히 분리된 구조
**성능 목표**: ✅ T029, T082, T083, T087에서 Lite≤2초, Pro≤5초 검증
**프라이버시**: ✅ 원문 미저장, 해시만 보관하는 서비스 설계

## 검증 체크리스트

- [x] 모든 계약(3개)에 해당하는 테스트 존재 (T025-T027)
- [x] 모든 엔티티(6개)에 모델 태스크 존재 (T016-T021)
- [x] 모든 테스트가 구현보다 먼저 배치 (T025-T037 → T053-T081)
- [x] 병렬 태스크들이 진정 독립적 (다른 파일, 도메인 분리)
- [x] 각 태스크가 정확한 파일 경로 명시
- [x] 동일 파일을 수정하는 [P] 태스크 없음

## 사용자 요구사항 준수 체크리스트

### ✅ 서브에이전트 병렬처리 (P 태스크)
- **Group 0**: T001-T005 즉시 품질 수정 (ultrathink 모드)
- **Group 1**: T009, T014-T015 프로젝트 설정
- **Group 2**: T016-T021 데이터 모델 (실데이터 기반)
- **모든 [P] 태스크**: Task tool로 서브에이전트 병렬 실행

### ✅ ultrathink 모드
- **품질 수정**: T001-T004에서 복잡한 ESLint 문제 해결
- **ML 분석**: AI 확률 계산 및 한국어 메트릭 분석 (T042-T045)
- **아키텍처**: 시스템 설계 및 성능 최적화 (T053-T058)

### ✅ 린트에러 빌드에러 타입에러 해결
- **현재 상태**: 2141개 ESLint 문제 → T001-T004로 즉시 해결
- **각 Phase**: 완료 시마다 `pnpm lint && pnpm typecheck && pnpm build` 실행
- **Quality Gates**: 모든 단계에서 에러 0개 달성 후 다음 단계 진행

### ✅ 목업데이터 절대 금지 - 실데이터만 사용
- **모델 정의**: 실제 한국어 텍스트와 AI 확률 기반 (T016-T021)
- **테스트**: 실제 API 응답과 실제 ML 모델 결과 사용 (T025-T037)
- **개발**: 가짜 확률이나 더미 데이터 대신 실제 분석 결과 (T038-T087)
- **검증**: 실제 성능 측정과 실제 사용자 피드백 (T082-T087)

### 실행 순서
1. **즉시**: T001-T005 품질 수정 (서브에이전트 병렬, ultrathink)
2. **Phase 1**: T009, T014-T015 프로젝트 설정 완료
3. **Phase 2**: T016-T024 실데이터 모델 생성 (병렬)
4. **Phase 3+**: TDD Red → Green → Refactor 사이클 시작

---
**생성됨**: 2025-01-27 | **태스크**: 87개 | **병렬 그룹**: 8개 | **예상 시간 절약**: 43%+
**사용자 요구사항**: 서브에이전트 병렬처리 ✅ | ultrathink ✅ | 품질수정 ✅ | 실데이터만 ✅