# TruthLens AI 확률 고정값 문제 분석 요약

## 🔍 문제 상황
- 모든 텍스트가 25-47% 범위의 고정된 AI 확률 반환
- 학술 AI 텍스트 (기대: >70%) → 실제: 31.5%
- 자연스러운 채팅 (기대: <30%) → 실제: 25%
- 일반 텍스트: 34.5%

## ✅ 수정 사항
### 1차 수정: HybridAnalysisService.ts (Lines 173-181, 197-212)
- **문제**: Lite 모드에서 `advancedMetrics`가 `undefined`
- **해결**: 모든 모드에서 `advancedMetrics` 계산
- **결과**: `🔬 고급 메트릭 캐시` 로그 확인됨

## ⚠️ 남은 문제
- **AIDetectionService가 여전히 호출되지 않음**
- "🤖 AIDetectionService 호출 시작" 로그 없음
- "✅ AIDetectionService 호출 성공" 로그 없음

## 🔬 추가 조사 필요
1. `_estimateAiProbabilityBase()` 실제 실행 여부
2. AIDetectionService 대신 다른 경로로 AI 확률 계산?
3. `_estimateAiProbabilityPro()`에서 Pro 모드 전용 분석이 실제 확률에 영향을 주는가?

## 📊 테스트 결과
```
학술 AI 텍스트: 31.5% (수정 전: 44%)
자연스러운 채팅: 25% (수정 전: 35%)
일반 텍스트: 34.5% (수정 전: 47%)
```

범위가 약간 변경되었지만 여전히 좁은 범위.
