/**
 * TruthLens 실제 성능 측정 E2E 테스트
 *
 * 목적: 실제 사용자 환경에서의 성능 측정 및 Core Web Vitals 준수 검증
 * 특징: LCP, FID, CLS, TTI, FCP 등 실제 성능 메트릭 측정
 * 도구: Lighthouse, Performance Observer API, 실제 네트워크 조건
 */

import { test, expect, Page } from '@playwright/test';

// 성능 임계값 설정 (ms 단위)
const PERFORMANCE_THRESHOLDS = {
  // Core Web Vitals
  LCP: 2500,     // Largest Contentful Paint
  FID: 100,      // First Input Delay
  CLS: 0.1,      // Cumulative Layout Shift

  // 추가 메트릭
  FCP: 1800,     // First Contentful Paint
  TTI: 3800,     // Time to Interactive
  TBT: 300,      // Total Blocking Time

  // 앱 특화 메트릭
  analysisTime: {
    lite: 3000,    // Lite 모드 분석 시간
    pro: 8000      // Pro 모드 분석 시간
  },
  pageLoad: 2000,  // 페이지 로드 시간
  apiResponse: 5000 // API 응답 시간
};

const PERFORMANCE_TEST_DATA = {
  small: {
    text: '성능 테스트용 짧은 텍스트입니다.',
    expectedTime: 1000
  },
  medium: {
    text: '성능 테스트를 위한 중간 길이의 텍스트입니다. '.repeat(20),
    expectedTime: 3000
  },
  large: {
    text: '성능 테스트를 위한 긴 텍스트입니다. '.repeat(100),
    expectedTime: 8000
  },
  xl: {
    text: '매우 큰 텍스트로 성능 한계를 테스트합니다. '.repeat(200),
    expectedTime: 15000
  }
};

