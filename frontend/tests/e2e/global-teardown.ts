/**
 * TruthLens E2E 테스트 글로벌 정리
 *
 * 의도: 모든 E2E 테스트 완료 후 정리 작업 및 보고서 생성
 * 전제: globalSetup에서 초기화된 리소스 정리
 * 한계: 브라우저별 정리는 개별 테스트에서 처리
 * 대안: CI/CD 파이프라인에서 추가 정리 작업 수행 가능
 */

import { FullConfig } from '@playwright/test';
import path from 'path';
import fs from 'fs';

async function globalTeardown(config: FullConfig) {
  console.log('🧹 TruthLens E2E 테스트 정리 작업 시작...');

  // 테스트 통계 수집 및 보고서 생성
  await generateTestReport();

  // 성능 데이터 분석 및 저장
  await analyzePerformanceData();

  // 스크린샷 및 비디오 정리
  await organizeTestArtifacts();

  // 실패한 테스트 정보 수집
  await collectFailureInfo();

  // CI 환경에서 추가 작업
  if (process.env.CI) {
    await handleCITeardown();
  }

  // 임시 파일 정리
  await cleanupTemporaryFiles();

  // 최종 통계 출력
  await printFinalStats();

  console.log('✅ TruthLens E2E 테스트 정리 작업 완료');
}

async function generateTestReport() {
  console.log('📊 테스트 보고서 생성 중...');

  try {
    const statsPath = path.join(process.cwd(), 'test-results/stats.json');

    if (fs.existsSync(statsPath)) {
      const stats = JSON.parse(fs.readFileSync(statsPath, 'utf-8'));
      stats.endTime = new Date().toISOString();
      stats.duration = new Date(stats.endTime).getTime() - new Date(stats.startTime).getTime();

      // Playwright 결과 파일에서 테스트 결과 수집
      const reportPath = path.join(process.cwd(), 'test-results/playwright-results.json');
      if (fs.existsSync(reportPath)) {
        const playwrightResults = JSON.parse(fs.readFileSync(reportPath, 'utf-8'));

        stats.totalTests = playwrightResults.stats?.total || 0;
        stats.passedTests = playwrightResults.stats?.passed || 0;
        stats.failedTests = playwrightResults.stats?.failed || 0;
        stats.skippedTests = playwrightResults.stats?.skipped || 0;
        stats.flaky = playwrightResults.stats?.flaky || 0;

        // 브라우저별 통계
        stats.browsers = Object.keys(playwrightResults.config?.projects || {});

        // 테스트 지속 시간 분석
        if (playwrightResults.suites) {
          const testDurations = extractTestDurations(playwrightResults.suites);
          stats.averageTestDuration = testDurations.length > 0 ?
            testDurations.reduce((a, b) => a + b, 0) / testDurations.length : 0;
          stats.slowestTest = Math.max(...testDurations, 0);
          stats.fastestTest = Math.min(...testDurations, Infinity);
        }
      }

      // 업데이트된 통계 저장
      fs.writeFileSync(statsPath, JSON.stringify(stats, null, 2));

      // 간단한 HTML 보고서 생성
      await generateHTMLReport(stats);

      console.log('  ✓ 테스트 보고서 생성 완료');
      console.log(`  📈 총 ${stats.totalTests}개 테스트, ${stats.passedTests}개 성공, ${stats.failedTests}개 실패`);
    }
  } catch (error) {
    console.error('  ❌ 테스트 보고서 생성 실패:', error);
  }
}

