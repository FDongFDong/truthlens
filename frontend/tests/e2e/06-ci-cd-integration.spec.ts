/**
 * TruthLens CI/CD 통합 E2E 테스트
 *
 * 목적: CI/CD 파이프라인에서 실행되는 안정적이고 빠른 테스트
 * 특징: 환경별 설정, 병렬 실행, 실패 복구, 아티팩트 수집
 * 환경: GitHub Actions, GitLab CI, Jenkins 등 CI/CD 환경 지원
 */

import { test, expect, Page, BrowserContext } from '@playwright/test';

// CI/CD 환경 감지
const isCI = !!process.env.CI;
const ciProvider = process.env.CI_PROVIDER || detectCIProvider();
const testEnvironment = process.env.TEST_ENV || 'staging';

// CI 환경별 설정
const CI_CONFIG = {
  timeouts: {
    test: isCI ? 60000 : 30000,        // CI에서는 더 긴 타임아웃
    expect: isCI ? 10000 : 5000,
    page: isCI ? 15000 : 10000
  },
  retries: isCI ? 2 : 0,               // CI에서만 재시도
  workers: isCI ? 2 : undefined        // CI에서는 병렬도 제한
};

// 환경별 엔드포인트
const ENDPOINTS = {
  development: 'http://localhost:3000',
  staging: process.env.STAGING_URL || 'https://staging.truthlens.ai',
  production: process.env.PRODUCTION_URL || 'https://truthlens.ai'
};

// CI 전용 테스트 데이터 (안정성 중심)
const CI_TEST_DATA = {
  reliable_human: {
    text: '오늘은 정말 좋은 날씨네요. 아침에 일어나서 창문을 열었더니 시원한 바람이 불어왔어요.',
    expectedRange: [0, 30],
    category: 'human_written'
  },
  reliable_ai: {
    text: '인공지능 기술의 발전은 현대 사회에 많은 변화를 가져왔습니다. 특히 자연어 처리 분야에서의 혁신적인 발전이 주목받고 있습니다.',
    expectedRange: [70, 100],
    category: 'ai_generated'
  }
};

function detectCIProvider(): string {
  if (process.env.GITHUB_ACTIONS) return 'github';
  if (process.env.GITLAB_CI) return 'gitlab';
  if (process.env.JENKINS_URL) return 'jenkins';
  if (process.env.CIRCLECI) return 'circle';
  return 'unknown';
}