test.describe('Core Web Vitals 측정', () => {
  test('LCP (Largest Contentful Paint) 측정', async ({ page }) => {
    await page.goto('/');

    // LCP 측정을 위한 Performance Observer 설정
    const lcpValue = await page.evaluate(() => {
      return new Promise<number>((resolve) => {
        const observer = new PerformanceObserver((entryList) => {
          const entries = entryList.getEntries();
          const lastEntry = entries[entries.length - 1];

          if (lastEntry) {
            observer.disconnect();
            resolve(lastEntry.startTime);
          }
        });

        observer.observe({ type: 'largest-contentful-paint', buffered: true });

        // 5초 후 타임아웃
        setTimeout(() => {
          observer.disconnect();
          resolve(-1);
        }, 5000);
      });
    });

    console.log(`🎯 LCP: ${lcpValue}ms`);

    if (lcpValue > 0) {
      expect(lcpValue).toBeLessThan(PERFORMANCE_THRESHOLDS.LCP);
    }

    // 가장 큰 콘텐츠 요소가 무엇인지 확인
    const lcpElement = await page.evaluate(() => {
      const entries = performance.getEntriesByType('largest-contentful-paint');
      const lastEntry = entries[entries.length - 1] as any;

      return lastEntry ? {
        element: lastEntry.element?.tagName,
        size: lastEntry.size,
        url: lastEntry.url
      } : null;
    });

    console.log('📊 LCP 요소:', lcpElement);
  });

  test('FID (First Input Delay) 측정', async ({ page }) => {
    await page.goto('/');

    // 페이지 로드 완료 대기
    await expect(page.locator('[data-testid="app-title"]')).toBeVisible();

    // FID 측정을 위한 실제 사용자 상호작용 시뮬레이션
    const fidValue = await page.evaluate(() => {
      return new Promise<number>((resolve) => {
        const observer = new PerformanceObserver((entryList) => {
          const entries = entryList.getEntries();

          entries.forEach(entry => {
            console.log('FID 측정:', entry);
            observer.disconnect();
            resolve((entry as any).processingStart - entry.startTime);
          });
        });

        observer.observe({ type: 'first-input', buffered: true });

        // 첫 번째 입력 이벤트 시뮬레이션
        setTimeout(() => {
          const textInput = document.querySelector('[data-testid="text-input"]') as HTMLElement;
          if (textInput) {
            textInput.click();
          }
        }, 100);

        // 3초 후 타임아웃
        setTimeout(() => {
          observer.disconnect();
          resolve(-1);
        }, 3000);
      });
    });

    console.log(`⚡ FID: ${fidValue}ms`);

    if (fidValue > 0) {
      expect(fidValue).toBeLessThan(PERFORMANCE_THRESHOLDS.FID);
    }

    // 실제 클릭 반응성 테스트
    const clickStart = Date.now();
    await page.locator('[data-testid="text-input"]').click();

    // 포커스까지의 시간 측정
    await expect(page.locator('[data-testid="text-input"]')).toBeFocused();
    const clickResponse = Date.now() - clickStart;

    console.log(`🖱️ 클릭 응답 시간: ${clickResponse}ms`);
    expect(clickResponse).toBeLessThan(100); // 100ms 이내 반응
  });

  test('CLS (Cumulative Layout Shift) 측정', async ({ page }) => {
    await page.goto('/');

    // CLS 측정
    const clsValue = await page.evaluate(() => {
      return new Promise<number>((resolve) => {
        let clsValue = 0;

        const observer = new PerformanceObserver((entryList) => {
          const entries = entryList.getEntries();

          entries.forEach(entry => {
            if (!(entry as any).hadRecentInput) {
              clsValue += (entry as any).value;
            }
          });
        });

        observer.observe({ type: 'layout-shift', buffered: true });

        // 페이지 상호작용 시뮬레이션
        setTimeout(() => {
          const textInput = document.querySelector('[data-testid="text-input"]') as HTMLInputElement;
          if (textInput) {
            textInput.value = '레이아웃 시프트 테스트 텍스트입니다.';
            textInput.dispatchEvent(new Event('input', { bubbles: true }));
          }
        }, 500);

        // 3초 후 측정 완료
        setTimeout(() => {
          observer.disconnect();
          resolve(clsValue);
        }, 3000);
      });
    });

    console.log(`📐 CLS: ${clsValue}`);
    expect(clsValue).toBeLessThan(PERFORMANCE_THRESHOLDS.CLS);

    // 동적 콘텐츠 로딩으로 인한 레이아웃 시프트 테스트
    await page.locator('[data-testid="text-input"]').fill(PERFORMANCE_TEST_DATA.medium.text);
    await page.locator('[data-testid="analyze-button"]').click();

    // 결과 로딩 중 레이아웃 시프트 측정
    const loadingClsValue = await page.evaluate(() => {
      return new Promise<number>((resolve) => {
        let clsValue = 0;

        const observer = new PerformanceObserver((entryList) => {
          const entries = entryList.getEntries();

          entries.forEach(entry => {
            if (!(entry as any).hadRecentInput) {
              clsValue += (entry as any).value;
            }
          });
        });

        observer.observe({ type: 'layout-shift', buffered: false });

        setTimeout(() => {
          observer.disconnect();
          resolve(clsValue);
        }, 5000);
      });
    });

    await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 10000 });

    console.log(`📊 분석 중 CLS: ${loadingClsValue}`);
    expect(loadingClsValue).toBeLessThan(PERFORMANCE_THRESHOLDS.CLS);
  });

  test('TTI (Time to Interactive) 측정', async ({ page }) => {
    const navigationStart = Date.now();
    await page.goto('/');

    // TTI 계산: 모든 중요한 리소스 로드 + 메인 스레드 안정화
    await expect(page.locator('[data-testid="app-title"]')).toBeVisible();
    await expect(page.locator('[data-testid="text-input"]')).toBeVisible();
    await expect(page.locator('[data-testid="analyze-button"]')).toBeVisible();

    // 상호작용 가능한 상태 확인
    const tti = Date.now() - navigationStart;

    console.log(`🎮 TTI: ${tti}ms`);
    expect(tti).toBeLessThan(PERFORMANCE_THRESHOLDS.TTI);

    // 실제 상호작용 테스트
    await page.locator('[data-testid="text-input"]').fill('TTI 테스트');
    await page.locator('[data-testid="mode-lite"]').click();

    // 상호작용이 즉시 반응하는지 확인
    const interactionStart = Date.now();
    await page.locator('[data-testid="analyze-button"]').click();

    await expect(page.locator('[data-testid="loading-spinner"]')).toBeVisible();
    const interactionResponse = Date.now() - interactionStart;

    console.log(`🖱️ 상호작용 응답: ${interactionResponse}ms`);
    expect(interactionResponse).toBeLessThan(100);
  });
});

