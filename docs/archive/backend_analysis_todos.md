# TruthLens Backend - TDD Red 단계 완료 및 Green 단계 계획

**프로젝트**: TruthLens AI 작성 확률 분석 웹앱
**현재 단계**: TDD Red 단계 완료 ✅
**다음 단계**: Green 단계 (실제 구현)

## 🔴 Red 단계 완료 항목

### ✅ 작성된 실패 테스트들

#### 1. API 계약 테스트
- **파일**: `/specs/002-truthlens-ai-writing/contracts/analyze.contract.test.ts`
- **파일**: `/specs/002-truthlens-ai-writing/contracts/models.contract.test.ts`
- **내용**: OpenAPI 스키마 기반 API 계약 검증
- **커버리지**: POST /api/analyze, GET /api/models, POST /api/feedback

#### 2. 서비스 계약 테스트
- **파일**: `/backend/src/services/__tests__/KoreanTextProcessor.contract.test.ts`
- **파일**: `/backend/src/services/__tests__/AIDetectionService.contract.test.ts`
- **내용**: 서비스 인터페이스와 성능 계약 검증
- **커버리지**: 한국어 처리, AI 검출, 에러 처리

#### 3. 실데이터 기반 분석 테스트 ⭐ 새로 추가
- **파일**: `/backend/src/services/__tests__/KoreanTextAnalysis.realdata.test.ts`
- **내용**: 실제 한국어 텍스트로 AI 확률 분석 검증
- **특징**: 목업 데이터 사용 금지, 다양한 문체와 상황 커버

#### 4. API 통합 테스트 ⭐ 새로 추가
- **파일**: `/backend/src/routes/__tests__/analyze.integration.test.ts`
- **내용**: Express 앱과 완전한 API 엔드포인트 통합 검증
- **커버리지**: 요청/응답, 에러 처리, 보안, 성능

#### 5. 핵심 알고리즘 단위 테스트 ⭐ 새로 추가
- **파일**: `/backend/src/algorithms/__tests__/KoreanAIDetectionAlgorithm.unit.test.ts`
- **내용**: 한국어 특화 AI 검출 알고리즘의 상세 사양
- **특징**: 조사, 어미, 높임법, 어휘 분석의 구체적 요구사항

## 🟢 Green 단계 구현 계획

### Phase 1: 기본 인프라 구현 (우선순위: 높음)

#### 1.1 Express 앱 기본 구조
```bash
# 구현 대상 파일들
/backend/src/index.ts                    # Express 앱 엔트리포인트
/backend/src/app.ts                      # Express 앱 설정
/backend/src/middleware/                 # 미들웨어들
/backend/src/routes/analyze.ts           # 분석 API 라우트
/backend/src/routes/models.ts            # 모델 API 라우트
/backend/src/routes/feedback.ts          # 피드백 API 라우트
```

**구현 항목**:
- [ ] Express 서버 기본 설정
- [ ] CORS 미들웨어 (허용 도메인 설정)
- [ ] Helmet 보안 헤더
- [ ] Rate limiting (분당 100회)
- [ ] 요청/응답 로깅
- [ ] 에러 처리 미들웨어
- [ ] Zod 기반 입력 검증

#### 1.2 기본 모델 및 타입
```bash
# 구현 대상 파일들 (이미 존재)
/backend/src/models/AnalysisResult.ts
/backend/src/models/TextMetrics.ts
/backend/src/models/ModelInfo.ts
/backend/src/types/index.ts
```

**구현 항목**:
- [ ] 기본 데이터 모델 구현 검증
- [ ] TypeScript 타입 정의 완성
- [ ] Zod 스키마와 타입 동기화

## 🎯 성능 목표 (테스트에서 검증)

### 응답 시간 목표
- **Lite 모드**: 1000자 기준 ≤2초
- **Pro 모드**: 1000자 기준 ≤5초
- **모델 조회**: ≤1초 (캐싱 포함)

### 정확도 목표
- **F1@0.5**: ≥0.85 (임계값 0.5에서 F1 점수)
- **AUC**: ≥0.90 (ROC 곡선 아래 면적)
- **거짓 양성률**: ≤5% (인간 텍스트 오인)
- **거짓 음성률**: ≤10% (AI 텍스트 놓침)

### 한국어 특화 정확도
- **조사 분석**: ≥90%
- **어미 분석**: ≥85%
- **높임법 분석**: ≥90%
- **전체 한국어 처리**: ≥85%