test.describe('CI/CD 안정성 테스트', () => {
  test.setTimeout(CI_CONFIG.timeouts.test);

  test.beforeEach(async ({ page }) => {
    // CI 환경별 설정 적용
    page.setDefaultTimeout(CI_CONFIG.timeouts.page);

    // 환경별 엔드포인트 설정
    const baseURL = ENDPOINTS[testEnvironment as keyof typeof ENDPOINTS];
    console.log(`🌐 테스트 환경: ${testEnvironment} (${baseURL})`);
    console.log(`🏗️ CI 제공자: ${ciProvider}`);

    await page.goto(baseURL);

    // 기본 헬스체크
    await expect(page.locator('[data-testid="app-title"]')).toBeVisible({
      timeout: CI_CONFIG.timeouts.expect
    });
  });

  test('기본 기능 안정성 검증', async ({ page }) => {
    // CI 환경에서 가장 안정적인 테스트
    await page.locator('[data-testid="text-input"]').fill(CI_TEST_DATA.reliable_human.text);
    await page.locator('[data-testid="mode-lite"]').click();

    const startTime = Date.now();
    await page.locator('[data-testid="analyze-button"]').click();

    // CI 환경에서는 더 관대한 타임아웃
    await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({
      timeout: CI_CONFIG.timeouts.expect * 2
    });

    const analysisTime = Date.now() - startTime;
    console.log(`⏱️ 분석 시간: ${analysisTime}ms`);

    // 결과 검증
    const probabilityElement = page.locator('[data-testid="ai-probability-value"]');
    await expect(probabilityElement).toBeVisible();

    const probability = await getProbabilityValue(page);
    const [minExpected, maxExpected] = CI_TEST_DATA.reliable_human.expectedRange;

    console.log(`📊 AI 확률: ${probability}% (예상: ${minExpected}-${maxExpected}%)`);

    // CI에서는 더 관대한 범위 허용
    const tolerance = 15;
    expect(probability).toBeGreaterThanOrEqual(minExpected - tolerance);
    expect(probability).toBeLessThanOrEqual(maxExpected + tolerance);

    // CI 메트릭 수집
    await collectCIMetrics(page, {
      testName: 'basic_functionality',
      analysisTime,
      probability,
      environment: testEnvironment
    });
  });

  test('에러 복구 안정성', async ({ page }) => {
    // 의도적으로 에러 상황 생성 후 복구 테스트
    await page.locator('[data-testid="analyze-button"]').click();

    // 에러 메시지 확인
    await expect(page.locator('[data-testid="error-message"]')).toBeVisible({
      timeout: CI_CONFIG.timeouts.expect
    });

    // 복구 동작
    await page.locator('[data-testid="text-input"]').fill(CI_TEST_DATA.reliable_ai.text);
    await page.locator('[data-testid="analyze-button"]').click();

    // 정상 동작 확인
    await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({
      timeout: CI_CONFIG.timeouts.expect * 2
    });

    console.log('✅ 에러 복구 성공');
  });

  test('브라우저 호환성 기본 검증', async ({ page, browserName }) => {
    console.log(`🌐 브라우저: ${browserName}`);

    await page.locator('[data-testid="text-input"]').fill(CI_TEST_DATA.reliable_human.text);
    await page.locator('[data-testid="mode-lite"]').click();
    await page.locator('[data-testid="analyze-button"]').click();

    await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({
      timeout: CI_CONFIG.timeouts.expect * 2
    });

    // 브라우저별 메트릭 수집
    await collectCIMetrics(page, {
      testName: 'browser_compatibility',
      browser: browserName,
      environment: testEnvironment
    });

    console.log(`✅ ${browserName} 호환성 확인`);
  });
});

test.describe('CI/CD 성능 기준선', () => {
  test('성능 임계값 검증', async ({ page }) => {
    const performanceThresholds = {
      pageLoad: 5000,    // CI에서는 더 관대한 기준
      analysis: 10000,
      memory: 100 * 1024 * 1024 // 100MB
    };

    // 페이지 로드 성능
    const pageLoadStart = Date.now();
    await page.goto(ENDPOINTS[testEnvironment as keyof typeof ENDPOINTS]);
    await expect(page.locator('[data-testid="app-title"]')).toBeVisible();
    const pageLoadTime = Date.now() - pageLoadStart;

    console.log(`📄 페이지 로드: ${pageLoadTime}ms`);
    expect(pageLoadTime).toBeLessThan(performanceThresholds.pageLoad);

    // 분석 성능
    await page.locator('[data-testid="text-input"]').fill(CI_TEST_DATA.reliable_human.text);

    const analysisStart = Date.now();
    await page.locator('[data-testid="analyze-button"]').click();
    await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({
      timeout: performanceThresholds.analysis + 2000
    });
    const analysisTime = Date.now() - analysisStart;

    console.log(`⚡ 분석 시간: ${analysisTime}ms`);
    expect(analysisTime).toBeLessThan(performanceThresholds.analysis);

    // 메모리 사용량 (가능한 경우)
    const memoryUsage = await page.evaluate(() => {
      return (performance as any).memory ? (performance as any).memory.usedJSHeapSize : null;
    });

    if (memoryUsage) {
      console.log(`🧠 메모리 사용: ${(memoryUsage / 1024 / 1024).toFixed(1)}MB`);
      expect(memoryUsage).toBeLessThan(performanceThresholds.memory);
    }

    // 성능 메트릭 CI 아티팩트로 저장
    await collectCIMetrics(page, {
      testName: 'performance_baseline',
      pageLoadTime,
      analysisTime,
      memoryUsage,
      thresholds: performanceThresholds
    });
  });

  test('부하 상황 안정성', async ({ page, context }) => {
    // 다중 요청 시뮬레이션
    const requests = [];

    for (let i = 0; i < 3; i++) {
      const newPage = await context.newPage();
      requests.push(performAnalysis(newPage, CI_TEST_DATA.reliable_ai.text));
    }

    const results = await Promise.allSettled(requests);

    const successCount = results.filter(r => r.status === 'fulfilled').length;
    console.log(`✅ 성공: ${successCount}/3`);

    // CI에서는 최소 2/3 성공하면 통과
    expect(successCount).toBeGreaterThanOrEqual(2);

    // 실패한 요청 로그
    results.forEach((result, index) => {
      if (result.status === 'rejected') {
        console.log(`❌ 요청 ${index + 1} 실패:`, result.reason);
      }
    });
  });
});