test.describe('애플리케이션 특화 성능 테스트', () => {
  test('텍스트 크기별 분석 성능', async ({ page }) => {
    await page.goto('/');

    for (const [size, data] of Object.entries(PERFORMANCE_TEST_DATA)) {
      console.log(`📝 ${size} 텍스트 성능 테스트`);

      await page.locator('[data-testid="text-input"]').clear();
      await page.locator('[data-testid="text-input"]').fill(data.text);

      // Lite 모드 테스트
      await page.locator('[data-testid="mode-lite"]').click();

      const liteStart = Date.now();
      await page.locator('[data-testid="analyze-button"]').click();

      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 15000 });

      const liteTime = Date.now() - liteStart;
      console.log(`⚡ ${size} Lite 모드: ${liteTime}ms`);

      expect(liteTime).toBeLessThan(data.expectedTime);

      // 결과 초기화
      await page.locator('[data-testid="clear-result"]').click();

      // Pro 모드 테스트 (medium 이상에서만)
      if (size !== 'small') {
        await page.locator('[data-testid="mode-pro"]').click();

        const proStart = Date.now();
        await page.locator('[data-testid="analyze-button"]').click();

        await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 20000 });

        const proTime = Date.now() - proStart;
        console.log(`🔍 ${size} Pro 모드: ${proTime}ms`);

        expect(proTime).toBeLessThan(data.expectedTime * 2); // Pro 모드는 2배까지 허용

        await page.locator('[data-testid="clear-result"]').click();
      }
    }
  });

  test('메모리 사용량 모니터링', async ({ page }) => {
    await page.goto('/');

    // 초기 메모리 사용량 측정
    const initialMemory = await page.evaluate(() => {
      return (performance as any).memory ? {
        used: (performance as any).memory.usedJSHeapSize,
        total: (performance as any).memory.totalJSHeapSize,
        limit: (performance as any).memory.jsHeapSizeLimit
      } : null;
    });

    if (initialMemory) {
      console.log('🧠 초기 메모리:', initialMemory);
    }

    // 여러 번의 분석 수행으로 메모리 누수 테스트
    for (let i = 0; i < 5; i++) {
      await page.locator('[data-testid="text-input"]').fill(PERFORMANCE_TEST_DATA.large.text);
      await page.locator('[data-testid="mode-pro"]').click();
      await page.locator('[data-testid="analyze-button"]').click();

      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 15000 });

      const currentMemory = await page.evaluate(() => {
        return (performance as any).memory ? {
          used: (performance as any).memory.usedJSHeapSize,
          total: (performance as any).memory.totalJSHeapSize
        } : null;
      });

      if (currentMemory && initialMemory) {
        const memoryIncrease = currentMemory.used - initialMemory.used;
        console.log(`🧠 반복 ${i + 1} 메모리 증가: ${(memoryIncrease / 1024 / 1024).toFixed(2)}MB`);

        // 메모리 사용량이 지나치게 증가하지 않는지 확인
        expect(memoryIncrease).toBeLessThan(50 * 1024 * 1024); // 50MB 이내
      }

      await page.locator('[data-testid="clear-result"]').click();

      // 가비지 컬렉션 유도
      await page.evaluate(() => {
        if ((window as any).gc) {
          (window as any).gc();
        }
      });
    }
  });

  test('CPU 사용률 및 스레드 블로킹 측정', async ({ page }) => {
    await page.goto('/');

    // Long Task 측정
    const longTasksPromise = page.evaluate(() => {
      return new Promise<number[]>((resolve) => {
        const longTasks: number[] = [];

        const observer = new PerformanceObserver((entryList) => {
          const entries = entryList.getEntries();
          entries.forEach(entry => {
            longTasks.push(entry.duration);
          });
        });

        observer.observe({ type: 'longtask', buffered: true });

        setTimeout(() => {
          observer.disconnect();
          resolve(longTasks);
        }, 10000); // 10초 동안 측정
      });
    });

    // CPU 집약적인 작업 수행
    await page.locator('[data-testid="text-input"]').fill(PERFORMANCE_TEST_DATA.xl.text);
    await page.locator('[data-testid="mode-pro"]').click();
    await page.locator('[data-testid="analyze-button"]').click();

    // 분석 중 UI 반응성 테스트
    const uiResponsiveStart = Date.now();
    await page.locator('[data-testid="cancel-button"]').hover();
    const hoverResponse = Date.now() - uiResponsiveStart;

    console.log(`🖱️ UI 반응성 (분석 중): ${hoverResponse}ms`);
    expect(hoverResponse).toBeLessThan(16); // 60fps 기준

    await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 20000 });

    const longTasks = await longTasksPromise;
    console.log(`⏱️ Long Tasks: ${longTasks.length}개`);

    if (longTasks.length > 0) {
      const maxLongTask = Math.max(...longTasks);
      const totalBlockingTime = longTasks.reduce((sum, task) => sum + Math.max(0, task - 50), 0);

      console.log(`🚫 최대 Long Task: ${maxLongTask}ms`);
      console.log(`⏱️ Total Blocking Time: ${totalBlockingTime}ms`);

      expect(totalBlockingTime).toBeLessThan(PERFORMANCE_THRESHOLDS.TBT);
    }
  });

  test('네트워크 효율성 및 리소스 최적화', async ({ page }) => {
    // 네트워크 활동 모니터링
    const networkPromise = page.evaluate(() => {
      return new Promise<any[]>((resolve) => {
        const resources: any[] = [];

        const observer = new PerformanceObserver((entryList) => {
          const entries = entryList.getEntries();
          entries.forEach(entry => {
            resources.push({
              name: entry.name,
              type: (entry as any).initiatorType,
              size: (entry as any).transferSize,
              duration: entry.duration,
              startTime: entry.startTime
            });
          });
        });

        observer.observe({ type: 'resource', buffered: true });

        setTimeout(() => {
          observer.disconnect();
          resolve(resources);
        }, 5000);
      });
    });

    await page.goto('/');

    await page.locator('[data-testid="text-input"]').fill(PERFORMANCE_TEST_DATA.medium.text);
    await page.locator('[data-testid="analyze-button"]').click();

    await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 10000 });

    const networkResources = await networkPromise;

    // 리소스 타입별 분석
    const resourcesByType = networkResources.reduce((acc, resource) => {
      acc[resource.type] = acc[resource.type] || [];
      acc[resource.type].push(resource);
      return acc;
    }, {} as Record<string, any[]>);

    console.log('📊 네트워크 리소스 분석:');
    Object.entries(resourcesByType).forEach(([type, resources]) => {
      const totalSize = resources.reduce((sum, r) => sum + (r.size || 0), 0);
      const avgDuration = resources.reduce((sum, r) => sum + r.duration, 0) / resources.length;

      console.log(`  ${type}: ${resources.length}개, ${(totalSize / 1024).toFixed(1)}KB, 평균 ${avgDuration.toFixed(1)}ms`);
    });

    // API 호출 성능 확인
    const apiCalls = networkResources.filter(r => r.name.includes('/api/'));
    expect(apiCalls.length).toBeGreaterThan(0);

    apiCalls.forEach(call => {
      console.log(`🌐 API 호출: ${call.name} - ${call.duration.toFixed(1)}ms`);
      expect(call.duration).toBeLessThan(PERFORMANCE_THRESHOLDS.apiResponse);
    });
  });

  test('렌더링 성능 및 프레임 드롭', async ({ page }) => {
    await page.goto('/');

    // 렌더링 성능 측정
    const renderingMetrics = await page.evaluate(() => {
      return new Promise<any>((resolve) => {
        let frameCount = 0;
        let droppedFrames = 0;
        let lastFrameTime = performance.now();

        function countFrame() {
          const currentTime = performance.now();
          const frameDuration = currentTime - lastFrameTime;

          frameCount++;

          // 16.67ms (60fps) 기준으로 프레임 드롭 감지
          if (frameDuration > 16.67 * 1.5) {
            droppedFrames++;
          }

          lastFrameTime = currentTime;

          if (frameCount < 300) { // 5초간 측정
            requestAnimationFrame(countFrame);
          } else {
            resolve({
              totalFrames: frameCount,
              droppedFrames: droppedFrames,
              dropRate: (droppedFrames / frameCount) * 100
            });
          }
        }

        requestAnimationFrame(countFrame);
      });
    });

    // 애니메이션이 포함된 작업 수행
    await page.locator('[data-testid="text-input"]').fill(PERFORMANCE_TEST_DATA.large.text);
    await page.locator('[data-testid="mode-pro"]').click();
    await page.locator('[data-testid="analyze-button"]').click();

    // 로딩 애니메이션 중 프레임율 측정
    await expect(page.locator('[data-testid="loading-spinner"]')).toBeVisible();

    const loadingMetrics = await renderingMetrics;

    console.log('🎬 렌더링 성능:', loadingMetrics);
    expect(loadingMetrics.dropRate).toBeLessThan(5); // 5% 미만의 프레임 드롭

    await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 15000 });
  });
});