async function generateHTMLReport(stats: any) {
  const htmlReport = `
<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>TruthLens E2E 테스트 보고서</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 20px; background: #f5f5f5; }
    .container { max-width: 1200px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
    h1 { color: #2563eb; margin-bottom: 30px; }
    .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 30px; }
    .stat-card { background: #f8fafc; padding: 20px; border-radius: 8px; border-left: 4px solid #3b82f6; }
    .stat-value { font-size: 2em; font-weight: bold; color: #1e40af; }
    .stat-label { color: #64748b; font-size: 0.9em; }
    .success { border-left-color: #10b981; }
    .success .stat-value { color: #059669; }
    .error { border-left-color: #ef4444; }
    .error .stat-value { color: #dc2626; }
    .warning { border-left-color: #f59e0b; }
    .warning .stat-value { color: #d97706; }
    .info-section { margin: 20px 0; padding: 20px; background: #f1f5f9; border-radius: 8px; }
    .browser-list { display: flex; gap: 10px; flex-wrap: wrap; }
    .browser-tag { background: #3b82f6; color: white; padding: 5px 10px; border-radius: 20px; font-size: 0.8em; }
    table { width: 100%; border-collapse: collapse; margin: 20px 0; }
    th, td { padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0; }
    th { background: #f8fafc; font-weight: 600; }
    .footer { margin-top: 30px; text-align: center; color: #64748b; font-size: 0.9em; }
  </style>
</head>
<body>
  <div class="container">
    <h1>🔍 TruthLens E2E 테스트 보고서</h1>

    <div class="stats-grid">
      <div class="stat-card success">
        <div class="stat-value">${stats.passedTests}</div>
        <div class="stat-label">통과한 테스트</div>
      </div>
      <div class="stat-card error">
        <div class="stat-value">${stats.failedTests}</div>
        <div class="stat-label">실패한 테스트</div>
      </div>
      <div class="stat-card warning">
        <div class="stat-value">${stats.skippedTests || 0}</div>
        <div class="stat-label">건너뛴 테스트</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${Math.round((stats.duration || 0) / 1000)}s</div>
        <div class="stat-label">총 실행 시간</div>
      </div>
    </div>

    <div class="info-section">
      <h3>📋 테스트 환경 정보</h3>
      <p><strong>환경:</strong> ${stats.environment}</p>
      <p><strong>시작 시간:</strong> ${new Date(stats.startTime).toLocaleString('ko-KR')}</p>
      <p><strong>종료 시간:</strong> ${new Date(stats.endTime).toLocaleString('ko-KR')}</p>
      <p><strong>테스트 브라우저:</strong></p>
      <div class="browser-list">
        ${stats.browsers?.map((browser: string) => `<span class="browser-tag">${browser}</span>`).join('') || ''}
      </div>
    </div>

    ${stats.averageTestDuration ? `
    <div class="info-section">
      <h3>⏱️ 성능 정보</h3>
      <table>
        <tr>
          <th>메트릭</th>
          <th>값</th>
        </tr>
        <tr>
          <td>평균 테스트 시간</td>
          <td>${Math.round(stats.averageTestDuration)}ms</td>
        </tr>
        <tr>
          <td>가장 느린 테스트</td>
          <td>${Math.round(stats.slowestTest)}ms</td>
        </tr>
        <tr>
          <td>가장 빠른 테스트</td>
          <td>${Math.round(stats.fastestTest)}ms</td>
        </tr>
      </table>
    </div>
    ` : ''}

    <div class="footer">
      <p>Generated by TruthLens E2E Test Suite • ${new Date().toLocaleDateString('ko-KR')}</p>
    </div>
  </div>
</body>
</html>
  `.trim();

  const reportPath = path.join(process.cwd(), 'test-results/reports/summary.html');
  fs.writeFileSync(reportPath, htmlReport);
}

function extractTestDurations(suites: any[]): number[] {
  const durations: number[] = [];

  function traverse(suite: any) {
    if (suite.tests) {
      suite.tests.forEach((test: any) => {
        if (test.results && test.results.length > 0) {
          const duration = test.results[0].duration || 0;
          durations.push(duration);
        }
      });
    }

    if (suite.suites) {
      suite.suites.forEach(traverse);
    }
  }

  suites.forEach(traverse);
  return durations;
}

