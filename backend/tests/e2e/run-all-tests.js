#!/usr/bin/env node
/**
 * TruthLens 통합 E2E 테스트 실행 스크립트
 * 모든 테스트를 순차적으로 실행하고 포괄적인 리포트 생성
 */

import { execSync } from 'child_process';
import { fileURLToPath } from 'url';
import path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('🚀 TruthLens 통합 E2E 테스트 시작');
console.log('='.repeat(50));

const tests = [
  {
    name: '기준선 정확도 테스트',
    script: 'baseline-accuracy-test.js',
    description: '다양한 한국어 텍스트 샘플로 정확도 검증',
  },
  {
    name: '모드 독립성 테스트',
    script: 'mode-independence-test.js',
    description: 'lite → pro → lite 패턴으로 모드 간 독립성 검증',
  },
  {
    name: '성능 벤치마크 테스트',
    script: 'performance-benchmark.js',
    description: '동시 사용자 환경에서 성능 및 처리량 측정',
  },
];

let allTestsSuccessful = true;

// 각 테스트 실행
for (const test of tests) {
  console.log(`\n📋 ${test.name} 실행 중...`);
  console.log(`   ${test.description}`);

  try {
    const testPath = path.join(__dirname, test.script);
    execSync(`node "${testPath}"`, {
      stdio: 'inherit',
      cwd: __dirname,
    });
    console.log(`✅ ${test.name} 완료`);
  } catch (error) {
    console.error(`❌ ${test.name} 실패:`, error.message);
    allTestsSuccessful = false;
  }
}

// 통합 리포트 생성
console.log('\n📊 통합 테스트 리포트 생성 중...');
try {
  const reporterPath = path.join(__dirname, 'test-result-reporter.js');
  execSync(`node "${reporterPath}"`, {
    stdio: 'inherit',
    cwd: __dirname,
  });
  console.log('✅ 통합 리포트 생성 완료');
} catch (error) {
  console.error('❌ 리포트 생성 실패:', error.message);
  allTestsSuccessful = false;
}

// 최종 결과
console.log(`\n${'='.repeat(50)}`);
if (allTestsSuccessful) {
  console.log('🎉 모든 TruthLens E2E 테스트 완료!');
  console.log('📁 결과 파일:');
  console.log('   - 테스트 결과: tests/e2e/results/');
  console.log('   - 분석 리포트: tests/e2e/reports/');
} else {
  console.log('⚠️  일부 테스트 실패 - 로그를 확인하세요');
  process.exit(1);
}

console.log('\n💡 다음 단계:');
console.log('   1. 기술 리포트 검토 (reports/technical-report-*.md)');
console.log('   2. 경영진 요약 확인 (reports/executive-summary-*.md)');
console.log(
  '   3. 발견된 이슈 해결 (상세 데이터: reports/detailed-report-*.json)'
);