test.describe('성능 회귀 테스트', () => {
  test('기준 성능 대비 회귀 검사', async ({ page }) => {
    const performanceBaseline = {
      pageLoad: 1500,
      liteAnalysis: 2000,
      proAnalysis: 5000,
      memoryUsage: 30 * 1024 * 1024 // 30MB
    };

    // 페이지 로드 성능
    const pageLoadStart = Date.now();
    await page.goto('/');
    await expect(page.locator('[data-testid="app-title"]')).toBeVisible();
    const pageLoadTime = Date.now() - pageLoadStart;

    console.log(`📄 페이지 로드: ${pageLoadTime}ms (기준: ${performanceBaseline.pageLoad}ms)`);
    expect(pageLoadTime).toBeLessThan(performanceBaseline.pageLoad * 1.2); // 20% 여유

    // 분석 성능
    await page.locator('[data-testid="text-input"]').fill(PERFORMANCE_TEST_DATA.medium.text);

    const liteStart = Date.now();
    await page.locator('[data-testid="mode-lite"]').click();
    await page.locator('[data-testid="analyze-button"]').click();
    await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 10000 });
    const liteTime = Date.now() - liteStart;

    console.log(`⚡ Lite 분석: ${liteTime}ms (기준: ${performanceBaseline.liteAnalysis}ms)`);
    expect(liteTime).toBeLessThan(performanceBaseline.liteAnalysis * 1.2);

    // 메모리 사용량
    const memoryUsage = await page.evaluate(() => {
      return (performance as any).memory ? (performance as any).memory.usedJSHeapSize : 0;
    });

    if (memoryUsage > 0) {
      console.log(`🧠 메모리 사용: ${(memoryUsage / 1024 / 1024).toFixed(1)}MB (기준: ${performanceBaseline.memoryUsage / 1024 / 1024}MB)`);
      expect(memoryUsage).toBeLessThan(performanceBaseline.memoryUsage * 1.5); // 50% 여유
    }
  });

  test('성능 프로파일링 데이터 수집', async ({ page }) => {
    await page.goto('/');

    // Performance Timeline API를 사용한 상세 측정
    const performanceData = await page.evaluate(() => {
      const navigationTiming = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      const paintTiming = performance.getEntriesByType('paint');

      return {
        navigation: {
          domContentLoaded: navigationTiming.domContentLoadedEventEnd - navigationTiming.domContentLoadedEventStart,
          loadComplete: navigationTiming.loadEventEnd - navigationTiming.loadEventStart,
          dnsLookup: navigationTiming.domainLookupEnd - navigationTiming.domainLookupStart,
          tcpConnection: navigationTiming.connectEnd - navigationTiming.connectStart,
          serverResponse: navigationTiming.responseEnd - navigationTiming.responseStart
        },
        paint: paintTiming.reduce((acc, entry) => {
          acc[entry.name] = entry.startTime;
          return acc;
        }, {} as Record<string, number>)
      };
    });

    console.log('📊 상세 성능 데이터:', performanceData);

    // 각 단계별 성능 검증
    expect(performanceData.navigation.dnsLookup).toBeLessThan(100);
    expect(performanceData.navigation.tcpConnection).toBeLessThan(100);
    expect(performanceData.navigation.serverResponse).toBeLessThan(500);

    if (performanceData.paint['first-contentful-paint']) {
      expect(performanceData.paint['first-contentful-paint']).toBeLessThan(PERFORMANCE_THRESHOLDS.FCP);
    }
  });
});

// 성능 측정 유틸리티 함수
async function measurePerformanceMetrics(page: Page): Promise<any> {
  return await page.evaluate(() => {
    return {
      timing: performance.timing,
      navigation: performance.navigation,
      memory: (performance as any).memory,
      now: performance.now()
    };
  });
}

async function waitForStableMetrics(page: Page, timeoutMs: number = 5000): Promise<void> {
  const startTime = Date.now();

  while (Date.now() - startTime < timeoutMs) {
    const isStable = await page.evaluate(() => {
      // 네트워크 활동이 안정화되었는지 확인
      const resources = performance.getEntriesByType('resource');
      const recentResources = resources.filter(r =>
        performance.now() - r.startTime < 1000
      );

      return recentResources.length === 0;
    });

    if (isStable) {
      break;
    }

    await new Promise(resolve => setTimeout(resolve, 100));
  }
}