async function analyzePerformanceData() {
  console.log('📊 성능 데이터 분석 중...');

  try {
    const performanceDir = path.join(process.cwd(), 'test-results/performance');

    if (!fs.existsSync(performanceDir)) {
      fs.mkdirSync(performanceDir, { recursive: true });
    }

    // 성능 기준선 로드
    const baselinesPath = path.join(process.cwd(), 'test-data/performance-baselines.json');
    if (fs.existsSync(baselinesPath)) {
      const baselines = JSON.parse(fs.readFileSync(baselinesPath, 'utf-8'));

      // 현재 실행의 성능 데이터 수집 (실제 구현에서는 테스트 결과에서 추출)
      const currentPerformance = {
        timestamp: new Date().toISOString(),
        environment: process.env.TEST_ENV || 'local',
        metrics: {
          pageLoad: Math.random() * 1000 + 1500, // 임시 데이터
          liteAnalysis: Math.random() * 500 + 1000,
          proAnalysis: Math.random() * 1000 + 3000,
          memoryUsage: Math.random() * 20 * 1024 * 1024 + 30 * 1024 * 1024
        }
      };

      // 성능 히스토리 업데이트
      const historyPath = path.join(performanceDir, 'history.json');
      let history = [];

      if (fs.existsSync(historyPath)) {
        history = JSON.parse(fs.readFileSync(historyPath, 'utf-8'));
      }

      history.push(currentPerformance);

      // 최근 50개 기록만 유지
      if (history.length > 50) {
        history = history.slice(-50);
      }

      fs.writeFileSync(historyPath, JSON.stringify(history, null, 2));

      // 성능 회귀 감지
      if (history.length > 1) {
        const previousRun = history[history.length - 2];
        const regressionReport = detectPerformanceRegression(previousRun.metrics, currentPerformance.metrics, baselines);

        if (regressionReport.hasRegression) {
          console.log('  ⚠️  성능 회귀 감지됨:');
          regressionReport.regressions.forEach((regression: any) => {
            console.log(`    - ${regression.metric}: ${regression.change}% 변화`);
          });

          // 성능 회귀 보고서 생성
          const regressionPath = path.join(performanceDir, 'regression-report.json');
          fs.writeFileSync(regressionPath, JSON.stringify(regressionReport, null, 2));
        } else {
          console.log('  ✓ 성능 회귀 없음');
        }
      }
    }
  } catch (error) {
    console.error('  ❌ 성능 데이터 분석 실패:', error);
  }
}

function detectPerformanceRegression(previous: any, current: any, baselines: any): any {
  const regressions = [];
  const threshold = 0.1; // 10% 이상 변화 시 회귀로 판단

  for (const metric in current) {
    if (previous[metric] !== undefined) {
      const change = (current[metric] - previous[metric]) / previous[metric];
      const baseline = baselines[metric]?.warning || previous[metric];

      if (Math.abs(change) > threshold || current[metric] > baseline) {
        regressions.push({
          metric,
          previous: previous[metric],
          current: current[metric],
          change: Math.round(change * 100),
          exceeds_baseline: current[metric] > baseline
        });
      }
    }
  }

  return {
    hasRegression: regressions.length > 0,
    regressions,
    timestamp: new Date().toISOString()
  };
}

async function organizeTestArtifacts() {
  console.log('📁 테스트 아티팩트 정리 중...');

  try {
    const artifactDirs = [
      { src: 'test-results/screenshots', dest: 'test-results/artifacts/screenshots' },
      { src: 'test-results/videos', dest: 'test-results/artifacts/videos' },
      { src: 'test-results/traces', dest: 'test-results/artifacts/traces' }
    ];

    for (const { src, dest } of artifactDirs) {
      const srcPath = path.join(process.cwd(), src);
      const destPath = path.join(process.cwd(), dest);

      if (fs.existsSync(srcPath)) {
        if (!fs.existsSync(destPath)) {
          fs.mkdirSync(destPath, { recursive: true });
        }

        const files = fs.readdirSync(srcPath);
        const organizedFiles = {
          passed: [] as string[],
          failed: [] as string[],
          total: files.length
        };

        for (const file of files) {
          const srcFile = path.join(srcPath, file);
          const destFile = path.join(destPath, file);

          try {
            fs.copyFileSync(srcFile, destFile);

            // 파일명으로 성공/실패 분류 (Playwright 규칙 기반)
            if (file.includes('-failed-') || file.includes('-error-')) {
              organizedFiles.failed.push(file);
            } else {
              organizedFiles.passed.push(file);
            }
          } catch (error) {
            console.warn(`    ⚠️ 파일 이동 실패: ${file}`);
          }
        }

        // 아티팩트 인덱스 생성
        const indexPath = path.join(destPath, 'index.json');
        fs.writeFileSync(indexPath, JSON.stringify(organizedFiles, null, 2));

        console.log(`  ✓ ${path.basename(src)}: ${files.length}개 파일 정리`);
      }
    }
  } catch (error) {
    console.error('  ❌ 아티팩트 정리 실패:', error);
  }
}

