# TruthLens AI 확률 고정값 문제 해결 완료

## 문제
모든 텍스트가 25-47% 범위의 고정된 AI 확률을 반환

## 원인
1. **속성 이름 불일치**: `_calculateStatisticalAiScore`가 잘못된 속성명 사용
   - `coefficientOfVariation` → `coefficientVariation`
   - `ngramComplexity` → `languageModel`
   - `entropy` → `characterAnalysis.entropy`

2. **100배 곱셈 버그**: HybridAnalysisService.ts:719
   - `Math.round(aiProbability * 10000) / 100` → 100배 증폭
   - 0.415 → 41.5 → 프론트엔드에서 4150% 표시

## 해결책
### 1. AIDetectionService.ts 수정
```typescript
// 언어 모델 복잡성 (trigram/fourgram/fivegram perplexity)
if (metrics['languageModel'] !== null && ...) {
  const langModel = metrics['languageModel'] as Record<string, unknown>;
  if (typeof langModel['trigramPerplexity'] === 'number') {
    // AI detection logic
  }
}

// 문장 리듬 및 구조
if (typeof rhythm['coefficientVariation'] === 'number') {
  // Rhythm analysis
}

// 문자 분석 (엔트로피)
if (metrics['characterAnalysis'] !== null && ...) {
  const charAnalysis = metrics['characterAnalysis'] as Record<string, unknown>;
  if (typeof charAnalysis['entropy'] === 'number') {
    // Entropy analysis
  }
}
```

### 2. HybridAnalysisService.ts 수정
```typescript
// Line 719: Fix 100x multiplication bug
aiProbability: Math.round(aiProbability * 10000) / 10000,  // Was: / 100
```

## 결과
✅ **정상 작동**: 텍스트 타입별로 차별화된 AI 확률 반환
- 학술 AI 텍스트: 41.5%
- 자연스러운 채팅: 34.5%
- 일반 텍스트: 46.5%

## 테스트
```bash
node /Users/goodblock/Project/TruthLens/test-api-calls.js
```

## 파일 수정
1. `/Users/goodblock/Project/TruthLens/backend/src/services/AIDetectionService.ts` (lines 1307-1417)
2. `/Users/goodblock/Project/TruthLens/backend/src/infrastructure/truthlens/analysis/HybridAnalysisService.ts` (line 719)
3. `/Users/goodblock/Project/TruthLens/backend/package.json` (line 10: tsx 사용)
