/**
 * TruthLens 성능 벤치마크 모니터링 시스템
 * 응답 시간, 처리량, 캐시 효율성 등을 종합 측정
 */

/* global fetch, AbortController */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 테스트 설정
const API_BASE_URL = 'http://localhost:8000/api/v1/truthlens';
const RESULTS_DIR = path.join(__dirname, 'results');

// 벤치마크 설정
const BENCHMARK_CONFIG = {
  warm_up_requests: 10,
  main_test_requests: 50,
  concurrent_users: 5,
  request_interval_ms: 100,
  timeout_ms: 10000,
};

// 다양한 테스트 텍스트 샘플
const TEST_SAMPLES = [
  {
    id: 'short_casual',
    text: '오늘 정말 날씨가 좋네요! 친구들과 카페에서 만나기로 했어요.',
    expected_type: 'human',
    length: 'short',
  },
  {
    id: 'medium_business',
    text: '안녕하세요. 다음 주 회의 일정에 대해 안내드립니다. 화요일 오후 2시에 3층 회의실에서 진행될 예정이며, 관련 자료는 사전에 메일로 발송하겠습니다.',
    expected_type: 'human',
    length: 'medium',
  },
  {
    id: 'long_academic',
    text: '인공지능 기술의 발전은 현대 사회에 혁신적인 변화를 가져오고 있습니다. 머신러닝과 딥러닝 기술을 통해 컴퓨터는 인간의 학습 능력을 모방할 수 있게 되었으며, 이러한 기술은 의료, 금융, 교육 등 다양한 분야에서 활용되고 있습니다.',
    expected_type: 'ai',
    length: 'long',
  },
];

/**
 * API 요청 함수 (타임아웃 포함)
 */
