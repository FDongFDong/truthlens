/**
 * TruthLens E2E 정확도 베이스라인 테스트
 * 다양한 한국어 텍스트 샘플로 AI 탐지 정확도를 측정
 */

/* global fetch */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 테스트 설정
const API_BASE_URL = 'http://localhost:8000/api/v1/truthlens';
const DATASET_PATH = path.join(__dirname, 'datasets', 'baseline-dataset.json');
const RESULTS_DIR = path.join(__dirname, 'results');

// 결과 저장 디렉토리 생성
if (!fs.existsSync(RESULTS_DIR)) {
  fs.mkdirSync(RESULTS_DIR, { recursive: true });
}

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
 * AI 확률을 기반으로 분류 결과 결정
 * - 50% 이상이면 AI로 분류
 * - 50% 미만이면 Human으로 분류
 */
function classifyResult(aiProbability) {
  return aiProbability >= 50 ? 'ai' : 'human';
}

/**
 * 정확도 계산
 */
function calculateAccuracy(results) {
  const total = results.length;
  const correct = results.filter(r => r.correct).length;
  return {
    accuracy: ((correct / total) * 100).toFixed(2),
    correct,
    total,
  };
}

/**
 * 카테고리별/난이도별 분석
 */
function analyzeByCategory(results) {
  const categories = {};
  const difficulties = {};

  results.forEach(result => {
    // 카테고리별 분석
    if (!categories[result.category]) {
      categories[result.category] = { correct: 0, total: 0 };
    }
    categories[result.category].total++;
    if (result.correct) categories[result.category].correct++;

    // 난이도별 분석
    if (!difficulties[result.difficulty]) {
      difficulties[result.difficulty] = { correct: 0, total: 0 };
    }
    difficulties[result.difficulty].total++;
    if (result.correct) difficulties[result.difficulty].correct++;
  });

  // 정확도 계산
  Object.keys(categories).forEach(key => {
    const cat = categories[key];
    cat.accuracy = ((cat.correct / cat.total) * 100).toFixed(2);
  });

  Object.keys(difficulties).forEach(key => {
    const diff = difficulties[key];
    diff.accuracy = ((diff.correct / diff.total) * 100).toFixed(2);
  });

  return { categories, difficulties };
}

/**
 * 성능 통계 계산
 */
function calculatePerformanceStats(results) {
  const responseTimes = results.map(r => r.processingTimeMs);
  responseTimes.sort((a, b) => a - b);

  const len = responseTimes.length;
  return {
    avg: (responseTimes.reduce((a, b) => a + b, 0) / len).toFixed(2),
    median:
      len % 2 === 0
        ? ((responseTimes[len / 2 - 1] + responseTimes[len / 2]) / 2).toFixed(2)
        : responseTimes[Math.floor(len / 2)].toFixed(2),
    p95: responseTimes[Math.floor(len * 0.95)],
    min: responseTimes[0],
    max: responseTimes[len - 1],
  };
}

/**
 * 메인 테스트 실행 함수
 */
