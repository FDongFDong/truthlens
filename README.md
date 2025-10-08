# TruthLens

AI 기반 텍스트 분석 플랫폼 - 한국어 텍스트의 AI 생성 여부를 탐지하고 개선 제안을 제공합니다.

## 🚀 프로젝트 개요

TruthLens는 한국어 텍스트를 분석하여 AI가 생성했을 가능성을 판별하고, 텍스트 품질 개선을 위한 구체적인 제안을 제공하는 웹 애플리케이션입니다.

### 주요 기능

- **AI 텍스트 탐지**: 하이브리드 분석 엔진을 통한 정확한 AI 생성 확률 계산
- **한국어 특화 분석**: 한국어 특성을 고려한 언어 패턴 및 문법 분석
- **실시간 시각화**: 분석 결과를 직관적인 차트와 그래프로 표시
- **개선 제안**: 텍스트 품질 향상을 위한 구체적인 피드백 제공
- **Lite/Pro 모드**: 빠른 분석과 심층 분석 선택 가능

## 📁 프로젝트 구조

```
TruthLens/
├── backend/                 # Node.js + TypeScript 백엔드
│   ├── src/
│   │   ├── application/    # 애플리케이션 레이어
│   │   ├── domain/         # 도메인 레이어 (DDD)
│   │   ├── infrastructure/ # 인프라스트럭처 레이어
│   │   ├── services/       # 비즈니스 로직 서비스
│   │   ├── models/         # 데이터 모델
│   │   └── routes/         # API 라우트
│   └── tests/              # 테스트 파일
│
├── frontend/               # React + TypeScript 프론트엔드
│   ├── src/
│   │   ├── app/           # 앱 설정 및 라우터
│   │   ├── pages/         # 페이지 컴포넌트
│   │   ├── shared/        # 공유 컴포넌트 및 유틸
│   │   └── widgets/       # 위젯 컴포넌트
│   └── tests/             # 테스트 파일
│
├── docs/                   # 프로젝트 문서
│   └── archive/           # 과거 개발 문서 아카이브
│
└── specs/                  # 기능 명세서
```

## 🛠️ 기술 스택

### Backend
- **Runtime**: Node.js
- **Language**: TypeScript
- **Architecture**: DDD (Domain-Driven Design)
- **Testing**: Vitest, Playwright
- **API**: RESTful API

### Frontend
- **Framework**: React 18
- **Language**: TypeScript
- **Router**: TanStack Router
- **Architecture**: Feature-Sliced Design
- **Styling**: Tailwind CSS
- **Charts**: Recharts
- **State Management**: Zustand
- **Testing**: Vitest, Playwright

## 🚀 시작하기

### 필수 요구사항

- Node.js 18.x 이상
- npm 또는 pnpm

### 설치 및 실행

#### 1. 저장소 클론
```bash
git clone <repository-url>
cd TruthLens
```

#### 2. 의존성 설치

**백엔드**
```bash
cd backend
npm install
```

**프론트엔드**
```bash
cd frontend
npm install
```

#### 3. 환경 변수 설정

**백엔드** (.env 파일 생성)
```bash
cp backend/.env.example backend/.env
```

**프론트엔드** (.env 파일 생성)
```bash
cp frontend/.env.example frontend/.env
```

#### 4. 개발 서버 실행

**백엔드** (포트 8000)
```bash
cd backend
npm run dev
```

**프론트엔드** (포트 3010)
```bash
cd frontend
npm run dev
```

#### 5. 브라우저에서 접속
```
http://localhost:3010
```

## 📝 API 문서

### 주요 엔드포인트

- `POST /api/v1/truthlens/analyze` - 텍스트 분석
- `GET /api/health` - 서버 상태 확인
- `GET /api/v1/performance/metrics` - 성능 메트릭 조회

자세한 API 명세는 `specs/002-truthlens-ai-writing/contracts/` 참조

## 🧪 테스트

### 백엔드 테스트
```bash
cd backend
npm test                    # 단위 테스트
npm run test:e2e           # E2E 테스트
npm run test:coverage      # 커버리지 리포트
```

### 프론트엔드 테스트
```bash
cd frontend
npm test                    # 단위 테스트
npm run test:e2e           # E2E 테스트 (Playwright)
npm run test:coverage      # 커버리지 리포트
```

## 📊 프로젝트 상태

### 완료된 기능
- ✅ AI 텍스트 탐지 엔진 (하이브리드 분석)
- ✅ 한국어 특화 언어 분석
- ✅ 실시간 결과 시각화
- ✅ Lite/Pro 분석 모드
- ✅ 성능 모니터링 시스템
- ✅ E2E 테스트 자동화

### 개발 중인 기능
- 🔄 사용자 인증 시스템
- 🔄 분석 히스토리 저장
- 🔄 다국어 지원

## 📚 문서

- [Backend README](./backend/README.md) - 백엔드 상세 문서
- [Frontend README](./frontend/README.md) - 프론트엔드 상세 문서
- [Testing Guide](./backend/TESTING-GUIDE.md) - 테스트 가이드
- [API Specification](./specs/002-truthlens-ai-writing/contracts/analyze.openapi.yaml) - OpenAPI 명세
- [Architecture Archive](./docs/archive/) - 과거 개발 문서

## 🤝 기여하기

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 라이선스

이 프로젝트는 MIT 라이선스를 따릅니다.

## 👥 팀

TruthLens Team

---

**Built with** ❤️ **and** ☕ **by TruthLens Team**
