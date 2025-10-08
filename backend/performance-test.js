/**
 * TruthLens Performance Testing
 * 원래 사용자 질문: lite → pro → lite 분석 시퀀스 테스트
 * 목표: 40-60% 성능 향상 검증
 */

const testText = `
안녕하세요! 오늘 날씨가 정말 좋네요.
친구들과 함께 공원에서 피크닉을 계획하고 있어요.
맛있는 음식도 준비하고, 게임도 가져갈 예정입니다.
정말 즐거운 하루가 될 것 같아요!
`;

async function performanceTest() {
  console.log('🚀 TruthLens 성능 테스트 시작');
  console.log('📝 테스트 텍스트:', testText.trim());
  console.log('=' .repeat(60));

  try {
    const baseUrl = 'http://localhost:8000/api/v1/truthlens/analyze';

    // 1. 첫 번째 Lite 분석 (콜드 스타트)
    console.log('🔵 1단계: Lite 분석 (콜드 스타트)');
    const lite1Start = Date.now();
    const lite1Response = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: testText, mode: 'lite' })
    });
    const lite1Data = await lite1Response.json();
    const lite1Time = Date.now() - lite1Start;
    console.log(`⏱️  Lite 1 시간: ${lite1Time}ms`);
    console.log(`🎯 Lite 1 확률: ${lite1Data.data?.aiProbability}%`);

    // 2. Pro 분석
    console.log('\n🟡 2단계: Pro 분석');
    const proStart = Date.now();
    const proResponse = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: testText, mode: 'pro' })
    });
    const proData = await proResponse.json();
    const proTime = Date.now() - proStart;
    console.log(`⏱️  Pro 시간: ${proTime}ms`);
    console.log(`🎯 Pro 확률: ${proData.data?.aiProbability}%`);

    // 3. 두 번째 Lite 분석 (웜 캐시)
    console.log('\n🔵 3단계: Lite 분석 (웜 캐시)');
    const lite2Start = Date.now();
    const lite2Response = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: testText, mode: 'lite' })
    });
    const lite2Data = await lite2Response.json();
    const lite2Time = Date.now() - lite2Start;
    console.log(`⏱️  Lite 2 시간: ${lite2Time}ms`);
    console.log(`🎯 Lite 2 확률: ${lite2Data.data?.aiProbability}%`);

    // 캐시 통계 조회
    console.log('\n📊 캐시 통계 조회');
    const statsResponse = await fetch('http://localhost:8000/api/v1/truthlens/stats');
    const statsData = await statsResponse.json();

    console.log('\n' + '='.repeat(60));
    console.log('📈 성능 분석 결과');
    console.log('=' .repeat(60));

    // 성능 향상 계산
    const cacheImprovement = ((lite1Time - lite2Time) / lite1Time * 100).toFixed(1);
    console.log(`🚀 캐시 성능 향상: ${cacheImprovement}% (${lite1Time}ms → ${lite2Time}ms)`);

    // 모드 독립성 검증
    const lite1Prob = parseFloat(lite1Data.data?.aiProbability || 0);
    const lite2Prob = parseFloat(lite2Data.data?.aiProbability || 0);
    const proProb = parseFloat(proData.data?.aiProbability || 0);

    const modeDrift = Math.abs(lite1Prob - lite2Prob);
    console.log(`🎯 모드 독립성: Lite1(${lite1Prob}%) vs Lite2(${lite2Prob}%) - 차이: ${modeDrift.toFixed(2)}%`);

    if (modeDrift < 0.1) {
      console.log('✅ 모드 독립성 검증 성공 - Pro 분석이 Lite 결과에 영향 없음');
    } else {
      console.log('⚠️  모드 독립성 검증 실패 - Pro 분석이 Lite 결과에 영향');
    }

    // 캐시 효율성 분석
    if (statsData.success && statsData.data) {
      const stats = statsData.data;
      console.log('\n📊 캐시 성능 상세');
      console.log(`   Level 1 (메트릭): ${stats.metricsHitRate}% (${stats.metricsHits}/${stats.metricsRequests})`);
      console.log(`   Level 2 (결과): ${stats.cacheHitRate}% (${stats.cacheHits}/${stats.totalRequests})`);
      console.log(`   평균 처리 시간: ${stats.avgProcessingTime}ms`);
      console.log(`   캐시 크기: L1=${stats.metricsSize}, L2=${stats.size}`);
    }

    console.log('\n🎉 성능 테스트 완료!');

  } catch (error) {
    console.error('❌ 테스트 실패:', error.message);
    process.exit(1);
  }
}

performanceTest();