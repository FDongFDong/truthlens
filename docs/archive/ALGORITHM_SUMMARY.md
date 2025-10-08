# TruthLens AI 확률 알고리즘 문제 분석

## 현재 상태 (2025-10-03)

### 테스트 결과
- **학술 AI 텍스트** (149자): 49.5%
  - `TTR(0.94)=0.45, YulesK(33)=0.45, Trigram(18.0)=0.65, AvgPpx(17.5)=0.6, CoeffVar(0.17)=0.6`
  - statisticalScore=0.55, emotionalScore=0.4, complexityScore=0.5

- **자연스러운 채팅** (78자): 42.0%
  - `TTR(1.00)=0.7, YulesK(0)=0.65, Trigram(8.0)=0.65, AvgPpx(7.5)=0.6, CoeffVar(0.00)=0.6`
  - statisticalScore=0.64, emotionalScore=0, complexityScore=0.5
  - **문제**: "ㅋㅋㅋㅋ", "ㅠㅠ" 있는데 emotionalScore=0

- **일반 텍스트** (37자): 54.0%
  - `TTR(1.00)=0.7, YulesK(0)=0.65, Trigram(4.5)=0.65, AvgPpx(4.0)=0.6, CoeffVar(0.18)=0.6`
  - statisticalScore=0.64, emotionalScore=0.4, complexityScore=0.5

### 발견된 문제들

#### 1. emotionalScore 계산 오류
- 채팅 텍스트 (`ㅋㅋㅋㅋ아 진짜 개웃겨 ㅠㅠ...`)에서 emotionalScore=0
- `_analyzeEmotionalExpressions` 함수가 패턴을 감지하지 못함
- 반환값은 이미 반전되어 있음 (`1 - humanScore`)

#### 2. TTR (Type-Token Ratio) 문제
- 짧은 텍스트일수록 TTR이 높음 (자연스러운 현상)
- TTR=1.00 → AI 판정 (0.7), TTR=0.94 → 중간 (0.45)
- 텍스트 길이 정규화 필요

#### 3. Perplexity 해석 문제
- 긴 텍스트는 perplexity가 자연스럽게 높아짐
- 임계값 조정: <50 → AI, >150 → 인간

## 수정 이력

### 1차 수정: 속성 이름 수정
- `coefficientOfVariation` → `coefficientVariation`
- `ngramComplexity` → `languageModel`
- `entropy` → `characterAnalysis.entropy`

### 2차 수정: HybridAnalysisService 100배 곱셈 버그
- `Math.round(aiProbability * 10000) / 100` → `/ 10000`

### 3차 수정: 한국어 임계값 조정
- **TTR**: 0.95 이상 → AI (0.7), 0.75 미만 → 인간 (0.2)
- **YulesK**: 30 미만 → AI (0.65), 80 이상 → 인간 (0.25)
- **Trigram**: 50 미만 → AI (0.65), 150 이상 → 인간 (0.25)
- **AvgPpx**: 50 미만 → AI (0.6), 150 이상 → 인간 (0.3)

## 다음 단계

### 우선순위 1: emotionalScore 계산 오류 수정
- `_analyzeEmotionalExpressions` 디버깅
- 패턴 매칭이 실제로 작동하는지 확인
- 로그 추가하여 humanScore 계산 과정 확인

### 우선순위 2: TTR 길이 정규화
- 짧은 텍스트 (<100자)는 TTR 가중치 낮춤
- 또는 텍스트 길이별 다른 임계값 사용

### 우선순위 3: 최종 가중치 조정
- 현재: statistical=0.5, emotional=0.3, complexity=0.2
- 학술 텍스트 특성 반영 필요
