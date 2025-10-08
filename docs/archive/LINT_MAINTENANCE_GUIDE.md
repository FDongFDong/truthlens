# TruthLens Lint 유지보수 가이드

## 🎯 목적
TruthLens 프로젝트의 ESLint 설정을 장기적으로 유지보수하고 개선하기 위한 실무 가이드

## 📋 일일 체크리스트

### 개발자 개인 워크플로우
```bash
# 개발 시작 전
npm run lint:check                    # 전체 상태 확인
git pull origin main                  # 최신 코드 동기화

# 개발 중
npm run lint:fix                      # 자동 수정 적용
git add . && git commit -m "fix: lint"  # 린트 수정 커밋

# 푸시 전
npm run lint:check                    # 최종 검증
npm run typecheck                     # 타입 체크
```

### 팀 리드 주간 체크리스트
- [ ] 전체 프로젝트 `npm run lint:check` 실행
- [ ] LINT_STATUS.md 업데이트 확인
- [ ] 새로운 lint 에러 패턴 분석
- [ ] ESLint 규칙 조정 필요성 검토

## 🔧 문제 해결 매뉴얼

### 1. 새로운 Lint 에러 발생시

#### Step 1: 에러 분석
```bash
cd frontend  # 또는 backend
npm run lint
```

에러 메시지에서 확인할 것:
- **규칙 이름**: `@typescript-eslint/no-explicit-any`
- **파일 위치**: `src/components/Button.tsx:15:8`
- **에러 내용**: `Unexpected any. Specify a different type`

#### Step 2: 해결 방법 선택

**우선순위 1: 코드 수정** (95% 경우)
```typescript
// ❌ Before
const data: any = response;

// ✅ After
interface ResponseData {
  id: string;
  name: string;
}
const data: ResponseData = response;
```

**우선순위 2: 파일별 규칙 해제** (4% 경우)
```typescript
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const data: any = legacyApiResponse; // 레거시 API 호환성 때문에 불가피
```

**우선순위 3: 전역 규칙 수정** (1% 경우)
```javascript
// eslint.config.js
rules: {
  '@typescript-eslint/no-explicit-any': 'warn', // error → warn으로 완화
}
```

#### Step 3: 검증 및 문서화
```bash
npm run lint                          # 수정 확인
git commit -m "fix: resolve lint error in Button component"
# LINT_STATUS.md에 변경사항 기록
```

### 2. 성능 문제 (Lint 실행 시간 > 30초)

#### 원인 진단
```bash
time npm run lint                     # 실행 시간 측정
npm run lint -- --debug              # 상세 디버그 정보
```

#### 해결 방법
1. **캐시 클리어**
   ```bash
   rm -rf node_modules/.cache
   npm run lint
   ```

2. **파일 제외 확장**
   ```javascript
   // eslint.config.js
   ignores: [
     'dist/**',
     'node_modules/**',
     '**/*.generated.ts',  // 생성된 파일 제외
     'coverage/**'
   ]
   ```

3. **병렬 처리 활성화**
   ```json
   // package.json
   "lint": "eslint . --cache --max-warnings=0"
   ```

### 3. 백엔드 config.ts 문제 해결

현재 상황: `src/utils/config.ts`가 ESLint ignores에 포함됨

#### 단계별 해결 계획

**Phase 1: 환경변수 타입 정의** (우선순위: 높음)
```typescript
// src/types/env.d.ts 생성
declare global {
  namespace NodeJS {
    interface ProcessEnv {
      NODE_ENV: 'development' | 'production' | 'test';
      PORT: string;
      DATABASE_URL: string;
      JWT_SECRET: string;
      API_KEY: string;
    }
  }
}

export {};
```

**Phase 2: Zod 스키마 기반 검증** (우선순위: 중간)
```typescript
// src/utils/config.ts
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']),
  PORT: z.string().transform(Number),
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
});

export const config = envSchema.parse(process.env);
```

**Phase 3: ESLint ignores 제거** (우선순위: 낮음)
```javascript
// eslint.config.js에서 제거
// 'src/utils/config.ts', // 이 줄 삭제
```

### 4. TypeScript Project References 활성화

현재 상태: type-aware 규칙들이 비활성화됨

#### 점진적 활성화 계획

**Step 1: tsconfig.json 최적화**
```json
// tsconfig.json
{
  "compilerOptions": {
    "project": ["./tsconfig.json"],
    "strict": true,
    "noImplicitAny": true
  }
}
```

**Step 2: ESLint 설정 점진 활성화**
```javascript
// eslint.config.js
parserOptions: {
  project: './tsconfig.json', // 주석 해제
},
rules: {
  // 한 번에 하나씩 활성화
  '@typescript-eslint/no-unsafe-assignment': 'warn', // error 전에 warn
}
```

**Step 3: 모듈별 점진 적용**
```javascript
// 핵심 모듈부터 시작
{
  files: ['src/controllers/**/*.ts', 'src/routes/**/*.ts'],
  rules: {
    '@typescript-eslint/no-unsafe-assignment': 'error',
  }
}
```

## 📊 모니터링 및 측정

### 핵심 지표 (KPI)

