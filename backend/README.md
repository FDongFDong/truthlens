# TruthLens Backend

TruthLens AI 기반 팩트체킹 플랫폼의 백엔드 API 서버입니다.

## 🚀 기술 스택

- **Runtime**: Node.js 20+
- **Framework**: Express.js 4.x
- **Language**: TypeScript 5.x
- **Testing**: Vitest
- **Linting**: ESLint + Prettier
- **Security**: Helmet, CORS, Rate Limiting
- **Logging**: Winston
- **Validation**: Zod

## 📁 프로젝트 구조

```
backend/
├── src/
│   ├── models/          # 데이터 모델
│   ├── services/        # 비즈니스 로직
│   ├── routes/          # API 엔드포인트
│   ├── middleware/      # Express 미들웨어
│   ├── utils/           # 유틸리티 함수
│   ├── types/           # TypeScript 타입 정의
│   └── index.ts         # 애플리케이션 진입점
├── tests/
│   ├── unit/            # 단위 테스트
│   ├── integration/     # 통합 테스트
│   ├── contract/        # 계약 테스트
│   └── helpers/         # 테스트 헬퍼
├── dist/                # 빌드 결과물
├── logs/                # 로그 파일 (프로덕션)
└── coverage/            # 테스트 커버리지
```

## 🛠️ 개발 환경 설정

### 1. 의존성 설치

```bash
npm install
```

### 2. 환경 변수 설정

```bash
cp .env.example .env
# .env 파일을 수정하여 환경에 맞는 값으로 설정
```

### 3. 개발 서버 시작

```bash
npm run dev
```

서버가 `http://localhost:3000`에서 시작됩니다.

## 📋 NPM 스크립트

### 개발
- `npm run dev` - 개발 서버 시작 (hot reload)
- `npm run build` - TypeScript 빌드
- `npm run start` - 프로덕션 서버 시작

### 테스트
- `npm test` - 단위/통합 테스트 실행
- `npm run test:watch` - 테스트 감시 모드
- `npm run test:coverage` - 커버리지 포함 테스트
- `npm run test:ui` - Vitest UI 모드

### 코드 품질
- `npm run lint` - ESLint 검사
- `npm run lint:fix` - ESLint 자동 수정
- `npm run format` - Prettier 포맷팅
- `npm run type-check` - TypeScript 타입 검사

## 🔧 환경 변수

| 변수명 | 설명 | 기본값 |
|--------|------|---------|
| `NODE_ENV` | 실행 환경 | `development` |
| `PORT` | 서버 포트 | `3000` |
| `HOST` | 서버 호스트 | `localhost` |
| `LOG_LEVEL` | 로그 레벨 | `info` |
| `JWT_SECRET` | JWT 시크릿 키 | (필수 설정) |
| `ALLOWED_ORIGINS` | CORS 허용 도메인 | `http://localhost:3000` |
| `RATE_LIMIT_MAX_REQUESTS` | 레이트 리미트 최대 요청 | `100` |

## 🏥 헬스체크 엔드포인트

### 기본 헬스체크
```
GET /health
```

시스템 전반적인 상태 정보를 반환합니다.

### 라이브니스 프로브 (Kubernetes)
```
GET /health/live
```

애플리케이션이 살아있는지 확인합니다.

### 레디니스 프로브 (Kubernetes)
```
GET /health/ready
```

애플리케이션이 요청을 처리할 준비가 되었는지 확인합니다.

### 상세 메트릭
```
GET /health/metrics
```

시스템 리소스 및 성능 메트릭을 반환합니다.

## 🔒 보안 기능

- **Helmet**: 보안 헤더 설정
- **CORS**: Cross-Origin 요청 제어
- **Rate Limiting**: API 요청 제한
- **Input Validation**: Zod 스키마 검증
- **Secure Logging**: 민감 정보 필터링

## 📊 모니터링 & 로깅

### 로그 레벨
- `error`: 에러 상황
- `warn`: 경고 (성능, 보안 이슈)
- `info`: 일반 정보 (요청/응답)
- `debug`: 디버깅 정보

### 로그 형식
- **개발환경**: 컬러 콘솔 출력
- **프로덕션**: 구조화된 JSON 로그

## 🧪 테스트

### 테스트 전략
- **단위 테스트**: 개별 함수/클래스 테스트
- **통합 테스트**: API 엔드포인트 테스트
- **계약 테스트**: 외부 API 계약 검증

### 커버리지 목표
- **전체 커버리지**: 80% 이상
- **핵심 모듈**: 100% (services, middleware/security)

### 테스트 실행
```bash
# 전체 테스트
npm test

# 특정 파일만 테스트
npm test -- health.test.ts

# 커버리지 포함
npm run test:coverage
```

## 🚀 배포

### Docker
```bash
# 이미지 빌드
docker build -t truthlens-backend .

# 컨테이너 실행
docker run -p 3000:3000 truthlens-backend
```

### PM2 (Node.js 프로세스 관리)
```bash
# 설치
npm install -g pm2

# 시작
pm2 start dist/index.js --name "truthlens-backend"

# 모니터링
pm2 monit
```

## 📈 성능 목표

- **Lite 모드**: ≤2초 (1000자 기준)
- **Pro 모드**: ≤5초 (1000자 기준)
- **API 응답**: ≤200ms (일반 요청)
- **헬스체크**: ≤50ms

## 🤝 기여 가이드

1. 이슈 생성 및 논의
2. 브랜치 생성: `feature/기능명` 또는 `fix/버그명`
3. TDD 원칙에 따른 개발
4. 테스트 작성 및 실행
5. 코드 품질 검사: `npm run lint`
6. Pull Request 생성

## 📝 라이선스

MIT License - 자세한 내용은 [LICENSE](../LICENSE) 파일을 참조하세요.