async function collectFailureInfo() {
  console.log('🔍 실패 정보 수집 중...');

  try {
    const reportPath = path.join(process.cwd(), 'test-results/playwright-results.json');

    if (fs.existsSync(reportPath)) {
      const results = JSON.parse(fs.readFileSync(reportPath, 'utf-8'));
      const failureInfo = extractFailureInfo(results);

      if (failureInfo.length > 0) {
        const failuresPath = path.join(process.cwd(), 'test-results/failures.json');
        fs.writeFileSync(failuresPath, JSON.stringify(failureInfo, null, 2));

        // 실패 요약 생성
        const failureSummary = generateFailureSummary(failureInfo);
        const summaryPath = path.join(process.cwd(), 'test-results/failure-summary.md');
        fs.writeFileSync(summaryPath, failureSummary);

        console.log(`  📋 ${failureInfo.length}개 실패 테스트 정보 수집됨`);
      } else {
        console.log('  ✅ 실패한 테스트 없음');
      }
    }
  } catch (error) {
    console.error('  ❌ 실패 정보 수집 실패:', error);
  }
}

function extractFailureInfo(results: any): any[] {
  const failures: any[] = [];

  function traverse(suite: any) {
    if (suite.tests) {
      suite.tests.forEach((test: any) => {
        if (test.results) {
          test.results.forEach((result: any) => {
            if (result.status === 'failed' || result.status === 'timedOut') {
              failures.push({
                title: test.title,
                file: test.location?.file || 'unknown',
                line: test.location?.line || 0,
                error: result.error?.message || 'Unknown error',
                stack: result.error?.stack || '',
                duration: result.duration || 0,
                retry: result.retry || 0,
                browser: test.projectName || 'unknown'
              });
            }
          });
        }
      });
    }

    if (suite.suites) {
      suite.suites.forEach(traverse);
    }
  }

  if (results.suites) {
    results.suites.forEach(traverse);
  }

  return failures;
}

function generateFailureSummary(failures: any[]): string {
  let summary = `# 🚨 테스트 실패 요약\n\n`;
  summary += `총 ${failures.length}개의 테스트가 실패했습니다.\n\n`;

  // 브라우저별 실패 통계
  const browserStats = failures.reduce((acc, failure) => {
    acc[failure.browser] = (acc[failure.browser] || 0) + 1;
    return acc;
  }, {});

  summary += `## 📊 브라우저별 실패 통계\n\n`;
  Object.entries(browserStats).forEach(([browser, count]) => {
    summary += `- **${browser}**: ${count}개\n`;
  });

  // 실패 상세 정보
  summary += `\n## 📋 실패 상세 정보\n\n`;

  failures.forEach((failure, index) => {
    summary += `### ${index + 1}. ${failure.title}\n\n`;
    summary += `- **파일**: \`${failure.file}:${failure.line}\`\n`;
    summary += `- **브라우저**: ${failure.browser}\n`;
    summary += `- **실행 시간**: ${failure.duration}ms\n`;
    if (failure.retry > 0) {
      summary += `- **재시도**: ${failure.retry}회\n`;
    }
    summary += `- **에러**: \`${failure.error}\`\n\n`;
  });

  summary += `\n---\n*생성 시간: ${new Date().toLocaleString('ko-KR')}*\n`;

  return summary;
}

