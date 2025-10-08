# TruthLens 백엔드 테스트 가이드

## 개요

TruthLens 백엔드는 **TDD(Test-Driven Development) 원칙**에 따라 개발되며, **한국어 AI 검출 특화** 테스트 환경을 제공합니다.

## 테스트 프레임워크 구성

### 핵심 기술 스택
- **Vitest**: 빠르고 현대적인 테스트 프레임워크
- **TypeScript**: 타입 안전성과 개발자 경험 향상
- **Supertest**: HTTP API 테스트
- **ESM**: ES Module 지원

### 성능 목표
- **Lite 모드**: ≤ 2초 (일반적인 텍스트 분석)
- **Pro 모드**: ≤ 5초 (복잡한 텍스트 분석)
- **커버리지**: 전체 80% 이상, 핵심 모듈 100%

## TDD 워크플로우

### Red-Green-Refactor 사이클

#### 1. 🔴 RED Phase - 실패하는 테스트 작성
```bash
npm run test:tdd:red
```

**목표**: 구현하고자 하는 기능의 실패하는 테스트를 먼저 작성

```typescript
// 예시: 한국어 조사 패턴 분석
describe('한국어 조사 패턴 분석 (RED)', () => {
  it('조사 패턴을 올바르게 식별해야 한다', () => {
    // 아직 구현되지 않은 함수 호출
    expect(() => analyzeJosaPattern('안녕하세요')).toThrow('not implemented');
  });
});
```

#### 2. 🟢 GREEN Phase - 최소한의 구현
```bash
npm run test:tdd:green
```

**목표**: 테스트를 통과시키는 최소한의 코드 작성

```typescript
// 최소한의 구현
function analyzeJosaPattern(text: string): number {
  // 간단한 패턴 매칭으로 테스트만 통과
  return text.includes('이') ? 80 : 20;
}
```

#### 3. 🔵 REFACTOR Phase - 코드 개선
```bash
npm run test:tdd:refactor
```

**목표**: 기능을 유지하면서 코드 품질 향상

```typescript
// 개선된 구현
function analyzeJosaPattern(text: string): number {
  const josaPatterns = [/[가-힣]+이\s/, /[가-힣]+가\s/, /[가-힣]+을\s/];
  const matches = josaPatterns.filter(pattern => pattern.test(text));
  return (matches.length / josaPatterns.length) * 100;
}
```

## 테스트 카테고리

### 1. 단위 테스트 (Unit Tests)
```bash
npm run test:unit
```
- 순수 함수와 유틸리티 테스트
- 언어학적 특성 분석 함수
- 데이터 모델 검증

### 2. 통합 테스트 (Integration Tests)
```bash
npm run test:integration
```
- API 엔드포인트 테스트
- 미들웨어 체인 검증
- 데이터베이스 상호작용

### 3. 성능 테스트 (Performance Tests)
```bash
npm run test:performance
```
- 응답 시간 측정
- 메모리 사용량 모니터링
- 동시성 테스트

### 4. 정확도 테스트 (Accuracy Tests)
```bash
npm run test:accuracy
```
- AI 검출 정확도 검증
- 실제 한국어 데이터 기반 테스트
- 문체별 성능 측정

## 한국어 특화 테스트

### 언어학적 특성 테스트

#### 조사(助詞) 패턴 분석
```typescript
describe('조사 패턴 분석', () => {
  it('주격 조사를 정확히 식별해야 한다', () => {
    const result = analyzeJosaPattern('학생이 공부한다.');
    expect(result.hasSubjectParticle).toBe(true);
  });
});
```

#### 어미(語尾) 변화 검증
```typescript
describe('어미 변화 분석', () => {
  it('존댓말 어미를 구분해야 한다', () => {
    const formal = analyzeEomiPattern('안녕하십니까?');
    const casual = analyzeEomiPattern('안녕?');
    expect(formal.formalityLevel).toBeGreaterThan(casual.formalityLevel);
  });
});
```

#### 높임법 사용 분석
```typescript
describe('높임법 분석', () => {
  it('높임법 사용 정도를 측정해야 한다', () => {
    const result = analyzeHonorific('고객님께서 요청하신 서비스');
    expect(result.honorificScore).toBeGreaterThan(80);
  });
});
```

### AI 패턴 검출 테스트

#### 반복적 구조 감지
```typescript
describe('AI 패턴 검출', () => {
  it('반복적인 문장 구조를 감지해야 한다', () => {
    const repetitiveText = `
      이 제품은 뛰어난 성능을 제공합니다.
      이 서비스는 뛰어난 품질을 제공합니다.
      이 솔루션은 뛰어난 가치를 제공합니다.
    `;
    const result = detectAIPatterns(repetitiveText);
    expect(result.repetitiveStructure).toBe(true);
  });
});
```

## 테스트 데이터 관리

### 실제 한국어 텍스트 샘플
- **뉴스 기사체**: 정확한 문법, 객관적 어조
- **블로그 스타일**: 개인적 경험, 감정적 표현
- **학술 논문체**: 복잡한 문장, 전문 용어
- **소셜 미디어**: 줄임말, 이모티콘, 신조어

### 테스트 데이터 생성
```typescript
import { TestDataFactory } from './tests/helpers/test-database';

// 시나리오별 데이터 생성
const basicData = TestDataFactory.createScenarioData('basic');
const performanceData = TestDataFactory.createScenarioData('performance');
const accuracyData = TestDataFactory.createScenarioData('accuracy');
```

