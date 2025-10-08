<!--
Sync Impact Report
==================
Version Change: N/A → 1.0.0
Rationale: Initial constitution establishment for TruthLens project

Added Sections:
- 프로젝트 미션 (Project Mission)
- 개발 방식 원칙 (Development Methodology Principles)
- 테스트 원칙 (Testing Principles)
- 품질·설계 원칙 (Quality & Design Principles)
- 문서·주석 원칙 (Documentation & Comments Principles)
- 작업·커밋 규율 (Work & Commit Discipline)
- CI 게이트 (CI Gates)
- 보안·프라이버시 규칙 (Security & Privacy Rules)
- 금지 사항 (Prohibited Practices)

Templates Status:
✅ .specify/templates/plan-template.md - Constitution Check section aligned
✅ .specify/templates/spec-template.md - Requirements alignment verified
✅ .specify/templates/tasks-template.md - Task categorization matches principles

Follow-up Actions:
- Create README.md with project overview and constitution reference
- Set up CI pipeline scripts (pnpm test → lint → typecheck → build)
- Configure test coverage reporting (target: 80% line/branch, 100% core paths)
-->

# TruthLens Constitution

## 프로젝트 미션 (Project Mission)

TruthLens는 한국어 문장을 분석해 AI 작성 확률과 수정 가이드를 제공한다.
본 헌법은 "단순함, 재현성, 가독성"을 최우선으로 하는 개발 규칙을 정의한다.

## Core Principles

### I. 오버엔지니어링 금지 (No Over-Engineering)

**MUST 규칙**:
- 요구사항 범위를 넘는 추상화/일반화/멀티레이어 도입 금지
- 현재 필요한 것만 구현 (YAGNI 원칙 준수)
- 불필요한 패턴/프레임워크 도입 금지

**근거**: 단순함이 유지보수성과 이해도를 높이고, 기술 부채를 최소화한다.

### II. 전면 TDD (Comprehensive Test-Driven Development)

**MUST 규칙**:
- 모든 기능에 TDD 사이클 적용: 실패하는 테스트 → 최소 구현 → 리팩터링
- Red-Green-Refactor 사이클 엄격 준수
- 테스트 없는 기능 구현 절대 금지

**근거**: TDD는 설계 품질을 높이고 회귀 버그를 방지하며, 리팩터링 안전성을 보장한다.

### III. 높은 응집도, 낮은 결합도 (High Cohesion, Low Coupling)

**MUST 규칙**:
- 단일 책임 원칙(SRP) 준수: 각 모듈은 하나의 명확한 책임만 가짐
- 명확한 인터페이스 정의
- 의존성 주입(DI) 지향
- 사이드이펙트 최소화

**근거**: 모듈 간 독립성을 높여 테스트 용이성과 재사용성을 극대화한다.

### IV. 엄격한 모듈화 (Strict Modularization)

**MUST 규칙**:
- UI, 서비스, 도메인, 인프라 레이어 명확히 분리
- 순환 의존(Circular Dependency) 절대 금지
- 레이어 간 단방향 의존성만 허용 (상위 → 하위)

**근거**: 계층 분리는 관심사 분리를 강제하고, 시스템 복잡도를 관리 가능하게 한다.

### V. 한글 우선 문서화 (Korean-First Documentation)

**MUST 규칙**:
- 모든 주석과 설명은 한글로 작성
- "의도(Why)/전제(Assumptions)/한계(Limitations)/대안(Alternatives)" 명시
- 공개 함수와 복잡한 로직에는 반드시 한글 주석 작성

**근거**: 한국어 프로젝트 특성상 모국어 문서가 이해도와 협업 효율을 극대화한다.

## 테스트 원칙 (Testing Principles)

### 테스트 구성 (Test Structure)

**MUST 규칙**:
- 단위(Unit) + 통합(Integration) + 엔드투엔드(E2E) 테스트 모두 작성
- 테스트 피라미드 준수: Unit(다수) > Integration(중간) > E2E(소수)

### 커버리지 기준 (Coverage Requirements)

**MUST 규칙**:
- 전체 라인/브랜치 커버리지 80% 이상
- 핵심 경로(스코어 산출, 제안 생성, 프라이버시 토글) 100% 필수
- 커버리지 미달 시 PR 머지 불가

### E2E 시나리오 (E2E Scenarios)

**MUST 규칙**:
- 사용자 플로우 시나리오 검증: 텍스트 입력 → 분석 → 결과/제안 확인
- 실제 사용자 경험 기반 테스트 작성

### 비기능 테스트 (Non-Functional Tests)

**MUST 규칙**:
- 타임아웃 처리 테스트
- 에러 메시지 검증
- 엣지 케이스: 빈 입력, 장문 입력(1000자+), 멀티바이트(한글) 처리

## 품질·설계 원칙 (Quality & Design Principles)

### 재현성 보장 (Reproducibility)