async function analyzeTextWithTimeout(
  text,
  mode,
  timeout = BENCHMARK_CONFIG.timeout_ms
) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const startTime = Date.now();

    const response = await fetch(`${API_BASE_URL}/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text, mode }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const result = await response.json();
    const totalTime = Date.now() - startTime;

    return {
      success: true,
      result,
      timing: {
        total_time: totalTime,
        api_time: result.processingTimeMs || 0,
        network_time: totalTime - (result.processingTimeMs || 0),
      },
    };
  } catch (error) {
    clearTimeout(timeoutId);
    return {
      success: false,
      error: error.name === 'AbortError' ? 'TIMEOUT' : error.message,
      timing: {
        total_time: timeout,
        api_time: 0,
        network_time: timeout,
      },
    };
  }
}

/**
 * 캐시 통계 조회
 */
async function getCacheStats() {
  try {
    const response = await fetch(`${API_BASE_URL}/stats`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.warn('캐시 통계 조회 실패:', error.message);
    return null;
  }
}

/**
 * 워밍업 요청 실행
 */
async function runWarmUp() {
  console.log('🔥 시스템 워밍업 중...');

  for (let i = 0; i < BENCHMARK_CONFIG.warm_up_requests; i++) {
    const sample = TEST_SAMPLES[i % TEST_SAMPLES.length];
    const mode = i % 2 === 0 ? 'lite' : 'pro';

    try {
      await analyzeTextWithTimeout(sample.text, mode);
      await new Promise(resolve => setTimeout(resolve, 50));
    } catch (error) {
      // 워밍업 중 에러는 무시
    }
  }

  console.log('✅ 워밍업 완료');
}

/**
 * 단일 사용자 부하 테스트
 */
async function runSingleUserTest(userId, requests) {
  const results = [];

  for (let i = 0; i < requests; i++) {
    const sample = TEST_SAMPLES[i % TEST_SAMPLES.length];
    const mode = i % 2 === 0 ? 'lite' : 'pro';

    const startTime = Date.now();
    const result = await analyzeTextWithTimeout(sample.text, mode);
    const endTime = Date.now();

    results.push({
      user_id: userId,
      request_id: i + 1,
      sample_id: sample.id,
      mode,
      timestamp: new Date().toISOString(),
      ...result,
      timing: {
        ...result.timing,
        queue_time: endTime - startTime - result.timing.total_time,
      },
    });

    // 요청 간격 조절
    if (i < requests - 1) {
      await new Promise(resolve =>
        setTimeout(resolve, BENCHMARK_CONFIG.request_interval_ms)
      );
    }
  }

  return results;
}

/**
 * 동시 사용자 부하 테스트
 */
async function runConcurrentUserTest() {
  console.log(
    `👥 동시 사용자 ${BENCHMARK_CONFIG.concurrent_users}명으로 부하 테스트 시작...`
  );

  const requestsPerUser = Math.floor(
    BENCHMARK_CONFIG.main_test_requests / BENCHMARK_CONFIG.concurrent_users
  );

  // 동시 실행을 위한 Promise 배열
  const userPromises = [];

  for (let userId = 1; userId <= BENCHMARK_CONFIG.concurrent_users; userId++) {
    userPromises.push(runSingleUserTest(userId, requestsPerUser));
  }

  // 모든 사용자 테스트 동시 실행
  const userResults = await Promise.all(userPromises);

  // 결과 평탄화
  return userResults.flat();
}

/**
 * 성능 통계 계산
 */
function calculatePerformanceStats(results) {
  const successful = results.filter(r => r.success);
  const failed = results.filter(r => !r.success);

  if (successful.length === 0) {
    return {
      success_rate: 0,
      total_requests: results.length,
      successful_requests: 0,
      failed_requests: failed.length,
    };
  }

  // 응답 시간 통계
  const totalTimes = successful
    .map(r => r.timing.total_time)
    .sort((a, b) => a - b);
  const apiTimes = successful.map(r => r.timing.api_time).sort((a, b) => a - b);

  const responseTimeStats = {
    total: {
      avg: (
        totalTimes.reduce((sum, t) => sum + t, 0) / totalTimes.length
      ).toFixed(2),
      median: totalTimes[Math.floor(totalTimes.length / 2)],
      p95: totalTimes[Math.floor(totalTimes.length * 0.95)],
      p99: totalTimes[Math.floor(totalTimes.length * 0.99)],
      min: Math.min(...totalTimes),
      max: Math.max(...totalTimes),
    },
    api: {
      avg: (apiTimes.reduce((sum, t) => sum + t, 0) / apiTimes.length).toFixed(
        2
      ),
      median: apiTimes[Math.floor(apiTimes.length / 2)],
      p95: apiTimes[Math.floor(apiTimes.length * 0.95)],
      min: Math.min(...apiTimes),
      max: Math.max(...apiTimes),
    },
  };

  // 모드별 성능
  const liteResults = successful.filter(r => r.mode === 'lite');
  const proResults = successful.filter(r => r.mode === 'pro');

  const modeStats = {
    lite: {
      count: liteResults.length,
      avg_time:
        liteResults.length > 0
          ? (
              liteResults.reduce((sum, r) => sum + r.timing.total_time, 0) /
              liteResults.length
            ).toFixed(2)
          : 0,
      success_rate: (
        (liteResults.length / results.filter(r => r.mode === 'lite').length) *
        100
      ).toFixed(2),
    },
    pro: {
      count: proResults.length,
      avg_time:
        proResults.length > 0
          ? (
              proResults.reduce((sum, r) => sum + r.timing.total_time, 0) /
              proResults.length
            ).toFixed(2)
          : 0,
      success_rate: (
        (proResults.length / results.filter(r => r.mode === 'pro').length) *
        100
      ).toFixed(2),
    },
  };

  // 처리량 계산 (RPS)
  const testDuration =
    new Date(successful[successful.length - 1].timestamp) -
    new Date(successful[0].timestamp);
  const throughput = (successful.length / (testDuration / 1000)).toFixed(2);

  // 에러 분석
  const errorStats = {};
  failed.forEach(r => {
    errorStats[r.error] = (errorStats[r.error] || 0) + 1;
  });

  return {
    success_rate: ((successful.length / results.length) * 100).toFixed(2),
    total_requests: results.length,
    successful_requests: successful.length,
    failed_requests: failed.length,
    response_time: responseTimeStats,
    mode_performance: modeStats,
    throughput_rps: throughput,
    test_duration_ms: testDuration,
    error_breakdown: errorStats,
  };
}

/**
 * 성능 임계값 검증
 */
function validatePerformanceThresholds(stats) {
  const thresholds = {
    success_rate: 95, // 95% 이상
    lite_avg_time: 500, // 500ms 이하
    pro_avg_time: 1000, // 1000ms 이하
    throughput_rps: 10, // 10 RPS 이상
    p95_response_time: 2000, // 95%ile 2초 이하
  };

  const checks = {
    success_rate: parseFloat(stats.success_rate) >= thresholds.success_rate,
    lite_performance:
      parseFloat(stats.mode_performance.lite.avg_time) <=
      thresholds.lite_avg_time,
    pro_performance:
      parseFloat(stats.mode_performance.pro.avg_time) <=
      thresholds.pro_avg_time,
    throughput: parseFloat(stats.throughput_rps) >= thresholds.throughput_rps,
    p95_response: stats.response_time.total.p95 <= thresholds.p95_response_time,
  };

  const allPassed = Object.values(checks).every(check => check);

  return {
    thresholds,
    checks,
    overall_status: allPassed ? 'PASS' : 'FAIL',
    passed_checks: Object.values(checks).filter(check => check).length,
    total_checks: Object.keys(checks).length,
  };
}

/**
 * 메인 벤치마크 실행 함수
 */
async function runPerformanceBenchmark() {
  console.log('⚡ TruthLens 성능 벤치마크 테스트');
  console.log('='.repeat(60));

  console.log('📊 테스트 설정:');
  console.log(`   워밍업 요청: ${BENCHMARK_CONFIG.warm_up_requests}회`);
  console.log(`   메인 요청: ${BENCHMARK_CONFIG.main_test_requests}회`);
  console.log(`   동시 사용자: ${BENCHMARK_CONFIG.concurrent_users}명`);
  console.log(`   요청 간격: ${BENCHMARK_CONFIG.request_interval_ms}ms`);
  console.log('');

  const benchmarkStart = Date.now();

  // 초기 캐시 상태 수집
  const initialCacheStats = await getCacheStats();

  // 워밍업 실행
  await runWarmUp();

  // 메인 부하 테스트 실행
  const testResults = await runConcurrentUserTest();

  // 최종 캐시 상태 수집
  const finalCacheStats = await getCacheStats();

  const benchmarkEnd = Date.now();

  console.log('\\n📈 결과 분석 중...');

  // 성능 통계 계산
  const performanceStats = calculatePerformanceStats(testResults);

  // 임계값 검증
  const thresholdValidation = validatePerformanceThresholds(performanceStats);

  // 캐시 효율성 분석
  const cacheAnalysis = {
    initial: initialCacheStats?.data || {},
    final: finalCacheStats?.data || {},
    efficiency: finalCacheStats?.data
      ? {
          cache_hit_rate: finalCacheStats.data.cacheHitRate || 0,
          metrics_hit_rate: finalCacheStats.data.metricsHitRate || 0,
          avg_processing_time: finalCacheStats.data.avgProcessingTime || 0,
        }
      : null,
  };

  // 결과 저장
  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, '-')
    .substring(0, 19);
  const resultsFile = path.join(
    RESULTS_DIR,
    `performance-benchmark-${timestamp}.json`
  );

  const fullResults = {
    test_info: {
      timestamp: new Date().toISOString(),
      config: BENCHMARK_CONFIG,
      total_benchmark_time: benchmarkEnd - benchmarkStart,
      test_samples: TEST_SAMPLES.map(s => ({ id: s.id, length: s.length })),
    },
    performance_stats: performanceStats,
    threshold_validation: thresholdValidation,
    cache_analysis: cacheAnalysis,
    sample_results: testResults.slice(-10), // 마지막 10개 결과만 저장
  };

  fs.writeFileSync(resultsFile, JSON.stringify(fullResults, null, 2));

  // 콘솔 리포트
  console.log('='.repeat(60));
  console.log('⚡ 성능 벤치마크 테스트 결과');
  console.log('='.repeat(60));

  console.log(`\\n📊 전체 성능:`);
  console.log(
    `   성공률: ${performanceStats.success_rate}% (${performanceStats.successful_requests}/${performanceStats.total_requests})`
  );
  console.log(`   처리량: ${performanceStats.throughput_rps} RPS`);
  console.log(
    `   테스트 시간: ${(performanceStats.test_duration_ms / 1000).toFixed(2)}초`
  );

  console.log(`\\n⏱️ 응답 시간 (총 처리시간):`);
  console.log(`   평균: ${performanceStats.response_time.total.avg}ms`);
  console.log(`   중간값: ${performanceStats.response_time.total.median}ms`);
  console.log(`   95%ile: ${performanceStats.response_time.total.p95}ms`);
  console.log(`   99%ile: ${performanceStats.response_time.total.p99}ms`);
  console.log(
    `   범위: ${performanceStats.response_time.total.min}-${performanceStats.response_time.total.max}ms`
  );

  console.log(`\\n🔄 모드별 성능:`);
  console.log(
    `   Lite: ${performanceStats.mode_performance.lite.avg_time}ms 평균 (${performanceStats.mode_performance.lite.success_rate}% 성공)`
  );
  console.log(
    `   Pro:  ${performanceStats.mode_performance.pro.avg_time}ms 평균 (${performanceStats.mode_performance.pro.success_rate}% 성공)`
  );

  if (cacheAnalysis.efficiency) {
    console.log(`\\n🗂️ 캐시 효율성:`);
    console.log(
      `   결과 캐시 히트율: ${cacheAnalysis.efficiency.cache_hit_rate}%`
    );
    console.log(
      `   메트릭 캐시 히트율: ${cacheAnalysis.efficiency.metrics_hit_rate}%`
    );
    console.log(
      `   평균 처리 시간: ${cacheAnalysis.efficiency.avg_processing_time}ms`
    );
  }

  console.log(`\\n✅ 임계값 검증:`);
  console.log(
    `   전체 상태: ${thresholdValidation.overall_status} (${thresholdValidation.passed_checks}/${thresholdValidation.total_checks})`
  );
  Object.entries(thresholdValidation.checks).forEach(([key, passed]) => {
    console.log(`   ${key}: ${passed ? '✅ PASS' : '❌ FAIL'}`);
  });

  if (performanceStats.failed_requests > 0) {
    console.log(`\\n❌ 에러 분석:`);
    Object.entries(performanceStats.error_breakdown).forEach(
      ([error, count]) => {
        console.log(`   ${error}: ${count}회`);
      }
    );
  }

  console.log(`\\n💾 상세 결과 저장: ${resultsFile}`);
  console.log('✅ 성능 벤치마크 테스트 완료!');

  return fullResults;
}

// 메인 실행
const isMainModule = import.meta.url === `file://${process.argv[1]}`;
if (isMainModule) {
  runPerformanceBenchmark().catch(error => {
    console.error('❌ 벤치마크 실행 중 오류 발생:', error);
    process.exit(1);
  });
}

export {
  runPerformanceBenchmark,
  calculatePerformanceStats,
  validatePerformanceThresholds,
};
