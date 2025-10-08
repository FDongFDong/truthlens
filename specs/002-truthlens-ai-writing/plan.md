# Implementation Plan: TruthLens AI 작성 확률 분석 웹앱

**Branch**: `002-truthlens-ai-writing` | **Date**: 2025-01-27 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/002-truthlens-ai-writing/spec.md`

## Execution Flow (/plan command scope)
```
1. Load feature spec from Input path
   → SUCCESS: Feature spec loaded successfully
2. Fill Technical Context (scan for NEEDS CLARIFICATION)
   → Web application detected (frontend+backend)
   → Structure Decision: Option 2 (Web application)
3. Fill the Constitution Check section based on the content of the constitution document.
   → Constitution loaded and requirements mapped
4. Evaluate Constitution Check section below
   → No violations detected
   → Update Progress Tracking: Initial Constitution Check ✅
5. Execute Phase 0 → research.md
   → SUCCESS: research.md generated with comprehensive tech stack analysis
6. Execute Phase 1 → contracts, data-model.md, quickstart.md, agent-specific template file (e.g., `CLAUDE.md` for Claude Code, `.github/copilot-instructions.md` for GitHub Copilot, `GEMINI.md` for Gemini CLI, `QWEN.md` for Qwen Code or `AGENTS.md` for opencode).
7. Re-evaluate Constitution Check section
   → If new violations: Refactor design, return to Phase 1
   → Update Progress Tracking: Post-Design Constitution Check
8. Plan Phase 2 → Describe task generation approach (DO NOT create tasks.md)
9. STOP - Ready for /tasks command
```

**IMPORTANT**: The /plan command STOPS at step 7. Phases 2-4 are executed by other commands:
- Phase 2: /tasks command creates tasks.md
- Phase 3-4: Implementation execution (manual or via tools)

## Summary

TruthLens는 한국어 텍스트를 분석하여 AI 작성 확률(0-100%)을 판정하고 자연스러운 문체 개선 제안을 제공하는 웹 애플리케이션입니다. React + TypeScript + Vite 프론트엔드와 Node.js + Express 백엔드로 구성되며, 경량 ML 모델과 규칙 기반 하이브리드 접근법을 통해 실시간 분석(Lite ≤2s, Pro ≤5s)을 제공합니다. 전면 TDD, 모듈화 설계, 프라이버시 우선 원칙을 준수합니다.

## Technical Context

**Language/Version**: TypeScript 5.3+, Node.js 20+
**Primary Dependencies**: React 18, Vite 5, Express.js, TensorFlow.js/ONNX.js, @tanstack/react-router, @tanstack/react-query
**Storage**: 로컬스토리지 (사용자 설정), IndexedDB (모델 캐시), 서버 저장소 없음 (프라이버시)
**Testing**: Vitest, @testing-library/react, Playwright
**Target Platform**: 웹 브라우저 (Chrome 90+, Firefox 88+, Safari 14+), PWA 지원
**Project Type**: web (frontend + backend)
**Performance Goals**: Lite 모드 2초 이하, Pro 모드 5초 이하 (1000자 기준)
**Constraints**: 클라이언트 사이드 처리 우선, GDPR 준수, 오프라인 기능 지원
**Scale/Scope**: 개인/소규모 팀용, 10k 월간 사용자, 실시간 분석 중심

## Constitution Check
*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

### TDD 준수 (CRITICAL)
- [x] 모든 기능에 테스트 우선 작성 계획 포함
- [x] Red-Green-Refactor 사이클 명시

### 단순성 검증
- [x] 불필요한 추상화/일반화 없음
- [x] 요구사항 범위 내 설계
- [x] YAGNI 원칙 준수

### 모듈화 검증
- [x] UI/서비스/도메인/인프라 레이어 분리 명확
- [x] 순환 의존 없음
- [x] 단방향 의존성만 존재

### 품질 기준
- [x] 재현성 보장 방안 포함 (난수 고정, 버전 태깅)
- [x] 성능 목표 정의 (Lite ≤2s, Pro ≤5s for 1000자)
- [x] 한글 에러 메시지 계획

### 테스트 계획
- [x] Unit/Integration/E2E 테스트 모두 계획됨
- [x] 커버리지 목표: 전체 80%, 핵심 경로 100%
- [x] 비기능 테스트 포함 (타임아웃, 엣지케이스, 한글 처리)

### 문서화
- [x] 한글 주석 계획 (의도/전제/한계/대안)
- [x] README/ADR 업데이트 계획

## Project Structure

### Documentation (this feature)
```
specs/002-truthlens-ai-writing/
├── plan.md              # This file (/plan command output)
├── research.md          # Phase 0 output (/plan command) ✅
├── data-model.md        # Phase 1 output (/plan command)
├── quickstart.md        # Phase 1 output (/plan command)
├── contracts/           # Phase 1 output (/plan command)
└── tasks.md             # Phase 2 output (/tasks command - NOT created by /plan)
```

### Source Code (repository root)
```
# Option 2: Web application (frontend + backend detected)
backend/
├── src/
│   ├── models/          # 데이터 모델 (분석 결과, 메트릭)
│   ├── services/        # 비즈니스 로직 (AI 분석, 제안 생성)
│   └── api/            # REST API 엔드포인트
└── tests/
    ├── contract/       # API 계약 테스트
    ├── integration/    # 서비스 통합 테스트
    └── unit/          # 단위 테스트