**MUST 규칙**:
- 동일 입력 → 동일 결과 보장
- 난수 시드 고정, 버전 태깅 필수
- 모델/스케일러/피처맵 버전을 응답에 포함

**근거**: 재현 가능한 결과는 디버깅과 검증을 가능하게 하며, 과학적 신뢰성을 확보한다.

### 성능 가드 (Performance Guards)

**MUST 규칙**:
- 1000자 기준 성능 목표:
  - Lite 모드: ≤ 2초 (P95)
  - Pro 모드: ≤ 5초 (P95)
- 목표 초과 시 Graceful Degradation 적용

**근거**: 명확한 성능 기준은 사용자 경험을 보호하고, 성능 회귀를 조기 발견한다.

### 예외 처리 (Exception Handling)

**MUST 규칙**:
- 도메인 기준 예외 분류
- 한글 에러 메시지 반환
- 사용자용/개발자용 메시지 구분

**근거**: 명확한 에러 메시지는 문제 해결 시간을 단축하고, 사용자 경험을 개선한다.

## 문서·주석 원칙 (Documentation & Comments Principles)

**MUST 규칙**:
- 공개 함수와 복잡한 로직에 한글 주석 필수
- "왜 이렇게 했는가(Why)"를 중심으로 작성
- README 및 ADR(Architecture Decision Records)로 의사결정 근거 기록

**근거**: 코드는 "무엇을" 설명하고, 주석은 "왜"를 설명한다. 의사결정 맥락 보존이 핵심이다.

## 작업·커밋 규율 (Work & Commit Discipline)

### 작업 완료 조건 (Definition of Done)

**MUST 규칙** - 모든 작업 단위 종료 시 다음을 통과해야 함:
1. 테스트: unit/integration/e2e 모두 통과
2. 린트: `eslint --max-warnings=0`
3. 타입: `tsc --noEmit` (또는 `vite typecheck`) 에러 0
4. 빌드: 프론트엔드/백엔드 빌드 성공

### 커밋 메시지 (Commit Messages)

**MUST 규칙**:
- 한국어로 작성
- "의도 + 변경 요약 + 영향 범위" 명확히 기술
- 예: "feat: 스코어 계산 로직 추가 - 단어 빈도 기반 AI 확률 산출 (analyzer 모듈)"

### PR 규칙 (Pull Request Rules)

**MUST 규칙**:
- 테스트 및 코드 리뷰 완료 후 머지
- 실패 상태(failing tests, lint errors) 머지 절대 금지
- PR 설명에 테스트 결과 및 변경 영향 범위 명시

## CI 게이트 (CI Gates)

**SHOULD 권장 스크립트**:
- 파이프라인 순서: `pnpm test` → `pnpm lint` → `pnpm typecheck` → `pnpm build`
- main 브랜치 머지 전 최소 1개 환경(baseURL: preview)에서 E2E 실행
- 모든 게이트 통과 시에만 배포 허용

**근거**: 자동화된 품질 게이트는 인적 오류를 방지하고, 일관된 품질 기준을 적용한다.

## 보안·프라이버시 규칙 (Security & Privacy Rules)

**MUST 규칙**:
- 원문 텍스트는 서버 로그/스토리지에 저장 금지 (옵트인·익명화 제외)
- `.env`, `models/`, `.claude/` 등 비밀/모델 파일 커밋 절대 금지
- 모든 네트워크 통신은 HTTPS 필수
- 민감 정보는 환경 변수로 관리, 절대 하드코딩 금지

**근거**: 사용자 데이터 보호는 법적 의무이자 신뢰 확보의 필수 조건이다.

## 금지 사항 (Prohibited Practices)

**절대 금지**:
1. 테스트 없는 기능 구현
2. 한글 주석/설명 없는 복잡한 로직
3. 순환 의존(Circular Dependency)
4. 하드코딩된 비밀키, API 키, 토큰
5. 장기 방치된 feature 브랜치 (2주 이상)

**근거**: 이러한 행위는 기술 부채 누적, 보안 위험, 협업 장애를 초래한다.

## Governance

### 헌법 변경 절차 (Amendment Process)

**MUST 규칙**:
- 헌법 변경은 PR로 제안
- 팀 합의(전원 승인 또는 과반수 찬성) 후 반영
- 변경 시 버전 태그 필수 (Semantic Versioning)
- 변경 이유 및 영향 분석 문서화

### 버전 관리 (Versioning)

- **MAJOR**: 기존 원칙 제거/재정의 (하위 호환 불가)
- **MINOR**: 새 원칙/섹션 추가 또는 실질적 확장
- **PATCH**: 명확화, 문구 수정, 오타 수정

### 준수 검증 (Compliance Review)

**MUST 규칙**:
- 모든 PR/리뷰는 헌법 준수 여부 확인
- 헌법 위반 시 명확한 정당화 요구 또는 거부
- 복잡도 증가는 반드시 문서화된 근거 필요

**Version**: 1.0.0 | **Ratified**: 2025-09-25 | **Last Amended**: 2025-09-25