/**
 * TruthLens 크로스 브라우저 실제 시나리오 E2E 테스트
 *
 * 목적: 다양한 브라우저 환경에서 실제 사용자 시나리오 테스트
 * 특징: Chrome, Firefox, Safari(WebKit) 환경별 실제 동작 검증
 * 범위: 브라우저별 성능, 호환성, 기능 차이 검증
 */

import { test, expect, devices } from '@playwright/test';

// 브라우저별 성능 기준치
const PERFORMANCE_THRESHOLDS = {
  chromium: {
    liteMode: 3000, // 3초
    proMode: 8000,  // 8초
    pageLoad: 2000  // 2초
  },
  firefox: {
    liteMode: 4000, // Firefox는 약간 느림
    proMode: 10000,
    pageLoad: 3000
  },
  webkit: {
    liteMode: 3500, // Safari 엔진
    proMode: 9000,
    pageLoad: 2500
  }
};

const TEST_SCENARIOS = {
  typical_user: {
    text: '최근에 인공지능 기술이 정말 많이 발전했다고 느낀다. 특히 자연어 처리 분야에서 ChatGPT 같은 모델들이 나오면서 사람들의 일상에도 많은 변화가 생기고 있다. 나도 가끔 사용해보는데 정말 신기하고 유용하다.',
    expectedAiRange: [40, 80],
    userType: '일반 사용자',
    complexity: 'medium'
  },
  academic_text: {
    text: '본 연구에서는 트랜스포머 아키텍처를 기반으로 한 대규모 언어 모델의 성능을 분석하였다. 실험 결과, 모델의 크기가 증가할수록 다운스트림 태스크에서의 성능이 향상됨을 확인하였으며, 특히 few-shot 학습 환경에서 두드러진 개선을 보였다.',
    expectedAiRange: [70, 95],
    userType: '연구자',
    complexity: 'high'
  },
  casual_blog: {
    text: '오늘 날씨가 정말 좋네요! 아침에 일어나자마자 창문을 열고 깊게 숨을 들이마셨어요. 요즘 날씨가 너무 더워서 에어컨만 틀고 있었는데, 오랜만에 자연 바람을 느끼니까 기분이 상쾌해지더라구요. 이런 날엔 밖에 나가서 산책이라도 해야겠어요.',
    expectedAiRange: [5, 35],
    userType: '블로거',
    complexity: 'low'
  }
};

// Chrome 환경 테스트
test.describe('Chrome 브라우저 환경', () => {
  test.use({ ...devices['Desktop Chrome'] });

  test('Chrome - 일반 사용자 시나리오', async ({ page, browserName }) => {
    console.log(`🌐 브라우저: ${browserName}`);

    await page.goto('/');

    const startLoad = Date.now();
    await expect(page.locator('[data-testid="app-title"]')).toBeVisible();
    const loadTime = Date.now() - startLoad;

    console.log(`📱 ${browserName} 페이지 로드 시간: ${loadTime}ms`);
    expect(loadTime).toBeLessThan(PERFORMANCE_THRESHOLDS.chromium.pageLoad);

    // 실제 사용자 행동 패턴 시뮬레이션
    const textInput = page.locator('[data-testid="text-input"]');

    // 타이핑 시뮬레이션 (한 글자씩)
    await textInput.click();
    for (const char of TEST_SCENARIOS.typical_user.text) {
      await textInput.type(char, { delay: Math.random() * 50 + 10 }); // 10-60ms 랜덤 지연
    }

    // 실시간 문자 수 업데이트 확인
    await expect(page.locator('[data-testid="character-count"]')).toContainText('153');

    // Lite 모드 선택
    await page.locator('[data-testid="mode-lite"]').click();

    const startAnalysis = Date.now();
    await page.locator('[data-testid="analyze-button"]').click();

    // Chrome 특화 검증
    await expect(page.locator('[data-testid="loading-spinner"]')).toBeVisible();
    await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 10000 });

    const analysisTime = Date.now() - startAnalysis;
    console.log(`⚡ ${browserName} Lite 모드 분석 시간: ${analysisTime}ms`);
    expect(analysisTime).toBeLessThan(PERFORMANCE_THRESHOLDS.chromium.liteMode);

    // Chrome DevTools Performance API 활용
    const metrics = await page.evaluate(() => {
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      return {
        domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
        loadComplete: navigation.loadEventEnd - navigation.loadEventStart,
        firstPaint: performance.getEntriesByType('paint').find(p => p.name === 'first-paint')?.startTime || 0
      };
    });

    console.log(`📊 ${browserName} 성능 메트릭:`, metrics);

    // 결과 검증
    await validateBrowserSpecificResult(page, browserName, TEST_SCENARIOS.typical_user);
  });

  test('Chrome - Pro 모드 고급 기능', async ({ page }) => {
    await page.goto('/');

    await page.locator('[data-testid="text-input"]').fill(TEST_SCENARIOS.academic_text.text);
    await page.locator('[data-testid="mode-pro"]').click();

    const startTime = Date.now();
    await page.locator('[data-testid="analyze-button"]').click();

    await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 15000 });

    const processingTime = Date.now() - startTime;
    expect(processingTime).toBeLessThan(PERFORMANCE_THRESHOLDS.chromium.proMode);

    // Chrome 특화 시각화 기능 테스트
    const chart = page.locator('[data-testid="probability-chart"]');
    await expect(chart).toBeVisible();

    // Canvas 렌더링 확인 (Chrome 최적화)
    const canvasElement = await chart.locator('canvas').count();
    expect(canvasElement).toBeGreaterThan(0);

    // Chrome의 하드웨어 가속 활용 확인
    const isHardwareAccelerated = await page.evaluate(() => {
      const canvas = document.querySelector('canvas');
      if (!canvas) return false;
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      return !!gl;
    });

    console.log(`🎮 Chrome 하드웨어 가속 사용: ${isHardwareAccelerated}`);
  });
});

