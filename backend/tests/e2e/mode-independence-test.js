/**
 * TruthLens 모드 독립성 검증 테스트
 * lite → pro → lite 패턴 100회 반복으로 안정성 검증
 */

/* global fetch */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 테스트 설정
const API_BASE_URL = 'http://localhost:8000/api/v1/truthlens';
const RESULTS_DIR = path.join(__dirname, 'results');
const ITERATIONS = 100;

// 테스트용 텍스트 (이전에 검증된 텍스트)
const TEST_TEXT =
  '오늘 회사에서 새로운 프로젝트를 시작했습니다. 팀원들과 함께 기획안을 검토하고 일정을 조율했어요. 다음 주까지 초기 설계를 완료해야 하는 상황입니다.';

/**
 * API 요청 함수
 */
async function analyzeText(text, mode) {
  try {
    const response = await fetch(`${API_BASE_URL}/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text, mode }),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error(`API 요청 실패 (${mode} 모드):`, error.message);
    throw error;
  }
}

/**
 * 단일 모드 독립성 테스트 (lite → pro → lite)
 */
async function runSingleTest(iteration) {
  const results = [];

  try {
    // 1. Lite 모드 (첫 번째)
    const lite1 = await analyzeText(TEST_TEXT, 'lite');
    results.push({
      step: 'lite1',
      aiProbability: lite1.aiProbability,
      confidence: lite1.confidence,
      processingTimeMs: lite1.processingTimeMs,
      timestamp: new Date().toISOString(),
    });

    // 짧은 대기
    await new Promise(resolve => setTimeout(resolve, 50));

    // 2. Pro 모드
    const pro = await analyzeText(TEST_TEXT, 'pro');
    results.push({
      step: 'pro',
      aiProbability: pro.aiProbability,
      confidence: pro.confidence,
      processingTimeMs: pro.processingTimeMs,
      suggestions: pro.suggestions?.length || 0,
      timestamp: new Date().toISOString(),
    });

    // 짧은 대기
    await new Promise(resolve => setTimeout(resolve, 50));

    // 3. Lite 모드 (두 번째)
    const lite2 = await analyzeText(TEST_TEXT, 'lite');
    results.push({
      step: 'lite2',
      aiProbability: lite2.aiProbability,
      confidence: lite2.confidence,
      processingTimeMs: lite2.processingTimeMs,
      timestamp: new Date().toISOString(),
    });

    // 모드 독립성 검증
    const drift = Math.abs(lite1.aiProbability - lite2.aiProbability);
    const isIndependent = drift < 0.1; // 0.1% 이하 차이면 독립적

    return {
      iteration,
      success: true,
      results,
      analysis: {
        lite1_probability: lite1.aiProbability,
        pro_probability: pro.aiProbability,
        lite2_probability: lite2.aiProbability,
        mode_drift: drift,
        is_independent: isIndependent,
        total_time:
          lite1.processingTimeMs +
          pro.processingTimeMs +
          lite2.processingTimeMs,
      },
    };
  } catch (error) {
    return {
      iteration,
      success: false,
      error: error.message,
      results,
    };
  }
}

/**
 * 통계 계산
 */
function calculateStats(results) {
  const successful = results.filter(r => r.success);
  const total = results.length;

  if (successful.length === 0) {
    return {
      success_rate: 0,
      total_tests: total,
      successful_tests: 0,
    };
  }

  // 모드 독립성 통계
  const independentTests = successful.filter(r => r.analysis.is_independent);
  const independence_rate = (
    (independentTests.length / successful.length) *
    100
  ).toFixed(2);

  // 드리프트 통계
  const drifts = successful.map(r => r.analysis.mode_drift);
  drifts.sort((a, b) => a - b);

  const drift_stats = {
    avg: (drifts.reduce((sum, d) => sum + d, 0) / drifts.length).toFixed(4),
    median: drifts[Math.floor(drifts.length / 2)].toFixed(4),
    max: Math.max(...drifts).toFixed(4),
    min: Math.min(...drifts).toFixed(4),
    p95: drifts[Math.floor(drifts.length * 0.95)].toFixed(4),
  };

  // 확률 분포 통계
  const lite1_probs = successful.map(r => r.analysis.lite1_probability);
  const pro_probs = successful.map(r => r.analysis.pro_probability);
  const lite2_probs = successful.map(r => r.analysis.lite2_probability);

  const prob_stats = {
    lite1: {
      avg: (
        lite1_probs.reduce((sum, p) => sum + p, 0) / lite1_probs.length
      ).toFixed(2),
      min: Math.min(...lite1_probs),
      max: Math.max(...lite1_probs),
    },
    pro: {
      avg: (
        pro_probs.reduce((sum, p) => sum + p, 0) / pro_probs.length
      ).toFixed(2),
      min: Math.min(...pro_probs),
      max: Math.max(...pro_probs),
    },
    lite2: {
      avg: (
        lite2_probs.reduce((sum, p) => sum + p, 0) / lite2_probs.length
      ).toFixed(2),
      min: Math.min(...lite2_probs),
      max: Math.max(...lite2_probs),
    },
  };

  // 성능 통계
  const total_times = successful.map(r => r.analysis.total_time);
  const perf_stats = {
    avg_total_time: (
      total_times.reduce((sum, t) => sum + t, 0) / total_times.length
    ).toFixed(2),
    min_total_time: Math.min(...total_times),
    max_total_time: Math.max(...total_times),
  };

  return {
    success_rate: ((successful.length / total) * 100).toFixed(2),
    total_tests: total,
    successful_tests: successful.length,
    failed_tests: total - successful.length,
    independence_rate,
    independent_tests: independentTests.length,
    drift_stats,
    probability_stats: prob_stats,
    performance_stats: perf_stats,
  };
}

/**
 * 실시간 진행 상황 표시
 */
function updateProgress(current, total, stats) {
  const percentage = ((current / total) * 100).toFixed(1);
  const bar =
    '█'.repeat(Math.floor((current / total) * 30)) +
    '░'.repeat(30 - Math.floor((current / total) * 30));

  process.stdout.write(
    `\\r   진행률: [${bar}] ${percentage}% (${current}/${total}) | 독립성: ${stats.independence_rate}% | 드리프트: ${stats.drift_stats.avg}%`
  );
}

/**
 * 메인 테스트 실행 함수
 */
async function runModeIndependenceTest() {
  console.log('🔄 TruthLens 모드 독립성 연속 검증 테스트');
  console.log('='.repeat(60));
  console.log(`📝 테스트 텍스트: "${TEST_TEXT.substring(0, 50)}..."`);
  console.log(`🔢 반복 횟수: ${ITERATIONS}회`);
  console.log(`🎯 패턴: lite → pro → lite`);
  console.log('');

  const allResults = [];
  let consecutiveFailures = 0;

  console.log('🚀 테스트 시작...');

  for (let i = 1; i <= ITERATIONS; i++) {
    try {
      const result = await runSingleTest(i);
      allResults.push(result);

      if (result.success) {
        consecutiveFailures = 0;
      } else {
        consecutiveFailures++;
        if (consecutiveFailures >= 5) {
          console.log('\\n❌ 연속 5회 실패로 테스트 중단');
          break;
        }
      }

      // 10회마다 중간 통계 업데이트
      if (i % 10 === 0) {
        const stats = calculateStats(allResults);
        updateProgress(i, ITERATIONS, stats);
      }

      // API 부하 방지
      await new Promise(resolve => setTimeout(resolve, 30));
    } catch (error) {
      console.log(`\\n❌ 반복 ${i} 실행 중 오류:`, error.message);
      consecutiveFailures++;
      if (consecutiveFailures >= 5) {
        console.log('연속 실패로 테스트 중단');
        break;
      }
    }
  }

  console.log('\\n\\n📊 최종 결과 분석 중...');

  // 최종 통계 계산
  const finalStats = calculateStats(allResults);

  // 결과 저장
  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, '-')
    .substring(0, 19);
  const resultsFile = path.join(
    RESULTS_DIR,
    `mode-independence-${timestamp}.json`
  );

  const fullResults = {
    test_info: {
      test_text: TEST_TEXT,
      total_iterations: ITERATIONS,
      completed_iterations: allResults.length,
      timestamp: new Date().toISOString(),
    },
    statistics: finalStats,
    detailed_results: allResults.slice(-20), // 마지막 20개 결과만 저장
  };

  fs.writeFileSync(resultsFile, JSON.stringify(fullResults, null, 2));

  // 콘솔 리포트
  console.log('='.repeat(60));
  console.log('🔄 모드 독립성 검증 테스트 결과');
  console.log('='.repeat(60));

  console.log(
    `\\n✅ 성공률: ${finalStats.success_rate}% (${finalStats.successful_tests}/${finalStats.total_tests})`
  );
  console.log(
    `🔒 독립성률: ${finalStats.independence_rate}% (${finalStats.independent_tests}/${finalStats.successful_tests})`
  );

  console.log(`\\n📈 모드 드리프트 통계:`);
  console.log(`   평균: ${finalStats.drift_stats.avg}%`);
  console.log(`   중간값: ${finalStats.drift_stats.median}%`);
  console.log(`   최대: ${finalStats.drift_stats.max}%`);
  console.log(`   95%ile: ${finalStats.drift_stats.p95}%`);

  console.log(`\\n🎯 확률 분포:`);
  console.log(
    `   Lite1: ${finalStats.probability_stats.lite1.avg}% (${finalStats.probability_stats.lite1.min}-${finalStats.probability_stats.lite1.max}%)`
  );
  console.log(
    `   Pro:   ${finalStats.probability_stats.pro.avg}% (${finalStats.probability_stats.pro.min}-${finalStats.probability_stats.pro.max}%)`
  );
  console.log(
    `   Lite2: ${finalStats.probability_stats.lite2.avg}% (${finalStats.probability_stats.lite2.min}-${finalStats.probability_stats.lite2.max}%)`
  );

  console.log(`\\n⚡ 성능 통계:`);
  console.log(
    `   평균 총 시간: ${finalStats.performance_stats.avg_total_time}ms`
  );
  console.log(
    `   범위: ${finalStats.performance_stats.min_total_time}-${finalStats.performance_stats.max_total_time}ms`
  );

  // 결과 평가
  console.log(`\\n🏆 종합 평가:`);
  if (parseFloat(finalStats.independence_rate) >= 95) {
    console.log('   ✅ EXCELLENT: 모드 독립성이 완벽하게 유지됨');
  } else if (parseFloat(finalStats.independence_rate) >= 90) {
    console.log('   🟢 GOOD: 모드 독립성이 양호하게 유지됨');
  } else if (parseFloat(finalStats.independence_rate) >= 80) {
    console.log('   🟡 WARNING: 모드 독립성에 일부 문제 있음');
  } else {
    console.log('   🔴 CRITICAL: 모드 독립성 심각한 문제 발견');
  }

  if (parseFloat(finalStats.drift_stats.avg) <= 0.1) {
    console.log('   ✅ 드리프트가 허용 범위 내 (≤0.1%)');
  } else {
    console.log('   ⚠️  드리프트가 허용 범위 초과 (>0.1%)');
  }

  console.log(`\\n💾 상세 결과 저장: ${resultsFile}`);
  console.log('✅ 모드 독립성 테스트 완료!');

  return fullResults;
}

// 메인 실행
const isMainModule = import.meta.url === `file://${process.argv[1]}`;
if (isMainModule) {
  runModeIndependenceTest().catch(error => {
    console.error('❌ 테스트 실행 중 오류 발생:', error);
    process.exit(1);
  });
}

export { runModeIndependenceTest };