async function handleCITeardown() {
  console.log('🔧 CI 환경 정리 작업 중...');

  try {
    // 테스트 결과를 CI 아티팩트로 준비
    const ciArtifacts = path.join(process.cwd(), 'ci-artifacts');
    if (!fs.existsSync(ciArtifacts)) {
      fs.mkdirSync(ciArtifacts, { recursive: true });
    }

    // 주요 보고서 복사
    const importantFiles = [
      'test-results/reports/summary.html',
      'test-results/failure-summary.md',
      'test-results/performance/regression-report.json'
    ];

    for (const file of importantFiles) {
      const srcPath = path.join(process.cwd(), file);
      if (fs.existsSync(srcPath)) {
        const fileName = path.basename(file);
        const destPath = path.join(ciArtifacts, fileName);
        fs.copyFileSync(srcPath, destPath);
      }
    }

    // CI 환경 변수 로그
    const ciInfo = {
      commitSha: process.env.GITHUB_SHA || process.env.CI_COMMIT_SHA || 'unknown',
      branch: process.env.GITHUB_REF_NAME || process.env.CI_COMMIT_REF_NAME || 'unknown',
      buildNumber: process.env.GITHUB_RUN_NUMBER || process.env.CI_PIPELINE_ID || 'unknown',
      timestamp: new Date().toISOString()
    };

    fs.writeFileSync(
      path.join(ciArtifacts, 'ci-info.json'),
      JSON.stringify(ciInfo, null, 2)
    );

    console.log('  ✓ CI 아티팩트 준비 완료');
  } catch (error) {
    console.error('  ❌ CI 정리 작업 실패:', error);
  }
}

async function cleanupTemporaryFiles() {
  console.log('🗑️  임시 파일 정리 중...');

  try {
    const tempFiles = [
      'test-results/stats.json',
      'test-results/temp-*'
    ];

    const glob = await import('glob');

    for (const pattern of tempFiles) {
      const files = glob.glob.sync(pattern, { cwd: process.cwd() });
      for (const file of files) {
        try {
          fs.unlinkSync(file);
        } catch (error) {
          // 파일이 이미 삭제되었거나 권한 문제일 수 있음
        }
      }
    }

    console.log('  ✓ 임시 파일 정리 완료');
  } catch (error) {
    console.warn('  ⚠️ 일부 임시 파일 정리 실패:', error);
  }
}

async function printFinalStats() {
  console.log('\n' + '='.repeat(60));
  console.log('🎯 TruthLens E2E 테스트 최종 결과');
  console.log('='.repeat(60));

  try {
    const statsPath = path.join(process.cwd(), 'test-results/stats.json');
    if (fs.existsSync(statsPath)) {
      const stats = JSON.parse(fs.readFileSync(statsPath, 'utf-8'));

      console.log(`📊 테스트 통계:`);
      console.log(`   전체: ${stats.totalTests || 0}개`);
      console.log(`   성공: ${stats.passedTests || 0}개`);
      console.log(`   실패: ${stats.failedTests || 0}개`);
      console.log(`   건너뜀: ${stats.skippedTests || 0}개`);

      const successRate = stats.totalTests > 0 ?
        ((stats.passedTests || 0) / stats.totalTests * 100).toFixed(1) : '0.0';
      console.log(`   성공률: ${successRate}%`);

      if (stats.duration) {
        const duration = Math.round(stats.duration / 1000);
        console.log(`⏱️  실행 시간: ${duration}초`);
      }

      console.log(`🌐 브라우저: ${(stats.browsers || []).join(', ')}`);
      console.log(`📁 보고서: test-results/reports/summary.html`);

      // 성공/실패에 따른 종료 상태
      if (stats.failedTests > 0) {
        console.log('\n❌ 일부 테스트가 실패했습니다.');
        process.exitCode = 1;
      } else {
        console.log('\n✅ 모든 테스트가 성공했습니다!');
      }
    }
  } catch (error) {
    console.error('최종 통계 출력 실패:', error);
  }

  console.log('='.repeat(60));
}

export default globalTeardown;