test.describe('CI/CD 환경별 테스트', () => {
  test.skip(({ browserName }) => browserName === 'webkit' && ciProvider === 'github',
    'GitHub Actions에서 WebKit 불안정성으로 인한 스킵'
  );

  test('Staging 환경 통합 테스트', async ({ page }) => {
    test.skip(testEnvironment !== 'staging', 'Staging 환경이 아님');

    await page.locator('[data-testid="text-input"]').fill(CI_TEST_DATA.reliable_human.text);
    await page.locator('[data-testid="mode-pro"]').click();
    await page.locator('[data-testid="analyze-button"]').click();

    await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({
      timeout: CI_CONFIG.timeouts.expect * 3 // Staging은 더 느릴 수 있음
    });

    // Staging 특화 검증
    await expect(page.locator('[data-testid="staging-banner"]')).toBeVisible();

    console.log('✅ Staging 환경 검증 완료');
  });

  test('Production 환경 스모크 테스트', async ({ page }) => {
    test.skip(testEnvironment !== 'production', 'Production 환경이 아님');

    // Production에서는 최소한의 테스트만 실행
    await expect(page.locator('[data-testid="app-title"]')).toBeVisible();
    await expect(page.locator('[data-testid="text-input"]')).toBeVisible();
    await expect(page.locator('[data-testid="analyze-button"]')).toBeVisible();

    // 간단한 분석 테스트
    await page.locator('[data-testid="text-input"]').fill('간단한 테스트 텍스트입니다.');
    await page.locator('[data-testid="analyze-button"]').click();

    await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({
      timeout: CI_CONFIG.timeouts.expect * 4 // Production은 캐싱으로 빠를 수도 있음
    });

    console.log('✅ Production 스모크 테스트 완료');
  });
});

test.describe('CI/CD 아티팩트 수집', () => {
  test.afterEach(async ({ page }, testInfo) => {
    // 테스트 실패 시 추가 디버깅 정보 수집
    if (testInfo.status === 'failed') {
      console.log('🔍 테스트 실패 - 디버깅 정보 수집 중...');

      // 콘솔 에러 수집
      const consoleErrors = await page.evaluate(() => {
        return (window as any).__consoleErrors || [];
      });

      if (consoleErrors.length > 0) {
        console.log('❌ 콘솔 에러:', consoleErrors);
      }

      // 네트워크 실패 정보
      const networkErrors = await page.evaluate(() => {
        return (window as any).__networkErrors || [];
      });

      if (networkErrors.length > 0) {
        console.log('🌐 네트워크 에러:', networkErrors);
      }

      // 현재 URL 및 상태
      console.log('📍 현재 URL:', page.url());

      // 로컬 스토리지 상태
      const localStorage = await page.evaluate(() => {
        const items: Record<string, any> = {};
        for (let i = 0; i < window.localStorage.length; i++) {
          const key = window.localStorage.key(i);
          if (key) {
            items[key] = window.localStorage.getItem(key);
          }
        }
        return items;
      });

      console.log('💾 로컬 스토리지:', localStorage);
    }

    // CI 메트릭 최종 수집
    if (isCI) {
      await collectCIMetrics(page, {
        testName: testInfo.title,
        status: testInfo.status,
        duration: testInfo.duration,
        browser: testInfo.project.name,
        retry: testInfo.retry
      });
    }
  });

  test('CI 메트릭 및 리포트 생성', async ({ page }) => {
    const testStartTime = Date.now();

    await page.locator('[data-testid="text-input"]').fill(CI_TEST_DATA.reliable_human.text);
    await page.locator('[data-testid="analyze-button"]').click();
    await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();

    const testDuration = Date.now() - testStartTime;

    // 종합 리포트 생성
    const report = {
      timestamp: new Date().toISOString(),
      environment: testEnvironment,
      ciProvider,
      testDuration,
      browser: process.env.BROWSER_NAME,
      commit: process.env.GITHUB_SHA || process.env.CI_COMMIT_SHA,
      branch: process.env.GITHUB_REF_NAME || process.env.CI_COMMIT_REF_NAME,
      buildNumber: process.env.GITHUB_RUN_NUMBER || process.env.CI_PIPELINE_ID
    };

    console.log('📊 CI 테스트 리포트:', JSON.stringify(report, null, 2));

    // CI 환경별 아티팩트 저장
    if (isCI) {
      await saveCIArtifact('test-report.json', JSON.stringify(report, null, 2));
    }
  });
});