frontend/
├── src/
│   ├── app/           # 앱 설정, 라우터, 전역 스타일
│   ├── pages/         # 페이지 컴포넌트 (라우트별)
│   ├── widgets/       # 독립적인 UI 블록 (헤더, 결과 패널)
│   ├── features/      # 비즈니스 기능 (텍스트 분석, 결과 표시)
│   ├── entities/      # 비즈니스 엔티티 (분석 결과, 사용자 설정)
│   └── shared/        # 재사용 가능한 코드 (UI 키트, 유틸)
└── tests/
    ├── e2e/          # Playwright E2E 테스트
    ├── integration/  # 컴포넌트 통합 테스트
    └── unit/         # 단위 테스트
```

**Structure Decision**: Option 2 (Web application) - frontend + backend 구조 적용

## Phase 0: Outline & Research
1. **Extract unknowns from Technical Context** above:
   ✅ 모든 기술적 불확실성 해결 완료
   - ML 모델 선택: 경량 모델 + 규칙 기반 하이브리드
   - 성능 최적화: 클라이언트 사이드 처리 + PWA
   - 아키텍처: Feature-Sliced Design 패턴

2. **Generate and dispatch research agents**:
   ```
   ✅ Technology Stack Research: React + TypeScript + Vite 스택 정당화
   ✅ AI/ML Integration: TensorFlow.js/ONNX.js 경량 모델 전략
   ✅ Performance Optimization: PWA + Code Splitting 전략
   ✅ Security & Privacy: 클라이언트 사이드 처리 우선
   ✅ Testing Strategy: Vitest + Testing Library + Playwright
   ✅ Architecture Patterns: Feature-Sliced Design 적용
   ```

3. **Consolidate findings** in `research.md` using format:
   ✅ 완료 - [research.md](./research.md) 생성됨
   - Decision: 선택된 기술과 패턴
   - Rationale: 선택 근거와 장점
   - Alternatives considered: 고려된 대안들과 배제 이유

**Output**: ✅ research.md with all NEEDS CLARIFICATION resolved

## Phase 1: Design & Contracts
*Prerequisites: research.md complete ✅*

1. **Extract entities from feature spec** → `data-model.md`:
   - AI 분석 결과 (Analysis Result): 확률, 메트릭, 신뢰도
   - 텍스트 메트릭 (Text Metrics): 단어 빈도, 구문 복잡도, POS 태깅
   - 개선 제안 (Improvement Suggestions): 제안 내용, 우선순위, 적용 범위
   - 사용자 세션 (User Session): 분석 기록, UI 설정

2. **Generate API contracts** from functional requirements:
   - POST /api/analyze - 텍스트 분석 요청
   - GET /api/models - 사용 가능한 모델 목록
   - POST /api/feedback - 사용자 피드백 수집
   - OpenAPI 3.0 스키마 생성

3. **Generate contract tests** from contracts:
   - analyze.contract.test.ts - 분석 API 스키마 검증
   - models.contract.test.ts - 모델 API 스키마 검증
   - 초기 상태: 실패하는 테스트 (TDD Red 단계)

4. **Extract test scenarios** from user stories:
   - 텍스트 입력 → 분석 → 결과 확인 플로우
   - Lite/Pro 모드 성능 검증 시나리오
   - Edge case 처리 (빈 입력, 장문, 특수문자)

5. **Update agent file incrementally** (O(1) operation):
   - `.specify/scripts/bash/update-agent-context.sh claude` 실행
   - 기존 컨텍스트 보존하며 새 기술 스택 추가
   - 150라인 이하 유지

**Output**: data-model.md, /contracts/*, failing tests, quickstart.md, CLAUDE.md

## Phase 2: Task Planning Approach
*This section describes what the /tasks command will do - DO NOT execute during /plan*

**Task Generation Strategy**:
- Load `.specify/templates/tasks-template.md` as base
- Phase 1 설계 문서에서 태스크 자동 생성
- 각 API 계약 → 계약 테스트 태스크 [P]
- 각 엔티티 → 모델 생성 태스크 [P]
- 각 사용자 스토리 → 통합 테스트 태스크
- 테스트 통과를 위한 구현 태스크

**Ordering Strategy**:
- TDD 순서: 테스트 먼저, 구현 나중
- 의존성 순서: 모델 → 서비스 → UI
- [P] 표시로 병렬 실행 가능 태스크 식별

**Estimated Output**: 25-30개 순서가 있는 태스크 (tasks.md)

**IMPORTANT**: This phase is executed by the /tasks command, NOT by /plan

## Phase 3+: Future Implementation
*These phases are beyond the scope of the /plan command*

**Phase 3**: Task execution (/tasks command creates tasks.md)
**Phase 4**: Implementation (execute tasks.md following constitutional principles)
**Phase 5**: Validation (run tests, execute quickstart.md, performance validation)

## Complexity Tracking
*Fill ONLY if Constitution Check has violations that must be justified*

*No violations detected - all complexity justified within constitutional principles*

## Progress Tracking
*This checklist is updated during execution flow*

**Phase Status**:
- [x] Phase 0: Research complete (/plan command)
- [x] Phase 1: Design complete (/plan command) ✅
- [ ] Phase 2: Task planning complete (/plan command - describe approach only)
- [ ] Phase 3: Tasks generated (/tasks command)
- [ ] Phase 4: Implementation complete
- [ ] Phase 5: Validation passed

**Gate Status**:
- [x] Initial Constitution Check: PASS
- [x] Post-Design Constitution Check: PASS ✅
- [x] All NEEDS CLARIFICATION resolved
- [x] Complexity deviations documented (None)

---
*Based on TruthLens Constitution v1.0.0 - See `.specify/memory/constitution.md`*