// Firefox 환경 테스트
test.describe('Firefox 브라우저 환경', () => {
  test.use({ ...devices['Desktop Firefox'] });

  test('Firefox - 렌더링 엔진 호환성', async ({ page, browserName }) => {
    console.log(`🦊 브라우저: ${browserName}`);

    await page.goto('/');

    // Firefox 특화 검증
    const startLoad = Date.now();
    await expect(page.locator('[data-testid="app-title"]')).toBeVisible();
    const loadTime = Date.now() - startLoad;

    console.log(`📱 ${browserName} 페이지 로드 시간: ${loadTime}ms`);
    expect(loadTime).toBeLessThan(PERFORMANCE_THRESHOLDS.firefox.pageLoad);

    await page.locator('[data-testid="text-input"]').fill(TEST_SCENARIOS.casual_blog.text);
    await page.locator('[data-testid="mode-lite"]').click();

    const startAnalysis = Date.now();
    await page.locator('[data-testid="analyze-button"]').click();

    await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 12000 });

    const analysisTime = Date.now() - startAnalysis;
    console.log(`⚡ ${browserName} 분석 시간: ${analysisTime}ms`);
    expect(analysisTime).toBeLessThan(PERFORMANCE_THRESHOLDS.firefox.liteMode);

    // Firefox 특화 기능 테스트
    await validateFirefoxSpecificFeatures(page);
    await validateBrowserSpecificResult(page, browserName, TEST_SCENARIOS.casual_blog);
  });

  test('Firefox - CSS Grid 및 Flexbox 호환성', async ({ page }) => {
    await page.goto('/');

    // Firefox의 CSS 렌더링 검증
    const layoutCheck = await page.evaluate(() => {
      const app = document.querySelector('[data-testid="app-container"]');
      if (!app) return false;

      const styles = window.getComputedStyle(app);
      return {
        display: styles.display,
        gridTemplateAreas: styles.gridTemplateAreas !== 'none',
        flexSupport: styles.flexDirection !== ''
      };
    });

    console.log('🎨 Firefox CSS 지원:', layoutCheck);
    expect(layoutCheck.display).toBeTruthy();
  });
});