// CI 전용 헬퍼 함수들
async function performAnalysis(page: Page, text: string): Promise<number> {
  await page.goto(ENDPOINTS[testEnvironment as keyof typeof ENDPOINTS]);
  await expect(page.locator('[data-testid="app-title"]')).toBeVisible();

  await page.locator('[data-testid="text-input"]').fill(text);
  await page.locator('[data-testid="analyze-button"]').click();

  await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({
    timeout: CI_CONFIG.timeouts.expect * 2
  });

  return await getProbabilityValue(page);
}

async function getProbabilityValue(page: Page): Promise<number> {
  const probabilityText = await page.locator('[data-testid="ai-probability-value"]').textContent();
  return parseInt(probabilityText?.replace(/[^\d]/g, '') || '0');
}

async function collectCIMetrics(page: Page, metrics: Record<string, any>): Promise<void> {
  if (!isCI) return;

  const enhancedMetrics = {
    ...metrics,
    timestamp: new Date().toISOString(),
    userAgent: await page.evaluate(() => navigator.userAgent),
    viewport: await page.evaluate(() => ({
      width: window.innerWidth,
      height: window.innerHeight
    })),
    performance: await page.evaluate(() => {
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      return navigation ? {
        domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
        loadComplete: navigation.loadEventEnd - navigation.loadEventStart
      } : null;
    })
  };

  // CI 제공자별 메트릭 저장
  switch (ciProvider) {
    case 'github':
      console.log('::notice title=CI Metrics::' + JSON.stringify(enhancedMetrics));
      break;
    case 'gitlab':
      console.log('CI_METRICS=' + JSON.stringify(enhancedMetrics));
      break;
    default:
      console.log('📊 CI 메트릭:', enhancedMetrics);
  }
}

async function saveCIArtifact(filename: string, content: string): Promise<void> {
  if (!isCI) return;

  const fs = require('fs');
  const path = require('path');

  const artifactDir = process.env.CI_ARTIFACT_DIR || './test-results';

  if (!fs.existsSync(artifactDir)) {
    fs.mkdirSync(artifactDir, { recursive: true });
  }

  const filePath = path.join(artifactDir, filename);
  fs.writeFileSync(filePath, content);

  console.log(`💾 아티팩트 저장: ${filePath}`);
}

// CI 환경 설정 검증
test.beforeAll(async () => {
  console.log('🏗️ CI/CD 환경 설정:');
  console.log(`  - CI 여부: ${isCI}`);
  console.log(`  - CI 제공자: ${ciProvider}`);
  console.log(`  - 테스트 환경: ${testEnvironment}`);
  console.log(`  - 타임아웃: ${CI_CONFIG.timeouts.test}ms`);
  console.log(`  - 재시도: ${CI_CONFIG.retries}회`);
  console.log(`  - 병렬도: ${CI_CONFIG.workers || 'auto'}`);

  // 환경 변수 검증
  const requiredEnvVars = ['CI', 'TEST_ENV'];
  const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);

  if (missingVars.length > 0) {
    console.warn(`⚠️ 누락된 환경 변수: ${missingVars.join(', ')}`);
  }
});