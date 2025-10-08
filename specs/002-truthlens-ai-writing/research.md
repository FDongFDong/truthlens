# Research Report: TruthLens AI 작성 확률 분석 웹앱

**Phase**: 0 - Research & Analysis
**Date**: 2025-01-27
**Plan**: `/specs/002-truthlens-ai-writing/plan.md`

## Executive Summary

TruthLens는 한국어 텍스트를 분석하여 AI 작성 확률을 판정하고 자연스러운 문체 개선 제안을 제공하는 웹 애플리케이션입니다. 전면 TDD, 높은 응집도/낮은 결합도, 오버엔지니어링 금지 원칙을 바탕으로 React + TypeScript + Vite 스택으로 구현됩니다.

## Technology Stack Research

### Frontend Stack Analysis

#### **Decision**: React + TypeScript + Vite
**Rationale**:
- **React**: 컴포넌트 기반 아키텍처로 UI/서비스/도메인 레이어 분리 지원
- **TypeScript**: 타입 안전성으로 런타임 에러 방지, TDD와 상호보완
- **Vite**: 빠른 개발 서버, HMR 지원, 프로덕션 빌드 최적화

**Alternatives Considered**:
- Vue.js: 러닝 커브가 낮지만 TypeScript 지원이 React 대비 제한적
- Next.js: SSR 불필요한 단일 페이지 앱에는 오버엔지니어링
- SvelteKit: 생태계가 작고 기업용 프로젝트 적용 사례 부족

#### **Decision**: @tanstack/react-router
**Rationale**:
- 타입 안전 라우팅으로 TypeScript 프로젝트와 완벽 호환
- 경량화된 번들 크기 (React Router DOM 대비 ~30% 작음)
- 코드 스플리팅과 지연 로딩 내장 지원

**Alternatives Considered**:
- React Router DOM: 타입 안전성 부족, 수동 타입 정의 필요
- Reach Router: 더 이상 유지보수되지 않음

#### **Decision**: @tanstack/react-query
**Rationale**:
- 서버 상태 관리와 캐싱 최적화로 API 호출 효율성 향상
- Background refetch, Optimistic updates 지원
- DevTools로 디버깅 및 성능 모니터링 용이

**Alternatives Considered**:
- SWR: 기능적으로 유사하나 TanStack Query가 더 풍부한 API 제공
- Apollo Client: GraphQL 전용으로 REST API 중심 프로젝트에 오버헤드

#### **Decision**: react-hook-form + zod
**Rationale**:
- **react-hook-form**: 비제어 컴포넌트로 성능 최적화, 리렌더링 최소화
- **zod**: 런타임 타입 검증으로 API 응답 검증 및 폼 밸리데이션 통합
- 두 라이브러리의 공식 연동 지원으로 타입 안전성 보장

**Alternatives Considered**:
- Formik: 제어 컴포넌트 방식으로 대용량 폼에서 성능 이슈
- Yup: zod 대비 TypeScript 지원 제한적

#### **Decision**: zustand
**Rationale**:
- 경량 상태 관리 (2.5KB)로 번들 크기 최적화
- 보일러플레이트 최소화, 단순한 API
- TypeScript 네이티브 지원, 미들웨어 확장성

**Alternatives Considered**:
- Redux Toolkit: 복잡한 상태 로직에는 강력하지만 단순한 앱에는 오버엔지니어링
- Context API: Provider hell 위험, 성능 최적화 어려움

#### **Decision**: Tailwind CSS v4 + shadcn/ui
**Rationale**:
- **Tailwind CSS v4**: Rust 기반 엔진으로 빌드 속도 대폭 향상
- **shadcn/ui**: 접근성 준수 컴포넌트, 커스터마이징 용이
- Design token 시스템으로 일관된 디자인 언어 구축

**Alternatives Considered**:
- styled-components: CSS-in-JS 런타임 오버헤드, 빌드 시간 증가
- Mantine: 커스터마이징 제약, 디자인 자유도 제한

