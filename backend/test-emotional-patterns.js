const testTexts = [
  {
    name: "자연스러운 채팅 (감정표현 풍부)",
    text: "오늘 시험 봤는데 완전 망했어 ㅠㅠ 공부 열심히 했는데 ㅋㅋㅋㅋ 문제가 너무 어려웠음... 진짜 대박 어려웠다고 ㅎㅎ 근데 친구들도 다 어렵다고 하더라~ 다음엔 더 열심히 해야지!",
    expected: "낮은 AI 확률 (< 40%)"
  },
  {
    name: "학술적 AI 텍스트",
    text: "본 연구에서는 한국어 텍스트 분석을 위한 머신러닝 알고리즘을 제안한다. 제안하는 방법론은 자연어 처리 기술을 활용하여 텍스트의 의미론적 특성을 추출하며, 이를 통해 분류 정확도를 향상시킬 수 있다.",
    expected: "높은 AI 확률 (> 60%)"
  }
];

async function testEmotionalPatterns() {
  console.log('🧪 Testing emotional pattern detection...\n');

  for (const test of testTexts) {
    console.log(`\n📝 테스트: ${test.name}`);
    console.log(`📄 텍스트: ${test.text.substring(0, 50)}...`);
    console.log(`🎯 기대 결과: ${test.expected}\n`);

    try {
      const response = await fetch('http://localhost:8000/api/v1/analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: test.text,
          mode: 'lite'
        })
      });

      const result = await response.json();
      const aiProb = (result.data.aiProbability * 100).toFixed(1);

      console.log(`✅ 결과: ${aiProb}% AI 확률`);
      console.log(`   분류: ${result.data.classification}`);
      console.log(`   신뢰도: ${(result.data.confidence * 100).toFixed(1)}%`);

      // 결과 평가
      const prob = parseFloat(aiProb);
      if (test.expected.includes("낮은") && prob < 40) {
        console.log(`✅ 통과: AI 확률이 낮음 (${aiProb}% < 40%)`);
      } else if (test.expected.includes("높은") && prob > 60) {
        console.log(`✅ 통과: AI 확률이 높음 (${aiProb}% > 60%)`);
      } else {
        console.log(`❌ 실패: 예상과 다른 결과 (${aiProb}%)`);
      }

    } catch (error) {
      console.log(`❌ 에러: ${error.message}`);
    }
  }
}

testEmotionalPatterns();
