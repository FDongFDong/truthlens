// Test API calls
async function testAPI() {
  const tests = [
    {
      name: '학술 AI 텍스트',
      text: '본 연구에서는 인공지능 기반 자연어 처리 시스템의 성능 최적화를 위한 딥러닝 알고리즘의 효율성을 분석하였다. 실험 결과, 트랜스포머 아키텍처를 활용한 모델이 기존 RNN 기반 모델 대비 약 23.7%의 성능 향상을 보였으며, 이는 통계적으로 유의미한 결과로 판단된다.'
    },
    {
      name: '자연스러운 채팅',
      text: 'ㅋㅋㅋㅋ아 진짜 개웃겨 ㅠㅠ 어제 친구랑 술먹다가 완전 뻗어서 집에 겨우겨우 들어왔는데 ㅋㅋㅋ 오늘 아침에 보니까 신발이 한짝밖에 없어 ㅡㅡ'
    },
    {
      name: '일반 텍스트',
      text: '오늘은 날씨가 정말 좋네요. 산책하기 딱 좋은 날씨인 것 같습니다.'
    }
  ];

  for (const test of tests) {
    const response = await fetch('http://localhost:8000/api/v1/truthlens/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: test.text, mode: 'lite' })
    });
    const data = await response.json();
    console.log(`${test.name}: ${(data.aiProbability * 100).toFixed(1)}%`);
  }
}

testAPI().catch(console.error);
