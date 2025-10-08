# TruthLens 프론트엔드

**한국어 텍스트 AI 작성 확률 분석 웹 애플리케이션**

## 기술 스택

- **React 18** + **TypeScript** + **Vite 5**
- **@tanstack/react-router**: 타입 안전 라우팅
- **@tanstack/react-query**: 서버 상태 관리
- **zustand**: 클라이언트 상태 관리
- **react-hook-form** + **zod**: 폼 검증
- **Tailwind CSS v4** + **shadcn/ui**: 스타일링
- **Vitest** + **Playwright**: 테스트

## 프로젝트 구조 (Feature-Sliced Design)

```
src/
├── app/                 # 앱 설정, 라우터, 전역 스타일
├── pages/               # 페이지 컴포넌트
├── widgets/             # 독립적인 UI 블록
├── features/            # 비즈니스 기능
├── entities/            # 비즈니스 엔티티
├── shared/              # 재사용 가능한 코드
└── mcp/                 # Context7 MCP 호출 유틸
```

## 개발 시작

### 1. 의존성 설치
```bash
pnpm install
```

### 2. 환경 변수 설정
```bash
cp .env.example .env.local
```

### 3. 개발 서버 실행
```bash
pnpm dev
```

## 스크립트

- `pnpm dev`: 개발 서버 실행 (http://localhost:3000)
- `pnpm build`: 프로덕션 빌드
- `pnpm test`: 단위/통합 테스트
- `pnpm test:e2e`: E2E 테스트 (Playwright)
- `pnpm lint`: ESLint 검사
- `pnpm typecheck`: TypeScript 타입 검사

## 코드 품질

### 완료 조건
```bash
pnpm test      # 모든 테스트 통과
pnpm lint      # ESLint 오류 0개
pnpm typecheck # TypeScript 오류 0개
pnpm build     # 빌드 성공
```

### 코드 규칙
- **TDD 엄수**: 테스트 먼저, 구현 나중
- **한글 주석**: 복잡한 로직에 의도/전제/한계/대안 명시
- **Context7 MCP**: 라이브러리 사용 전 문서 조회 필수

## 헌법 (Constitution)

### 절대 규칙
1. **전면 TDD**: 모든 기능은 실패하는 테스트 → 최소 구현 → 리팩터링
2. **한글 주석 필수**: 복잡한 로직에 의도/전제/한계 명시
3. **성능 목표**: Lite ≤2초, Pro ≤5초 (P95)
4. **Context7 MCP**: 모든 라이브러리 사용 전 호출 필수

## 지원 브라우저

- **Desktop**: Chrome 90+, Firefox 88+, Safari 14+, Edge 90+
- **Mobile**: iOS Safari 14+, Android Chrome 90+

## 라이센스

MIT License - 자세한 내용은 [LICENSE](../LICENSE) 파일을 참조하세요.

---

**개발 상태**: 프로젝트 설정 완료 (T002, T006, T008, T010) ✅