#### 정량적 지표
```bash
# 매주 실행하여 트렌드 확인
echo "=== Lint 상태 리포트 ===" > lint-report.txt
echo "날짜: $(date)" >> lint-report.txt
echo "프론트엔드 에러:" >> lint-report.txt
cd frontend && npm run lint 2>&1 | grep -c "error" >> ../lint-report.txt
echo "백엔드 에러:" >> lint-report.txt
cd ../backend && npm run lint 2>&1 | grep -c "error" >> ../lint-report.txt
```

**목표 지표**:
- 에러 수: 0개 유지
- 워닝 수: <10개
- Lint 실행 시간: <30초
- 타입 커버리지: >90%

#### 정성적 지표
- **개발 속도**: IDE 자동완성 품질
- **버그 감소율**: 런타임 에러 빈도
- **코드 리뷰 효율성**: 스타일 관련 리뷰 감소
- **팀 만족도**: 개발자 피드백

### 정기 점검 스케줄

#### 매일 (자동화)
- CI/CD에서 lint 검사 실행
- 에러 발생시 Slack 알림

#### 매주 (팀 리드)
- 전체 프로젝트 lint 상태 확인
- 새로운 패턴 에러 분석
- ESLint 규칙 조정 검토

#### 매월 (기술 팀)
- ESLint 버전 업그레이드 검토
- 새로운 플러그인 도입 검토
- 성능 최적화 검토

#### 매분기 (아키텍트)
- 전체 lint 전략 재검토
- 타입 시스템 개선 계획
- 도구 체인 업그레이드

## 🛠️ ESLint 커스터마이징 가이드

### 새로운 규칙 추가 절차

#### 1. 필요성 검증
- **문제 정의**: 어떤 코드 품질 문제를 해결하는가?
- **영향 범위**: 얼마나 많은 파일이 영향을 받는가?
- **팀 합의**: 개발팀이 필요성에 동의하는가?

#### 2. 점진적 도입
```javascript
// Phase 1: warn으로 시작
'@typescript-eslint/explicit-function-return-type': 'warn',

// Phase 2: 핵심 모듈만 error
{
  files: ['src/controllers/**/*.ts'],
  rules: {
    '@typescript-eslint/explicit-function-return-type': 'error',
  }
}

// Phase 3: 전체 적용
'@typescript-eslint/explicit-function-return-type': 'error',
```

#### 3. 영향도 평가
```bash
# 새 규칙 적용시 영향받는 파일 수 확인
npm run lint -- --rule @typescript-eslint/explicit-function-return-type:error
```

### 한국어 프로젝트 특화 설정

#### 주석 및 문자열 처리
```javascript
rules: {
  // 한국어 주석 허용
  'spaced-comment': 'off',

  // 한국어 변수명 허용 (선택적)
  '@typescript-eslint/naming-convention': [
    'error',
    {
      selector: 'variable',
      format: ['camelCase', 'UPPER_CASE'],
      // 한글 변수명 허용하지 않음 (코드 일관성)
      filter: {
        regex: '[ㄱ-ㅎ|ㅏ-ㅣ|가-힣]',
        match: false,
      },
    },
  ],
}
```

#### 인코딩 관련 설정
```javascript
// 파일 인코딩 검증
'no-irregular-whitespace': 'off', // 한글 공백 허용
```

## 🚨 비상 계획

### Lint 시스템 완전 실패시

#### 즉시 대응 (5분 내)
```bash
# 모든 lint 규칙 임시 비활성화
echo 'export default [{ ignores: ["**/*"] }];' > eslint.config.js

# CI/CD 우회
git commit -m "fix: temporary disable lint for emergency deployment"
```

#### 복구 계획 (24시간 내)
1. **원인 분석**: 로그 분석, 의존성 충돌 확인
2. **백업 복원**: 이전 버전 ESLint 설정 복원
3. **점진적 복구**: 모듈별로 lint 재활성화
4. **사후 분석**: 실패 원인 문서화 및 예방책 수립

### 의존성 충돌 해결

#### ESLint 버전 충돌
```bash
# 의존성 트리 확인
npm ls eslint
npm ls @typescript-eslint/eslint-plugin

# 강제 버전 고정
npm install eslint@^8.56.0 --save-exact
```

#### Plugin 호환성 문제
```bash
# 플러그인 버전 확인
npm ls eslint-plugin-*

# 호환 버전 설치
npm install eslint-plugin-react-hooks@^4.6.0 --save-exact
```

## 📚 학습 리소스

### 내부 문서
- `LINT_STATUS.md`: 현재 상태 및 성과
- `eslint.config.js`: 설정 파일 주석
- `CI/CD 워크플로우`: `.github/workflows/ci.yml`

### 외부 자료
- [ESLint 공식 문서](https://eslint.org/docs/)
- [TypeScript ESLint](https://typescript-eslint.io/)
- [React ESLint 플러그인](https://github.com/facebook/react/tree/main/packages/eslint-plugin-react-hooks)

### 팀 지식 공유
- **주간 기술 세션**: Lint 규칙 변경사항 공유
- **코드 리뷰**: Best practice 패턴 전파
- **문서화**: 특수 케이스 해결책 문서화

---

**작성일**: 2024-09-28
**마지막 업데이트**: 2024-09-28
**담당자**: 기술팀
**리뷰 주기**: 매월