async function runBaselineTest() {
  console.log('🚀 TruthLens 정확도 베이스라인 테스트 시작');
  console.log('='.repeat(60));

  // 데이터셋 로드
  const dataset = JSON.parse(fs.readFileSync(DATASET_PATH, 'utf-8'));
  console.log(`📊 테스트 데이터: ${dataset.samples.length}개 샘플`);
  console.log(`   - 인간 작성: ${dataset.human_samples}개`);
  console.log(`   - AI 생성: ${dataset.ai_samples}개`);
  console.log('');

  const results = {
    timestamp: new Date().toISOString(),
    dataset_info: {
      total_samples: dataset.total_samples,
      human_samples: dataset.human_samples,
      ai_samples: dataset.ai_samples,
    },
    lite_mode: [],
    pro_mode: [],
    summary: {},
  };

  // Lite 모드 테스트
  console.log('🔵 Lite 모드 테스트 진행 중...');
  for (let i = 0; i < dataset.samples.length; i++) {
    const sample = dataset.samples[i];
    process.stdout.write(
      `   [${i + 1}/${dataset.samples.length}] ${sample.id}...`
    );

    try {
      const apiResult = await analyzeText(sample.text, 'lite');
      const predicted = classifyResult(apiResult.aiProbability);
      const correct = predicted === sample.ground_truth;

      const result = {
        id: sample.id,
        ground_truth: sample.ground_truth,
        predicted,
        correct,
        confidence: apiResult.confidence,
        aiProbability: apiResult.aiProbability,
        processingTimeMs: apiResult.processingTimeMs,
        category: sample.category,
        difficulty: sample.difficulty,
        style: sample.style,
        length: sample.length,
      };

      results.lite_mode.push(result);
      console.log(
        ` ${correct ? '✅' : '❌'} (${apiResult.aiProbability}%, ${apiResult.processingTimeMs}ms)`
      );

      // API 부하 방지를 위한 짧은 대기
      await new Promise(resolve => setTimeout(resolve, 100));
    } catch (error) {
      console.log(` ❌ ERROR: ${error.message}`);
      results.lite_mode.push({
        id: sample.id,
        error: error.message,
        ground_truth: sample.ground_truth,
        category: sample.category,
        difficulty: sample.difficulty,
      });
    }
  }

  console.log('');

  // Pro 모드 테스트
  console.log('🟡 Pro 모드 테스트 진행 중...');
  for (let i = 0; i < dataset.samples.length; i++) {
    const sample = dataset.samples[i];
    process.stdout.write(
      `   [${i + 1}/${dataset.samples.length}] ${sample.id}...`
    );

    try {
      const apiResult = await analyzeText(sample.text, 'pro');
      const predicted = classifyResult(apiResult.aiProbability);
      const correct = predicted === sample.ground_truth;

      const result = {
        id: sample.id,
        ground_truth: sample.ground_truth,
        predicted,
        correct,
        confidence: apiResult.confidence,
        aiProbability: apiResult.aiProbability,
        processingTimeMs: apiResult.processingTimeMs,
        category: sample.category,
        difficulty: sample.difficulty,
        style: sample.style,
        length: sample.length,
        suggestions: apiResult.suggestions?.length || 0,
      };

      results.pro_mode.push(result);
      console.log(
        ` ${correct ? '✅' : '❌'} (${apiResult.aiProbability}%, ${apiResult.processingTimeMs}ms)`
      );

      // API 부하 방지를 위한 짧은 대기
      await new Promise(resolve => setTimeout(resolve, 100));
    } catch (error) {
      console.log(` ❌ ERROR: ${error.message}`);
      results.pro_mode.push({
        id: sample.id,
        error: error.message,
        ground_truth: sample.ground_truth,
        category: sample.category,
        difficulty: sample.difficulty,
      });
    }
  }

  console.log('');
  console.log('📈 결과 분석 중...');

  // 결과 분석
  const liteResults = results.lite_mode.filter(r => !r.error);
  const proResults = results.pro_mode.filter(r => !r.error);

  // 전체 정확도
  const liteAccuracy = calculateAccuracy(liteResults);
  const proAccuracy = calculateAccuracy(proResults);

  // 카테고리별/난이도별 분석
  const liteAnalysis = analyzeByCategory(liteResults);
  const proAnalysis = analyzeByCategory(proResults);

  // 성능 통계
  const litePerformance = calculatePerformanceStats(liteResults);
  const proPerformance = calculatePerformanceStats(proResults);

  // 요약 생성
  results.summary = {
    lite_mode: {
      accuracy: liteAccuracy,
      performance: litePerformance,
      analysis: liteAnalysis,
    },
    pro_mode: {
      accuracy: proAccuracy,
      performance: proPerformance,
      analysis: proAnalysis,
    },
    mode_comparison: {
      accuracy_difference: (
        parseFloat(proAccuracy.accuracy) - parseFloat(liteAccuracy.accuracy)
      ).toFixed(2),
      avg_time_difference: (
        parseFloat(proPerformance.avg) - parseFloat(litePerformance.avg)
      ).toFixed(2),
    },
  };

  // 결과 저장
  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, '-')
    .substring(0, 19);
  const resultsFile = path.join(RESULTS_DIR, `baseline-test-${timestamp}.json`);
  fs.writeFileSync(resultsFile, JSON.stringify(results, null, 2));

  // 콘솔 리포트 출력
  console.log('='.repeat(60));
  console.log('📊 TruthLens 정확도 베이스라인 테스트 결과');
  console.log('='.repeat(60));

  console.log('\\n🎯 전체 정확도:');
  console.log(
    `   Lite 모드: ${liteAccuracy.accuracy}% (${liteAccuracy.correct}/${liteAccuracy.total})`
  );
  console.log(
    `   Pro 모드:  ${proAccuracy.accuracy}% (${proAccuracy.correct}/${proAccuracy.total})`
  );
  console.log(
    `   차이:      ${results.summary.mode_comparison.accuracy_difference}%`
  );

  console.log('\\n⚡ 성능 통계:');
  console.log(
    `   Lite 모드: 평균 ${litePerformance.avg}ms (95%ile: ${litePerformance.p95}ms)`
  );
  console.log(
    `   Pro 모드:  평균 ${proPerformance.avg}ms (95%ile: ${proPerformance.p95}ms)`
  );
  console.log(
    `   차이:      +${results.summary.mode_comparison.avg_time_difference}ms`
  );

  console.log('\\n📊 난이도별 정확도 (Lite / Pro):');
  Object.keys(liteAnalysis.difficulties).forEach(diff => {
    const lite = liteAnalysis.difficulties[diff];
    const pro = proAnalysis.difficulties[diff];
    console.log(
      `   ${diff.padEnd(6)}: ${lite.accuracy}% / ${pro.accuracy}% (${lite.correct}+${pro.correct}/${lite.total + pro.total})`
    );
  });

  console.log('\\n📝 카테고리별 정확도 (Lite / Pro):');
  Object.keys(liteAnalysis.categories).forEach(cat => {
    const lite = liteAnalysis.categories[cat];
    const pro = proAnalysis.categories[cat];
    console.log(`   ${cat.padEnd(20)}: ${lite.accuracy}% / ${pro.accuracy}%`);
  });

  console.log(`\\n💾 상세 결과 저장: ${resultsFile}`);
  console.log('✅ 베이스라인 테스트 완료!');

  return results;
}

// 메인 실행 (ES Module에서는 다른 방식으로 체크)
const isMainModule = import.meta.url === `file://${process.argv[1]}`;
if (isMainModule) {
  runBaselineTest().catch(error => {
    console.error('❌ 테스트 실행 중 오류 발생:', error);
    process.exit(1);
  });
}

export { runBaselineTest, analyzeText, calculateAccuracy };