## 실행 스크립트

### 기본 테스트 실행
```bash
# 모든 테스트 실행
npm test

# 감시 모드로 실행
npm run test:watch

# 한국어 AI 검출 테스트만 실행
npm run test:korean

# 한국어 테스트 감시 모드
npm run test:korean:watch
```

### TDD 워크플로우 지원
```bash
# TDD 사이클 단계별 실행
npm run test:tdd:red      # RED 단계 테스트
npm run test:tdd:green    # GREEN 단계 테스트
npm run test:tdd:refactor # REFACTOR 단계 테스트

# 전체 TDD 사이클 실행
npm run test:tdd:cycle

# 개발과 테스트 동시 실행
npm run dev:tdd
```

### 커버리지 및 리포트
```bash
# 커버리지 리포트 생성
npm run test:coverage

# HTML 커버리지 리포트 열기
npm run coverage:html

# 한글 커버리지 리포트 생성
npm run coverage:korean-report

# 한글 커버리지 요약 출력
npm run coverage:korean-summary
```

### 품질 검증
```bash
# 코드 품질 종합 검사
npm run quality:check

# 코드 품질 자동 수정
npm run quality:fix

# 빠른 테스트 실행 (CI용)
npm run test:quick

# 상세 테스트 결과
npm run test:verbose
```

## 커버리지 목표

### 전체 프로젝트
- **라인 커버리지**: 80% 이상
- **함수 커버리지**: 80% 이상
- **문장 커버리지**: 80% 이상
- **분기 커버리지**: 80% 이상

### 핵심 모듈 (100% 필수)
- `src/services/**` - 비즈니스 로직
- `src/middleware/security.ts` - 보안 미들웨어
- `src/middleware/validation.ts` - 검증 미들웨어

## 성능 벤치마크

### 응답 시간 목표
- **간단한 텍스트 (< 100자)**: 500ms 이하
- **중간 텍스트 (100-500자)**: 2초 이하 (Lite)
- **긴 텍스트 (500자 이상)**: 5초 이하 (Pro)

### 메모리 사용량
- **기본 분석**: 50MB 이하
- **대량 처리**: 200MB 이하
- **동시 요청**: 요청당 10MB 이하

## 디버깅 및 트러블슈팅

### 디버그 모드 실행
```bash
npm run test:debug
```

### 로그 레벨 조정
```bash
# 상세 로그 출력
LOG_LEVEL=debug npm test

# 커버리지 요약 표시
SHOW_COVERAGE_SUMMARY=true npm test
```

### 일반적인 문제 해결

#### 1. 테스트 타임아웃
```typescript
// 개별 테스트 타임아웃 설정
it('긴 시간이 걸리는 테스트', async () => {
  // 타임아웃 15초로 설정
}, 15000);
```

#### 2. 메모리 누수
```typescript
// afterEach에서 정리 작업 수행
afterEach(async () => {
  await cleanupResources();
  vi.clearAllMocks();
});
```

#### 3. 비동기 테스트 처리
```typescript
// Promise 완료 대기
await expect(asyncFunction()).resolves.toBeDefined();

// 에러 처리 테스트
await expect(asyncFunction()).rejects.toThrow('Expected error');
```

## 지속적 통합 (CI)

### GitHub Actions 설정
```bash
# CI 환경에서 실행
npm run test:ci
```

### 품질 게이트
1. **린트 검사**: ESLint 규칙 준수
2. **타입 검사**: TypeScript 컴파일 오류 없음
3. **테스트 통과**: 모든 테스트 성공
4. **커버리지 달성**: 목표 커버리지 달성

## 베스트 프랙티스

### 1. 테스트 작성 원칙
- **AAA 패턴**: Arrange → Act → Assert
- **단일 책임**: 하나의 테스트는 하나의 기능만 검증
- **독립성**: 테스트 간 의존성 없음
- **반복 가능**: 언제든 동일한 결과

### 2. 테스트 명명 규칙
```typescript
describe('기능명', () => {
  it('조건 - 예상 결과', () => {
    // 테스트 구현
  });
});

// 예시
describe('한국어 텍스트 분석', () => {
  it('조사가 포함된 텍스트 - 조사 패턴 점수가 80 이상이어야 한다', () => {
    // 테스트 구현
  });
});
```

### 3. Mock 사용 지침
- **외부 API만 모킹**: 내부 로직은 실제 실행
- **일관된 Mock**: 테스트 간 동일한 Mock 데이터
- **정리**: afterEach에서 Mock 정리

### 4. 테스트 데이터 관리
- **실제 데이터 사용**: 가능한 한 실제 한국어 텍스트 사용
- **다양성 확보**: 다양한 문체, 길이, 복잡도
- **버전 관리**: 테스트 데이터도 버전 관리 대상

## 추가 자료

- [Vitest 공식 문서](https://vitest.dev/)
- [Supertest GitHub](https://github.com/visionmedia/supertest)
- [TDD 개발 방법론](https://ko.wikipedia.org/wiki/%ED%85%8C%EC%8A%A4%ED%8A%B8_%EC%A3%BC%EB%8F%84_%EA%B0%9C%EB%B0%9C)

---

## 문의 및 지원

테스트 관련 문의나 개선 제안은 개발팀에 연락하거나 이슈를 등록해 주세요.

**Happy Testing! 🧪**