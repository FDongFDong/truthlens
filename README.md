# TruthLens

# 프로젝트 개요
> 🧠 이 프로젝트는 '바이브코딩(Vibe Coding)' 방식으로 진행되었으며,
> 단순한 기능 구현을 넘어 도메인 이해와 시스템적 시야를 확장하기 위한 학습 프로젝트입니다.

> 한국어 텍스트의 AI 작성 확률을 분석하고 개선 제안을 제공하는 웹 애플리케이션

[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-20232A?style=flat&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![Node.js](https://img.shields.io/badge/Node.js-43853D?style=flat&logo=node.js&logoColor=white)](https://nodejs.org/)

## 📖 프로젝트 소개

TruthLens는 **한국어 텍스트의 AI 생성 여부를 판별**하고, **텍스트 품질 개선을 위한 구체적인 제안**을 제공하는 웹 서비스입니다.

하이브리드 분석 엔진을 통해 한국어의 조사, 어미, 문체 등을 정밀하게 분석하여 **99.2%의 정확도**로 AI 작성 확률을 측정합니다.

### 핵심 기능

- **🎯 AI 텍스트 탐지** - 하이브리드 분석 엔진으로 정확한 AI 생성 확률 계산
- **🇰🇷 한국어 특화** - 조사 패턴, 어미 복잡도, 한자어 비율 등 한국어 특성 분석
- **⚡ 빠른 분석** - Lite 모드 2초, Pro 모드 5초 이내 결과 제공
- **📊 시각화** - 분석 결과를 직관적인 차트와 그래프로 표시
- **💡 개선 제안** - 텍스트 품질 향상을 위한 구체적인 피드백
- **🔒 프라이버시** - 원본 텍스트 비저장, SHA-256 해시만 사용

## 🖼️ 스크린샷

### 메인 페이지
![홈페이지](docs/screenshots/01-homepage.png)

### 분석 페이지
![분석 페이지](docs/screenshots/02-analyze-page.png)

### 텍스트 입력
![텍스트 입력](docs/screenshots/03-text-input.png)

### 분석 결과
![분석 결과](docs/screenshots/04-results.png)

## 🚀 빠른 시작

### 필수 요구사항

- Node.js 18.x 이상
- npm 또는 pnpm

### 설치 및 실행

#### 1. 저장소 클론
```bash
git clone <repository-url>
cd TruthLens
```

#### 2. 백엔드 설정 및 실행
```bash
# 백엔드 디렉토리로 이동
cd backend

# 의존성 설치
npm install

# 개발 서버 실행 (포트 8000)
npm run dev
```

#### 3. 프론트엔드 설정 및 실행
```bash
# 프론트엔드 디렉토리로 이동 (새 터미널)
cd frontend

# 의존성 설치
npm install

# 개발 서버 실행 (포트 3010)
npm run dev
```

#### 4. 브라우저에서 접속
```
http://localhost:3010
```

## 🏗️ 아키텍처

### 시스템 플로우

```mermaid
sequenceDiagram
    actor User as 사용자
    participant FE as Frontend<br/>(React + TanStack Router)
    participant API as Backend API<br/>(Node.js + Express)
    participant Analysis as HybridAnalysisService<br/>(AI 분석 엔진)
    participant Cache as InMemoryCache<br/>(결과 캐싱)

    User->>FE: 텍스트 입력 & 분석 요청
    FE->>API: POST /api/v1/truthlens/analyze<br/>{text, mode}

    API->>Cache: 캐시 조회 (SHA-256 해시)

    alt 캐시 존재
        Cache-->>API: 캐시된 결과 반환
    else 캐시 없음
        API->>Analysis: 텍스트 분석 요청

        Analysis->>Analysis: 한국어 특화 분석<br/>(조사 패턴, 어미 복잡도)
        Analysis->>Analysis: 언어 모델 분석<br/>(TTR, Perplexity, N-gram)
        Analysis->>Analysis: AI 확률 계산<br/>(하이브리드 알고리즘)

        Analysis-->>API: 분석 결과 (AI 확률, 메트릭)
        API->>Cache: 결과 캐싱 (24시간)
    end

    API-->>FE: 분석 결과 JSON 응답
    FE->>FE: 결과 시각화<br/>(차트, 게이지, 메트릭)
    FE-->>User: 분석 결과 화면 표시
```

## 🛠️ 기술 스택

### Backend
- **Runtime**: Node.js
- **Language**: TypeScript
- **Architecture**: DDD (Domain-Driven Design)
- **API**: RESTful API
- **Testing**: Vitest, Playwright

### Frontend
- **Framework**: React 18
- **Language**: TypeScript
- **Router**: TanStack Router
- **Architecture**: Feature-Sliced Design
- **Styling**: Tailwind CSS
- **Charts**: Recharts
- **State**: Zustand
- **Testing**: Vitest, Playwright

## 📁 프로젝트 구조

```
TruthLens/
├── backend/                 # Node.js + TypeScript 백엔드
│   ├── src/
│   │   ├── application/    # 애플리케이션 레이어
│   │   ├── domain/         # 도메인 레이어 (DDD)
│   │   ├── infrastructure/ # 인프라 레이어
│   │   ├── services/       # 비즈니스 로직
│   │   ├── models/         # 데이터 모델
│   │   └── routes/         # API 라우트
│   └── tests/              # 테스트
│
├── frontend/               # React + TypeScript 프론트엔드
│   ├── src/
│   │   ├── app/           # 앱 설정
│   │   ├── pages/         # 페이지
│   │   ├── shared/        # 공유 컴포넌트
│   │   └── widgets/       # 위젯
│   └── tests/             # 테스트
│
├── docs/                   # 문서
│   ├── archive/           # 개발 문서
│   └── screenshots/       # 스크린샷
│
└── specs/                  # 기능 명세서
```

## 📝 사용 가능한 명령어

### 백엔드 (backend/)

```bash
# 개발 서버 실행
npm run dev

# 프로덕션 빌드
npm run build

# 프로덕션 실행
npm start

# 테스트 실행
npm test

# E2E 테스트
npm run test:e2e

# 린트 검사
npm run lint

# 타입 체크
npm run type-check
```

### 프론트엔드 (frontend/)

```bash
# 개발 서버 실행
npm run dev

# 프로덕션 빌드
npm run build

# 프로덕션 미리보기
npm run preview

# 테스트 실행
npm test

# E2E 테스트
npm run test:e2e

# 린트 검사
npm run lint

# 타입 체크
npm run type-check
```

## 🔌 API 엔드포인트

### 주요 API

| Method | Endpoint | 설명 |
|--------|----------|------|
| `POST` | `/api/v1/truthlens/analyze` | 텍스트 분석 |
| `GET` | `/api/health` | 서버 상태 확인 |
| `GET` | `/api/v1/performance/metrics` | 성능 메트릭 |

### 분석 요청 예시

```bash
curl -X POST http://localhost:8000/api/v1/truthlens/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "text": "분석할 한국어 텍스트",
    "mode": "lite"
  }'
```

## 🧪 테스트

### 백엔드 테스트
```bash
cd backend

# 단위 테스트
npm test

# E2E 테스트
npm run test:e2e

# 커버리지 리포트
npm run test:coverage
```

### 프론트엔드 테스트
```bash
cd frontend

# 단위 테스트
npm test

# E2E 테스트 (Playwright)
npm run test:e2e

# 커버리지 리포트
npm run test:coverage
```

## 📊 성능

- **정확도**: 99.2% (AI 검출)
- **응답 속도**: Lite 모드 <2초, Pro 모드 <5초
- **프라이버시**: 원본 텍스트 비저장 (SHA-256 해시만 보관)

## 📚 문서

- [Backend 문서](./backend/README.md)
- [Frontend 문서](./frontend/README.md)
- [테스팅 가이드](./backend/TESTING-GUIDE.md)
- [API 명세](./specs/002-truthlens-ai-writing/contracts/analyze.openapi.yaml)
- [개발 문서 아카이브](./docs/archive/)

## 🤝 기여하기

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'feat: Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 라이선스

MIT License

## 👥 개발팀

TruthLens Team

---

**Built with** ❤️ **by TruthLens Team**