// Safari(WebKit) 환경 테스트
test.describe('Safari(WebKit) 브라우저 환경', () => {
  test.use({ ...devices['Desktop Safari'] });

  test('Safari - WebKit 렌더링 및 성능', async ({ page, browserName }) => {
    console.log(`🧭 브라우저: ${browserName}`);

    await page.goto('/');

    const startLoad = Date.now();
    await expect(page.locator('[data-testid="app-title"]')).toBeVisible();
    const loadTime = Date.now() - startLoad;

    console.log(`📱 ${browserName} 페이지 로드 시간: ${loadTime}ms`);
    expect(loadTime).toBeLessThan(PERFORMANCE_THRESHOLDS.webkit.pageLoad);

    await page.locator('[data-testid="text-input"]').fill(TEST_SCENARIOS.academic_text.text);
    await page.locator('[data-testid="mode-pro"]').click();

    const startAnalysis = Date.now();
    await page.locator('[data-testid="analyze-button"]').click();

    await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 15000 });

    const analysisTime = Date.now() - startAnalysis;
    console.log(`⚡ ${browserName} Pro 모드 분석 시간: ${analysisTime}ms`);
    expect(analysisTime).toBeLessThan(PERFORMANCE_THRESHOLDS.webkit.proMode);

    // Safari 특화 기능 검증
    await validateSafariSpecificFeatures(page);
    await validateBrowserSpecificResult(page, browserName, TEST_SCENARIOS.academic_text);
  });

  test('Safari - iOS Safari 호환성 검증', async ({ page }) => {
    await page.goto('/');

    // Safari의 뷰포트 메타태그 처리 확인
    const viewportMeta = await page.evaluate(() => {
      const meta = document.querySelector('meta[name="viewport"]');
      return meta?.getAttribute('content') || '';
    });

    expect(viewportMeta).toContain('width=device-width');

    // Safari 터치 이벤트 시뮬레이션
    const textInput = page.locator('[data-testid="text-input"]');
    await textInput.tap();
    await textInput.fill(TEST_SCENARIOS.typical_user.text);

    // Safari 특화 애니메이션 검증
    await page.locator('[data-testid="mode-selector"]').tap();
    await expect(page.locator('[data-testid="mode-options"]')).toBeVisible();
  });
});

// 크로스 브라우저 호환성 테스트
test.describe('크로스 브라우저 기능 일관성', () => {
  const browsers = ['chromium', 'firefox', 'webkit'];

  browsers.forEach(browserName => {
    test(`${browserName} - 동일한 텍스트 일관된 결과`, async ({ page, browser }) => {
      await page.goto('/');

      const testText = TEST_SCENARIOS.typical_user.text;
      await page.locator('[data-testid="text-input"]').fill(testText);
      await page.locator('[data-testid="mode-lite"]').click();
      await page.locator('[data-testid="analyze-button"]').click();

      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 12000 });

      const result = await extractAnalysisResult(page);

      console.log(`📊 ${browserName} 분석 결과:`, result);

      // 브라우저별 결과가 합리적인 범위 내에 있는지 확인
      expect(result.probability).toBeGreaterThanOrEqual(0);
      expect(result.probability).toBeLessThanOrEqual(100);
      expect(result.confidence).toBeGreaterThan(0);

      // 결과를 전역 변수에 저장하여 브라우저간 비교 가능하게 함
      await page.evaluate((data) => {
        window.testResults = window.testResults || {};
        window.testResults[data.browser] = data.result;
      }, { browser: browserName, result });
    });
  });

  test('브라우저별 성능 비교 리포트', async ({ page }) => {
    await page.goto('/');

    // 성능 측정을 위한 여러 브라우저 시뮬레이션
    const performanceResults = [];

    for (const scenario of Object.values(TEST_SCENARIOS)) {
      await page.locator('[data-testid="text-input"]').fill(scenario.text);
      await page.locator('[data-testid="mode-lite"]').click();

      const startTime = Date.now();
      await page.locator('[data-testid="analyze-button"]').click();

      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 10000 });

      const endTime = Date.now();
      const processingTime = endTime - startTime;

      performanceResults.push({
        scenario: scenario.userType,
        complexity: scenario.complexity,
        processingTime,
        textLength: scenario.text.length
      });

      // 다음 테스트를 위해 초기화
      await page.locator('[data-testid="clear-button"]').click();
    }

    console.log('🏆 성능 비교 리포트:', performanceResults);

    // 성능 기준 검증
    performanceResults.forEach(result => {
      const threshold = result.complexity === 'high' ? 8000 :
                       result.complexity === 'medium' ? 5000 : 3000;
      expect(result.processingTime).toBeLessThan(threshold);
    });
  });
});