#### **Decision**: react-hot-toast
**Rationale**:
- 경량 토스트 라이브러리 (~3KB)
- 접근성 지원 (ARIA 라벨, 스크린 리더 호환)
- 사용자 정의 스타일링 지원

**Alternatives Considered**:
- react-toastify: 더 무거운 번들 크기 (~15KB)
- 네이티브 브라우저 알림: 브라우저 호환성 이슈

### Backend Architecture Research

#### **Decision**: Node.js + Express.js
**Rationale**:
- JavaScript/TypeScript 통합 개발 환경으로 개발자 생산성 향상
- 비동기 I/O로 ML 모델 호출 시 블로킹 없는 처리
- 풍부한 생태계와 ML 라이브러리 (TensorFlow.js, ONNX.js) 지원

**Alternatives Considered**:
- Python + FastAPI: ML 생태계는 강력하나 별도 언어 스택 관리 필요
- Go + Fiber: 성능은 우수하나 ML 라이브러리 생태계 부족
- Rust + Axum: 최고 성능이지만 개발 속도와 러닝 커브 측면에서 불리

#### **Decision**: TypeScript 전면 도입
**Rationale**:
- 프론트엔드와 동일한 타입 시스템으로 API 계약 공유
- 런타임 에러 사전 방지, 리팩터링 안전성 보장
- zod 스키마로 API 입출력 타입 검증 자동화

**Alternatives Considered**:
- JavaScript: 빠른 개발이지만 타입 안전성 부족으로 장기 유지보수 리스크
- JSDoc: 타입 표현 한계, IDE 지원 제한적

### AI/ML Integration Research

#### **Decision**: 경량 모델 + 규칙 기반 하이브리드
**Rationale**:
- 브라우저/서버 모두 실행 가능한 경량 모델 (ONNX.js)
- 한국어 특화 규칙으로 모델 한계 보완
- 오프라인 실행 가능, 프라이버시 보호 극대화

**Alternatives Considered**:
- OpenAI API: 정확도 높지만 외부 의존성, 비용, 프라이버시 우려
- 대형 로컬 모델: 리소스 요구량 과다, 실시간 처리 어려움
- 완전 규칙 기반: 정확도 한계, 복잡한 패턴 탐지 어려움

#### **Decision**: TensorFlow.js/ONNX.js Runtime
**Rationale**:
- 클라이언트 사이드 추론으로 서버 부하 분산
- 실시간 처리 가능 (WebGL 가속)
- 모델 버전 관리와 A/B 테스트 용이

**Alternatives Considered**:
- 서버 사이드 Python: 정확도 높지만 서버 리소스 집약적
- WASM + C++: 최고 성능이지만 개발 복잡도 과다

### Performance Optimization Research

#### **Decision**: Progressive Web App (PWA) 적용
**Rationale**:
- Service Worker로 모델 파일 캐싱, 오프라인 실행
- 앱과 유사한 사용자 경험, 설치 가능
- Push 알림으로 사용자 재방문 유도

**Alternatives Considered**:
- 일반 웹앱: 네트워크 의존성, 로딩 시간 증가
- 네이티브 앱: 개발 및 배포 복잡도 과다

#### **Decision**: Code Splitting + Lazy Loading
**Rationale**:
- 라우트 기반 코드 분할로 초기 로딩 시간 단축
- ML 모델은 필요 시점에만 로드 (Dynamic Import)
- Tree Shaking으로 미사용 코드 제거

**Performance Targets**:
- **초기 로딩**: 1.5초 이하 (3G 네트워크 기준)
- **Lite 모드**: 1,000자 분석 2초 이하
- **Pro 모드**: 1,000자 분석 5초 이하
- **Bundle Size**: 초기 < 500KB, 총 < 2MB

### Security & Privacy Research

#### **Decision**: 클라이언트 사이드 처리 우선
**Rationale**:
- 사용자 텍스트가 서버로 전송되지 않아 프라이버시 보호
- GDPR, 개인정보보호법 준수 용이
- 서버 로그에 민감 정보 저장 위험 제거

