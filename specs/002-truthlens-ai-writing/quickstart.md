# TruthLens 개발 환경 설정 가이드

**Phase**: 1 - Design & Contracts
**Date**: 2025-01-27

## 개요

TruthLens AI 작성 확률 분석 웹앱의 개발 환경을 설정하고 첫 번째 기능을 테스트하는 가이드입니다.

## 사전 요구사항

### 필수 소프트웨어
```bash
# Node.js 20+ 설치 확인
node --version  # v20.0.0 이상

# pnpm 패키지 매니저 설치
npm install -g pnpm@latest
pnpm --version  # 8.0.0 이상

# Git 설치 확인
git --version  # 2.30.0 이상
```

### 개발 도구 (권장)
- **VS Code**: TypeScript, ESLint, Prettier 확장 필수
- **Chrome DevTools**: React Developer Tools, Redux DevTools
- **Postman** 또는 **Bruno**: API 테스트용

## 프로젝트 설정

### 1. 저장소 클론 및 의존성 설치
```bash
# 저장소 클론
git clone https://github.com/your-org/truthlens.git
cd truthlens

# 프론트엔드 의존성 설치
cd frontend
pnpm install

# 백엔드 의존성 설치
cd ../backend
pnpm install
```

### 2. 환경 설정 파일 생성
```bash
# 백엔드 환경 설정
cd backend
cp .env.example .env.local

# .env.local 편집 (필수 값 설정)
# PORT=3001
# NODE_ENV=development
# CORS_ORIGIN=http://localhost:5173
# MODEL_CACHE_TTL=3600

# 프론트엔드 환경 설정
cd ../frontend
cp .env.example .env.local

# .env.local 편집
# VITE_API_BASE_URL=http://localhost:3001/api
# VITE_APP_VERSION=1.0.0
```

### 3. TypeScript 설정 검증
```bash
# 백엔드 타입 검사
cd backend
pnpm typecheck

# 프론트엔드 타입 검사
cd ../frontend
pnpm typecheck
```

## 개발 서버 실행

### 터미널 1: 백엔드 서버
```bash
cd backend
pnpm dev

# 예상 출력:
# 🚀 TruthLens API Server running on http://localhost:3001
# 📊 Health check: http://localhost:3001/health
# 📖 API Documentation: http://localhost:3001/docs
```

### 터미널 2: 프론트엔드 서버
```bash
cd frontend
pnpm dev

# 예상 출력:
# 🎨 TruthLens Frontend running on http://localhost:5173
# 🔗 API Server: http://localhost:3001/api
```

### 터미널 3: 테스트 실행 (선택사항)
```bash
# 계약 테스트 실행 (Red 단계 확인)
cd backend
pnpm test:contract

# 예상 출력: 모든 테스트 실패 (API 미구현)
# ✅ 이것은 정상적인 TDD Red 단계입니다!
```

## 첫 번째 기능 테스트

### 1. API Health Check
```bash
# 서버 상태 확인
curl http://localhost:3001/health

# 예상 응답:
# {
#   "status": "ok",
#   "version": "1.0.0",
#   "timestamp": "2025-01-27T10:30:00Z"
# }
```

### 2. 프론트엔드 접속 확인
```bash
# 브라우저에서 접속
open http://localhost:5173

# 또는 curl로 확인
curl -I http://localhost:5173

# 예상 응답: 200 OK
```

### 3. API 문서 확인
```bash
# OpenAPI 문서 확인
open http://localhost:3001/docs

# 또는 JSON 형태로 확인
curl http://localhost:3001/api/openapi.json
```

## 개발 워크플로우

### 1. 기능 개발 시작
```bash
# 새 기능 브랜치 생성
git checkout -b feature/text-analysis

# TDD 사이클 시작: Red
cd backend
pnpm test:watch

# 실패하는 테스트 작성 후 최소 구현 시작
```

### 2. 코드 품질 검사
```bash
# 린트 검사 (오류 0개 필수)
pnpm lint

# 타입 검사
pnpm typecheck

# 테스트 실행
pnpm test

# 빌드 검증
pnpm build
```

### 3. 커밋 전 검증 (헌법 준수)
```bash
# 전체 파이프라인 실행
pnpm verify

# 예상 실행 순서:
# 1. pnpm test      - 단위/통합 테스트
# 2. pnpm lint      - ESLint (max-warnings=0)
# 3. pnpm typecheck - TypeScript 타입 검사
# 4. pnpm build     - 프로덕션 빌드 검증
```

### 4. Git 커밋 (한글 메시지)
```bash
# 커밋 (헌법 준수: 한글 메시지)
git add .
git commit -m "feat: 텍스트 분석 API 기본 구조 구현 - 요청 검증 및 응답 포맷 정의"

# PR 생성
git push origin feature/text-analysis
```

## 트러블슈팅

### 포트 충돌 해결
```bash
# 포트 사용 프로세스 확인
lsof -ti:3001  # 백엔드 포트
lsof -ti:5173  # 프론트엔드 포트

# 프로세스 종료
kill -9 $(lsof -ti:3001)

# 다른 포트 사용 (환경변수로 설정)
PORT=3002 pnpm dev
```

### 의존성 문제 해결
```bash
# 의존성 캐시 정리
pnpm store prune

# node_modules 재설치
rm -rf node_modules pnpm-lock.yaml
pnpm install
```