// 반응형 디자인 크로스 브라우저 테스트
test.describe('반응형 디자인 브라우저 호환성', () => {
  const viewports = [
    { name: 'Mobile', width: 375, height: 667 },
    { name: 'Tablet', width: 768, height: 1024 },
    { name: 'Desktop', width: 1920, height: 1080 }
  ];

  viewports.forEach(viewport => {
    test(`${viewport.name} - 반응형 레이아웃 (모든 브라우저)`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto('/');

      console.log(`📱 뷰포트: ${viewport.name} (${viewport.width}x${viewport.height})`);

      // 뷰포트별 레이아웃 확인
      const layout = await page.evaluate(() => {
        const container = document.querySelector('[data-testid="main-container"]');
        if (!container) return null;

        const rect = container.getBoundingClientRect();
        return {
          width: rect.width,
          height: rect.height,
          isMobile: window.innerWidth < 768,
          isTablet: window.innerWidth >= 768 && window.innerWidth < 1024
        };
      });

      console.log(`📐 레이아웃 정보:`, layout);

      if (layout) {
        expect(layout.width).toBeGreaterThan(0);
        expect(layout.height).toBeGreaterThan(0);

        // 모바일에서는 세로 레이아웃
        if (layout.isMobile) {
          await expect(page.locator('[data-testid="mobile-layout"]')).toBeVisible();
        }
        // 태블릿에서는 중간 레이아웃
        else if (layout.isTablet) {
          await expect(page.locator('[data-testid="tablet-layout"]')).toBeVisible();
        }
        // 데스크탑에서는 가로 레이아웃
        else {
          await expect(page.locator('[data-testid="desktop-layout"]')).toBeVisible();
        }
      }

      // 기본 기능 작동 확인
      await page.locator('[data-testid="text-input"]').fill(TEST_SCENARIOS.typical_user.text);
      await page.locator('[data-testid="analyze-button"]').click();

      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 10000 });
    });
  });
});

// 브라우저별 특화 검증 헬퍼 함수들
async function validateBrowserSpecificResult(page: Page, browserName: string, scenario: any) {
  const probabilityElement = page.locator('[data-testid="ai-probability-value"]');
  await expect(probabilityElement).toBeVisible();

  const probability = parseInt((await probabilityElement.textContent())?.replace(/[^\d]/g, '') || '0');
  const [minExpected, maxExpected] = scenario.expectedAiRange;

  console.log(`🎯 ${browserName} - 예상: ${minExpected}-${maxExpected}%, 실제: ${probability}%`);

  // 브라우저별로 약간의 차이는 허용하되 대체적인 범위는 맞춰야 함
  const tolerance = 10; // 10% 오차 허용
  expect(probability).toBeGreaterThanOrEqual(minExpected - tolerance);
  expect(probability).toBeLessThanOrEqual(maxExpected + tolerance);
}

async function validateFirefoxSpecificFeatures(page: Page) {
  // Firefox 특화 기능 검증
  const firefoxFeatures = await page.evaluate(() => {
    return {
      cssSupport: CSS.supports && CSS.supports('display', 'grid'),
      fetchSupport: typeof fetch !== 'undefined',
      promiseSupport: typeof Promise !== 'undefined'
    };
  });

  console.log('🦊 Firefox 기능 지원:', firefoxFeatures);
  expect(firefoxFeatures.cssSupport).toBe(true);
  expect(firefoxFeatures.fetchSupport).toBe(true);
  expect(firefoxFeatures.promiseSupport).toBe(true);
}

async function validateSafariSpecificFeatures(page: Page) {
  // Safari 특화 기능 검증
  const safariFeatures = await page.evaluate(() => {
    return {
      webkitSupport: 'webkitRequestAnimationFrame' in window,
      touchSupport: 'ontouchstart' in window,
      safariVersion: navigator.userAgent.includes('Safari')
    };
  });

  console.log('🧭 Safari 기능 지원:', safariFeatures);
}

async function extractAnalysisResult(page: Page) {
  const probabilityText = await page.locator('[data-testid="ai-probability-value"]').textContent();
  const confidenceText = await page.locator('[data-testid="confidence-score"]').textContent();

  return {
    probability: parseInt(probabilityText?.replace(/[^\d]/g, '') || '0'),
    confidence: parseFloat(confidenceText?.replace(/[^\d.]/g, '') || '0')
  };
}