**Security Measures**:
- **CSP (Content Security Policy)**: XSS 공격 방지
- **HTTPS 강제**: 모든 통신 암호화
- **SRI (Subresource Integrity)**: CDN 무결성 검증
- **환경 변수**: API 키, 설정값 분리

### Testing Strategy Foundation

#### **Decision**: Vitest + Testing Library + Playwright
**Rationale**:
- **Vitest**: Vite 네이티브 지원, Jest 호환 API, 빠른 실행
- **@testing-library/react**: 사용자 중심 테스트, 접근성 검증
- **Playwright**: 크로스 브라우저 E2E, 시각적 회귀 테스트

**Test Pyramid Structure**:
```
E2E Tests (10%)
├── 사용자 플로우: 텍스트 입력 → 분석 → 결과 확인
├── 브라우저 호환성: Chrome, Firefox, Safari
└── 성능 테스트: Lite/Pro 모드 시간 측정

Integration Tests (20%)
├── API 계약 테스트
├── 컴포넌트 통합 테스트
└── 상태 관리 테스트

Unit Tests (70%)
├── 순수 함수 (유틸리티, 계산 로직)
├── 커스텀 훅
├── 컴포넌트 로직
└── API 클라이언트
```

#### **Coverage Requirements**:
- **전체**: 80% 라인/브랜치 커버리지
- **핵심 경로**: 100% 커버리지 필수
  - AI 확률 계산 로직
  - 문체 개선 제안 생성
  - 프라이버시 설정 토글
- **Edge Cases**: 빈 입력, 1000자+ 장문, 특수문자 처리

### Architecture Patterns Analysis

#### **Decision**: Feature-Sliced Design (FSD)
**Rationale**:
- 기능별 폴더 구성으로 응집도 극대화
- 레이어별 의존성 규칙으로 결합도 최소화
- 확장성과 유지보수성 균형

**Folder Structure**:
```
src/
├── app/           # 앱 설정, 라우터, 전역 스타일
├── pages/         # 페이지 컴포넌트 (라우트별)
├── widgets/       # 독립적인 UI 블록 (헤더, 사이드바)
├── features/      # 비즈니스 기능 (텍스트 분석, 결과 표시)
├── entities/      # 비즈니스 엔티티 (분석 결과, 사용자 설정)
├── shared/        # 재사용 가능한 코드 (UI 키트, 유틸)
```

**Alternatives Considered**:
- Atomic Design: 추상화 수준이 높아 오버엔지니어링 위험
- Domain-Driven Design: 단일 도메인 프로젝트에는 과도한 복잡성

#### **Decision**: 의존성 주입 패턴
**Rationale**:
- 테스트 가능성 향상 (Mock 주입 용이)
- 모듈 간 결합도 감소
- 설정 변경 시 유연성 제공

**Implementation**:
- React Context로 서비스 주입
- Custom Hook으로 의존성 추상화
- Interface 기반 서비스 계약

### Development Workflow Research

#### **Decision**: Git Flow 변형 (Feature Branch)
**Rationale**:
- main 브랜치 안정성 보장
- Feature 브랜치로 작업 격리
- PR 기반 코드 리뷰 강제

**Branch Strategy**:
```
main              # 프로덕션 배포 브랜치
├── develop       # 개발 통합 브랜치
├── feature/xxx   # 기능 개발 브랜치
├── bugfix/xxx    # 버그 수정 브랜치
└── release/vx.x  # 릴리스 준비 브랜치
```

#### **Decision**: 자동화된 CI/CD 파이프라인
**Rationale**:
- 일관된 품질 게이트 적용
- 인적 오류 방지
- 빠른 피드백 루프 구축

**Pipeline Steps**:
1. `pnpm test` - 단위/통합 테스트 실행
2. `pnpm lint` - ESLint 검사 (max-warnings=0)
3. `pnpm typecheck` - TypeScript 타입 검사
4. `pnpm build` - 프로덕션 빌드 검증
5. `pnpm test:e2e` - E2E 테스트 (main 머지 전)

### Deployment Strategy Research