### TypeScript 오류 해결
```bash
# TypeScript 버전 확인
pnpm tsc --version

# 타입 정의 재생성
pnpm typecheck --build --force

# VSCode TypeScript 서버 재시작
# Command Palette → "TypeScript: Restart TS Server"
```

### 테스트 실패 해결
```bash
# 테스트 캐시 정리
pnpm test --clearCache

# 개별 테스트 실행
pnpm test analyze.contract.test.ts --reporter=verbose

# 테스트 커버리지 확인
pnpm test:coverage
```

## 성능 모니터링

### 개발 서버 메트릭
```bash
# 백엔드 메모리 사용량 모니터링
curl http://localhost:3001/metrics

# 프론트엔드 번들 사이즈 분석
cd frontend
pnpm build
pnpm analyze

# 성능 목표 검증:
# - 초기 로딩: < 1.5초 (3G 기준)
# - 번들 크기: 초기 < 500KB, 총 < 2MB
```

### API 응답 시간 측정
```bash
# curl을 이용한 응답 시간 측정
curl -w "Total time: %{time_total}s\n" \
     -X POST http://localhost:3001/api/analyze \
     -H "Content-Type: application/json" \
     -d '{"text":"테스트 텍스트","mode":"lite"}'

# 성능 목표:
# - Lite 모드: ≤ 2초
# - Pro 모드: ≤ 5초
```

## 배포 준비 검증

### 1. 프로덕션 빌드 테스트
```bash
# 백엔드 프로덕션 빌드
cd backend
pnpm build
pnpm start

# 프론트엔드 프로덕션 빌드
cd frontend
pnpm build
pnpm preview
```

### 2. Docker 컨테이너 테스트 (선택사항)
```bash
# Docker 빌드 및 실행
docker build -t truthlens-backend ./backend
docker run -p 3001:3001 truthlens-backend

docker build -t truthlens-frontend ./frontend
docker run -p 5173:5173 truthlens-frontend
```

### 3. E2E 테스트 실행
```bash
# Playwright E2E 테스트
cd frontend
pnpm test:e2e

# 헤드리스 모드
pnpm test:e2e --headless

# 특정 브라우저 테스트
pnpm test:e2e --project=chromium
```

## 프로젝트 구조 확인

### 예상 디렉터리 구조
```
truthlens/
├── backend/
│   ├── src/
│   │   ├── api/          # REST API 엔드포인트
│   │   ├── services/     # 비즈니스 로직
│   │   ├── models/       # 데이터 모델
│   │   └── utils/        # 유틸리티
│   ├── tests/
│   │   ├── contract/     # API 계약 테스트 ✅
│   │   ├── integration/  # 통합 테스트
│   │   └── unit/         # 단위 테스트
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/          # 앱 설정, 라우터
│   │   ├── pages/        # 페이지 컴포넌트
│   │   ├── widgets/      # UI 위젯
│   │   ├── features/     # 비즈니스 기능
│   │   ├── entities/     # 엔티티
│   │   └── shared/       # 공유 코드
│   ├── tests/
│   │   ├── e2e/         # E2E 테스트
│   │   ├── integration/ # 통합 테스트
│   │   └── unit/        # 단위 테스트
│   └── package.json
└── specs/
    └── 002-truthlens-ai-writing/
        ├── data-model.md     ✅
        ├── contracts/        ✅
        ├── quickstart.md     ✅ (이 파일)
        └── CLAUDE.md         ✅
```

## 헌법 준수 체크리스트

### ✅ TDD 준수
- [ ] Red: 실패하는 테스트 작성 완료
- [ ] Green: 최소 구현으로 테스트 통과
- [ ] Refactor: 코드 품질 개선

### ✅ 품질 기준
- [ ] 린트 에러 0개 (`pnpm lint`)
- [ ] 타입 에러 0개 (`pnpm typecheck`)
- [ ] 테스트 통과 (`pnpm test`)
- [ ] 빌드 성공 (`pnpm build`)

### ✅ 성능 목표
- [ ] Lite 모드 ≤ 2초 달성
- [ ] Pro 모드 ≤ 5초 달성
- [ ] 번들 크기 목표 달성

### ✅ 문서화
- [ ] 한글 주석 작성
- [ ] README 업데이트
- [ ] API 문서 생성

## 다음 단계

1. **Phase 2: 태스크 생성** - `/tasks` 명령으로 구현 태스크 계획 수립
2. **TDD 시작** - 실패하는 테스트를 Green으로 전환
3. **MVP 구현** - 기본 텍스트 분석 기능 개발
4. **성능 최적화** - 응답 시간 목표 달성
5. **배포 준비** - 프로덕션 환경 설정

## 도움말

### 문서 링크
- [헌법 문서](../../.specify/memory/constitution.md) - 개발 규칙과 원칙
- [기술 스택 연구](./research.md) - 아키텍처 결정 근거
- [데이터 모델](./data-model.md) - 핵심 엔티티 정의
- [API 계약](./contracts/analyze.openapi.yaml) - REST API 명세

### 커뮤니티
- **이슈 트래커**: GitHub Issues로 버그 신고 및 기능 요청
- **토론**: GitHub Discussions로 기술 토론 참여
- **코드 리뷰**: PR로 코드 품질 향상에 기여

---

**상태**: Phase 1 Complete - 개발 환경 설정 가이드 완료 ✅
**다음**: Phase 2 태스크 생성으로 구현 계획 수립 준비