#### **Decision**: Vercel + Docker 하이브리드
**Rationale**:
- **Frontend (Vercel)**: Edge 배포로 글로벌 성능 최적화
- **Backend (Docker)**: 컨테이너화로 환경 일관성 보장
- **모델 파일**: CDN 분리로 캐싱 최적화

**Alternatives Considered**:
- Netlify: Vercel 대비 빌드 속도 및 Edge 기능 제한적
- AWS S3 + CloudFront: 설정 복잡도 높음, 관리 오버헤드
- 완전 도커화: 프론트엔드 정적 파일 서빙에 비효율적

#### **Decision**: 환경별 설정 분리
**Rationale**:
- 개발/스테이징/프로덕션 환경 격리
- 모델 버전, API 엔드포인트 환경별 관리
- 보안 설정 (HTTPS, CSP) 환경별 적용

**Environment Configuration**:
```
.env.local        # 로컬 개발 (Git 제외)
.env.development  # 개발 환경
.env.staging      # 스테이징 환경
.env.production   # 프로덕션 환경
```

## Risk Assessment & Mitigation

### Technical Risks

#### **High Risk**: AI 모델 정확도 부족
**Mitigation**:
- 규칙 기반 로직으로 보완
- 다중 모델 앙상블 적용
- 사용자 피드백 수집으로 지속 개선

#### **Medium Risk**: 성능 목표 미달성
**Mitigation**:
- Web Workers로 메인 스레드 블로킹 방지
- Progressive Loading으로 인식 성능 개선
- 클라이언트/서버 처리 비율 조정

#### **Medium Risk**: 브라우저 호환성 이슈
**Mitigation**:
- Polyfill 적용 (ES6+ 기능)
- Graceful Degradation 구현
- 크로스 브라우저 E2E 테스트

### Business Risks

#### **Low Risk**: 과도한 기술 스택 복잡도
**Mitigation**:
- 헌법 기반 오버엔지니어링 방지
- 점진적 기능 추가 (MVP 우선)
- 정기적 기술 부채 리뷰

## Next Steps (Phase 1)

1. **데이터 모델 설계** (`data-model.md`)
   - AI 분석 결과 엔티티
   - 텍스트 메트릭 구조
   - 개선 제안 스키마

2. **API 계약 정의** (`contracts/`)
   - REST API 명세서 (OpenAPI)
   - 요청/응답 스키마 정의
   - 에러 코드 체계

3. **퀵스타트 가이드** (`quickstart.md`)
   - 개발 환경 설정 절차
   - 첫 번째 기능 테스트 시나리오
   - 배포 확인 단계

4. **에이전트별 컨텍스트** (`CLAUDE.md`)
   - Claude Code 전용 개발 가이드
   - 프로젝트별 커스텀 설정
   - 기술 스택 활용 패턴

## Constitution Compliance Check

### ✅ TDD 준수
- 모든 기능에 테스트 우선 작성 계획 수립
- Red-Green-Refactor 사이클 명시적 정의
- Unit/Integration/E2E 테스트 전 범위 계획

### ✅ 단순성 검증
- 불필요한 추상화 배제 (Repository 패턴 등 제외)
- 요구사항 범위 내 기술 선택
- YAGNI 원칙 준수한 최소 구현 지향

### ✅ 모듈화 검증
- Feature-Sliced Design으로 레이어 분리
- 단방향 의존성 규칙 적용
- Interface 기반 의존성 주입

### ✅ 품질 기준
- 성능 목표 명시 (Lite ≤2s, Pro ≤5s)
- 재현성 보장 방안 (모델 버전, 시드 고정)
- 한글 에러 메시지 계획

### ✅ 테스트 계획
- 80% 전체 커버리지, 100% 핵심 경로
- Edge Cases 명시적 정의
- E2E 사용자 플로우 시나리오 수립

### ✅ 문서화
- 한글 주석 작성 계획
- 의도/전제/한계/대안 명시 원칙
- ADR 기반 의사결정 기록

**Result**: 모든 헌법 요구사항 준수 ✅

---

**Research Complete**: Phase 0 완료, Phase 1 (Design & Contracts) 진행 준비 완료