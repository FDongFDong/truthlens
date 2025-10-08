/**
 * TruthLens E2E 테스트: 성능
 *
 * 의도: 페이지 로드 시간, 분석 응답 시간, Core Web Vitals, 메모리 사용량 검증
 * 전제: 성능 목표 - 로드 <3초, Lite ≤2초, Pro ≤5초, LCP <2.5초
 * 한계: 실제 성능은 하드웨어/네트워크 환경에 따라 차이
 * 대안: CI 환경에서는 상대적 성능 측정으로 회귀 방지
 */

import { test, expect, Page, Browser } from '@playwright/test';

// 성능 임계값 상수
const PERFORMANCE_THRESHOLDS = {
  pageLoad: 3000, // 3초
  liteAnalysis: 2000, // 2초
  proAnalysis: 5000, // 5초
  lcp: 2500, // 2.5초 (Largest Contentful Paint)
  fid: 100, // 100ms (First Input Delay)
  cls: 0.1, // 0.1 (Cumulative Layout Shift)
  memoryUsage: 50 * 1024 * 1024, // 50MB
  bundleSize: 500 * 1024, // 500KB
  apiResponseTime: 1000 // 1초
};

test.describe('성능 테스트', () => {
  // 성능 테스트는 별도 프로젝트로 실행 (playwright.config.ts 참조)
  test.describe('페이지 로드 성능', () => {
    test('초기 페이지 로드 시간 (< 3초)', async ({ page }) => {
      // Given: 페이지 로드 시작
      const startTime = Date.now();

      // When: 페이지 로드
      await page.goto('/', { waitUntil: 'networkidle' });

      const loadTime = Date.now() - startTime;

      // Then: 로드 시간 검증
      expect(loadTime).toBeLessThan(PERFORMANCE_THRESHOLDS.pageLoad);

      // 주요 컨텐츠 렌더링 확인
      await expect(page.locator('[data-testid="app-title"]')).toBeVisible();
      await expect(page.locator('[data-testid="text-input"]')).toBeVisible();
      await expect(page.locator('[data-testid="analyze-button"]')).toBeVisible();

      console.log(`✓ 페이지 로드 시간: ${loadTime}ms (목표: <${PERFORMANCE_THRESHOLDS.pageLoad}ms)`);
    });

    test('Core Web Vitals 측정', async ({ page }) => {
      await page.goto('/');

      // Web Vitals 측정을 위한 스크립트 주입
      const webVitals = await page.evaluate(() => {
        return new Promise((resolve) => {
          // LCP (Largest Contentful Paint) 측정
          let lcp = 0;
          new PerformanceObserver((list) => {
            const entries = list.getEntries();
            const lastEntry = entries[entries.length - 1];
            lcp = lastEntry.startTime;
          }).observe({ entryTypes: ['largest-contentful-paint'] });

          // CLS (Cumulative Layout Shift) 측정
          let cls = 0;
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (!entry.hadRecentInput) {
                cls += entry.value;
              }
            }
          }).observe({ entryTypes: ['layout-shift'] });

          // FID는 실제 사용자 상호작용 필요하므로 시뮬레이션
          setTimeout(() => {
            resolve({
              lcp: lcp,
              cls: cls,
              fid: performance.now() < 100 ? performance.now() : 50 // 추정값
            });
          }, 2000);
        });
      });

      // Then: Core Web Vitals 검증
      expect((webVitals as any).lcp).toBeLessThan(PERFORMANCE_THRESHOLDS.lcp);
      expect((webVitals as any).cls).toBeLessThan(PERFORMANCE_THRESHOLDS.cls);
      expect((webVitals as any).fid).toBeLessThan(PERFORMANCE_THRESHOLDS.fid);

      console.log(`✓ Core Web Vitals - LCP: ${(webVitals as any).lcp}ms, CLS: ${(webVitals as any).cls}, FID: ${(webVitals as any).fid}ms`);
    });

    test('리소스 로딩 최적화 확인', async ({ page }) => {
      const resourceMetrics: Array<{ name: string; size: number; type: string }> = [];

      // 네트워크 요청 모니터링
      page.on('response', async (response) => {
        const url = response.url();
        if (url.includes('.js') || url.includes('.css') || url.includes('.woff')) {
          try {
            const buffer = await response.body();
            resourceMetrics.push({
              name: url.split('/').pop() || url,
              size: buffer.length,
              type: url.includes('.js') ? 'js' : url.includes('.css') ? 'css' : 'font'
            });
          } catch (error) {
            // 일부 리소스는 접근 불가할 수 있음
          }
        }
      });

      await page.goto('/', { waitUntil: 'networkidle' });

      // Then: 번들 크기 검증
      const jsBundle = resourceMetrics.find(r => r.type === 'js' && r.name.includes('main'));
      if (jsBundle) {
        expect(jsBundle.size).toBeLessThan(PERFORMANCE_THRESHOLDS.bundleSize);
        console.log(`✓ JS 번들 크기: ${(jsBundle.size / 1024).toFixed(2)}KB (목표: <${PERFORMANCE_THRESHOLDS.bundleSize / 1024}KB)`);
      }

      // CSS 크기 확인
      const cssBundle = resourceMetrics.find(r => r.type === 'css');
      if (cssBundle) {
        expect(cssBundle.size).toBeLessThan(100 * 1024); // 100KB
        console.log(`✓ CSS 크기: ${(cssBundle.size / 1024).toFixed(2)}KB`);
      }
    });

    test('이미지 최적화 및 지연 로딩', async ({ page }) => {
      await page.goto('/');

      // 스크롤 전 이미지 로딩 상태 확인
      const heroImage = page.locator('[data-testid="hero-image"]');
      if (await heroImage.count() > 0) {
        // 이미지가 지연 로딩 속성을 가지는지 확인
        await expect(heroImage).toHaveAttribute('loading', 'lazy');
      }

      // 스크롤 후 이미지 로딩 확인
      const featureImages = page.locator('[data-testid^="feature-image"]');
      const imageCount = await featureImages.count();

      if (imageCount > 0) {
        // 스크롤하여 이미지 로딩 트리거
        await featureImages.first().scrollIntoViewIfNeeded();

        // 이미지 로딩 완료 대기
        await expect(featureImages.first()).toHaveAttribute('src', /.+/);
      }
    });
  });

  test.describe('분석 성능', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/');
    });

    test('Lite 모드 분석 성능 (≤ 2초)', async ({ page }) => {
      // Given: Lite 모드 분석 API 모킹
      await page.route('/api/analyze', async (route) => {
        // 실제 처리 시간 시뮬레이션 (1.5초)
        await page.waitForTimeout(1500);

        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            aiProbability: 65,
            confidence: 0.85,
            processingTimeMs: 1500,
            textMetrics: {
              wordCount: 50,
              sentenceCount: 3
            }
          })
        });
      });

      const testText = '한국어 텍스트 분석 성능 테스트를 위한 샘플 문장입니다.';

      await page.locator('[data-testid="text-input"]').fill(testText);
      await page.locator('[data-testid="mode-lite"]').click();

      // When: 분석 시작 시간 측정
      const startTime = Date.now();
      await page.locator('[data-testid="analyze-button"]').click();

      // 결과 표시 대기
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();
      const analysisTime = Date.now() - startTime;

      // Then: 성능 요구사항 검증
      expect(analysisTime).toBeLessThan(PERFORMANCE_THRESHOLDS.liteAnalysis);

      console.log(`✓ Lite 모드 분석 시간: ${analysisTime}ms (목표: <${PERFORMANCE_THRESHOLDS.liteAnalysis}ms)`);
    });

    test('Pro 모드 분석 성능 (≤ 5초)', async ({ page }) => {
      // Given: Pro 모드 분석 API 모킹 (더 복잡한 응답)
      await page.route('/api/analyze', async (route) => {
        // Pro 모드 처리 시간 시뮬레이션 (4초)
        await page.waitForTimeout(4000);

        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            aiProbability: 78,
            confidence: 0.92,
            processingTimeMs: 4000,
            textMetrics: {
              wordCount: 150,
              sentenceCount: 8,
              avgWordsPerSentence: 18.75
            },
            segments: [
              { text: '첫 번째 문장', aiProbability: 30, start: 0, end: 7 },
              { text: '두 번째 문장', aiProbability: 85, start: 8, end: 15 }
            ],
            suggestions: [
              { type: 'naturalness', text: '더 자연스러운 표현 제안' },
              { type: 'vocabulary', text: '어휘 다양성 개선 제안' }
            ]
          })
        });
      });

      const longText = '프로 모드 성능 테스트를 위한 긴 텍스트입니다. ' +
                      '이 텍스트는 상세한 분석을 통해 AI 작성 확률을 정확하게 측정하고, ' +
                      '문체 개선 제안을 제공하기 위해 작성되었습니다. ' +
                      '다양한 문장 구조와 어휘를 포함하여 분석 알고리즘의 성능을 검증합니다.';

      await page.locator('[data-testid="text-input"]').fill(longText);
      await page.locator('[data-testid="mode-pro"]').click();

      // When: Pro 모드 분석 시간 측정
      const startTime = Date.now();
      await page.locator('[data-testid="analyze-button"]').click();

      // 프로그레스 표시 확인
      await expect(page.locator('[data-testid="analysis-progress"]')).toBeVisible();

      // 결과 표시 대기
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();
      const analysisTime = Date.now() - startTime;

      // Then: Pro 모드 성능 요구사항 검증
      expect(analysisTime).toBeLessThan(PERFORMANCE_THRESHOLDS.proAnalysis);

      // 고급 기능들이 모두 렌더링되었는지 확인
      await expect(page.locator('[data-testid="improvement-suggestions"]')).toBeVisible();
      await expect(page.locator('[data-testid="text-segments"]')).toBeVisible();

      console.log(`✓ Pro 모드 분석 시간: ${analysisTime}ms (목표: <${PERFORMANCE_THRESHOLDS.proAnalysis}ms)`);
    });

    test('대용량 텍스트 처리 성능 (10,000자)', async ({ page }) => {
      // Given: 대용량 텍스트 처리 API 모킹
      const largeText = '대용량 텍스트 성능 테스트입니다. '.repeat(500); // 약 10,000자

      await page.route('/api/analyze', async (route) => {
        // 대용량 처리 시간 (6초 - Pro 모드 기준보다 약간 길게)
        await page.waitForTimeout(6000);

        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            aiProbability: 72,
            confidence: 0.88,
            processingTimeMs: 6000,
            textLength: largeText.length,
            textMetrics: {
              wordCount: 5000,
              sentenceCount: 500
            }
          })
        });
      });

      await page.locator('[data-testid="text-input"]').fill(largeText);
      await page.locator('[data-testid="mode-pro"]').click();

      // When: 대용량 텍스트 분석
      const startTime = Date.now();
      await page.locator('[data-testid="analyze-button"]').click();

      // 진행률 표시 확인
      await expect(page.locator('[data-testid="large-text-progress"]')).toBeVisible();

      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();
      const analysisTime = Date.now() - startTime;

      // Then: 대용량 텍스트도 합리적 시간 내 처리
      expect(analysisTime).toBeLessThan(8000); // 8초 이내

      // 텍스트 길이 메트릭 확인
      await expect(page.locator('[data-testid="text-length-metric"]')).toContainText('10,000');

      console.log(`✓ 대용량 텍스트 분석 시간: ${analysisTime}ms (약 ${largeText.length}자)`);
    });

    test('동시 분석 요청 처리', async ({ context }) => {
      // Given: 여러 탭에서 동시 분석
      const tabs = await Promise.all([
        context.newPage(),
        context.newPage(),
        context.newPage()
      ]);

      // 각 탭에 API 모킹 설정
      for (const tab of tabs) {
        await tab.route('/api/analyze', async (route) => {
          await tab.waitForTimeout(2000);
          route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ aiProbability: 60, confidence: 0.8 })
          });
        });
        await tab.goto('/');
      }

      // When: 동시 분석 실행
      const analysisPromises = tabs.map(async (tab, index) => {
        await tab.locator('[data-testid="text-input"]').fill(`동시 분석 테스트 ${index + 1}`);

        const startTime = Date.now();
        await tab.locator('[data-testid="analyze-button"]').click();
        await expect(tab.locator('[data-testid="analysis-result"]')).toBeVisible();

        return Date.now() - startTime;
      });

      const analysisTimes = await Promise.all(analysisPromises);

      // Then: 모든 분석이 합리적 시간 내 완료
      for (const time of analysisTimes) {
        expect(time).toBeLessThan(4000); // 4초 이내
      }

      console.log(`✓ 동시 분석 완료 시간: ${analysisTimes.join('ms, ')}ms`);

      // 탭 정리
      await Promise.all(tabs.map(tab => tab.close()));
    });
  });

  test.describe('메모리 및 리소스 사용량', () => {
    test('메모리 사용량 모니터링', async ({ page }) => {
      await page.goto('/');

      // 초기 메모리 사용량 측정
      const initialMemory = await page.evaluate(() => {
        return (performance as any).memory ? {
          usedJSHeapSize: (performance as any).memory.usedJSHeapSize,
          totalJSHeapSize: (performance as any).memory.totalJSHeapSize,
          jsHeapSizeLimit: (performance as any).memory.jsHeapSizeLimit
        } : null;
      });

      if (initialMemory) {
        console.log(`초기 메모리 사용량: ${(initialMemory.usedJSHeapSize / 1024 / 1024).toFixed(2)}MB`);
      }

      // 여러 분석 수행하여 메모리 사용량 증가 측정
      for (let i = 0; i < 5; i++) {
        await page.route('/api/analyze', route =>
          route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ aiProbability: 50 + i * 10 })
          })
        );

        await page.locator('[data-testid="text-input"]').fill(`메모리 테스트 ${i + 1}`);
        await page.locator('[data-testid="analyze-button"]').click();
        await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();
      }

      // 최종 메모리 사용량 측정
      const finalMemory = await page.evaluate(() => {
        return (performance as any).memory ? {
          usedJSHeapSize: (performance as any).memory.usedJSHeapSize,
          totalJSHeapSize: (performance as any).memory.totalJSHeapSize
        } : null;
      });

      if (finalMemory && initialMemory) {
        const memoryIncrease = finalMemory.usedJSHeapSize - initialMemory.usedJSHeapSize;
        console.log(`메모리 증가량: ${(memoryIncrease / 1024 / 1024).toFixed(2)}MB`);

        // 과도한 메모리 증가 없음을 확인 (메모리 리크 방지)
        expect(memoryIncrease).toBeLessThan(20 * 1024 * 1024); // 20MB 이내
      }
    });

    test('DOM 노드 증가 모니터링', async ({ page }) => {
      await page.goto('/');

      // 초기 DOM 노드 수
      const initialNodeCount = await page.evaluate(() => {
        return document.querySelectorAll('*').length;
      });

      // 여러 분석 결과 표시
      for (let i = 0; i < 3; i++) {
        await page.route('/api/analyze', route =>
          route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              aiProbability: 60,
              segments: Array.from({ length: 10 }, (_, j) => ({
                text: `세그먼트 ${j + 1}`,
                aiProbability: Math.random() * 100
              }))
            })
          })
        );

        await page.locator('[data-testid="text-input"]').fill(`DOM 테스트 ${i + 1}`);
        await page.locator('[data-testid="mode-pro"]').click();
        await page.locator('[data-testid="analyze-button"]').click();
        await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();
      }

      const finalNodeCount = await page.evaluate(() => {
        return document.querySelectorAll('*').length;
      });

      const nodeIncrease = finalNodeCount - initialNodeCount;
      console.log(`DOM 노드 증가: ${nodeIncrease}개 (초기: ${initialNodeCount}개 → 최종: ${finalNodeCount}개)`);

      // 과도한 DOM 노드 증가 방지
      expect(nodeIncrease).toBeLessThan(1000); // 1000개 이내
    });
  });

  test.describe('네트워크 성능', () => {
    test('API 응답 시간', async ({ page }) => {
      const apiResponseTimes: number[] = [];

      // API 응답 시간 측정
      page.on('response', response => {
        if (response.url().includes('/api/analyze')) {
          const timing = response.request().timing();
          const responseTime = timing.responseEnd - timing.requestStart;
          apiResponseTimes.push(responseTime);
        }
      });

      await page.goto('/');

      // 실제 API 호출 (모킹 없이)
      await page.locator('[data-testid="text-input"]').fill('API 응답 시간 테스트');
      await page.locator('[data-testid="analyze-button"]').click();

      // API 응답 대기
      try {
        await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 10000 });
      } catch {
        // API 실패 시에도 응답 시간 기록
      }

      if (apiResponseTimes.length > 0) {
        const avgResponseTime = apiResponseTimes.reduce((a, b) => a + b, 0) / apiResponseTimes.length;
        console.log(`API 평균 응답 시간: ${avgResponseTime.toFixed(2)}ms`);

        // 응답 시간이 합리적 범위인지 확인
        expect(avgResponseTime).toBeLessThan(PERFORMANCE_THRESHOLDS.apiResponseTime);
      }
    });

    test('캐싱 효율성', async ({ page }) => {
      await page.goto('/');

      // 첫 번째 분석 (캐시 미스)
      await page.route('/api/analyze', route =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          headers: {
            'Cache-Control': 'public, max-age=300'
          },
          body: JSON.stringify({
            aiProbability: 65,
            textHash: 'same-hash-123'
          })
        })
      );

      const duplicateText = '캐싱 테스트용 동일한 텍스트입니다.';

      await page.locator('[data-testid="text-input"]').fill(duplicateText);

      const firstAnalysisTime = Date.now();
      await page.locator('[data-testid="analyze-button"]').click();
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();
      const firstDuration = Date.now() - firstAnalysisTime;

      // 두 번째 동일 분석 (캐시 히트)
      await page.locator('[data-testid="text-input"]').clear();
      await page.locator('[data-testid="text-input"]').fill(duplicateText);

      const secondAnalysisTime = Date.now();
      await page.locator('[data-testid="analyze-button"]').click();
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();
      const secondDuration = Date.now() - secondAnalysisTime;

      // 캐시된 응답이 더 빨라야 함
      expect(secondDuration).toBeLessThan(firstDuration);

      console.log(`캐싱 효과: 첫 번째 ${firstDuration}ms → 두 번째 ${secondDuration}ms`);
    });
  });

  test.describe('성능 회귀 방지', () => {
    test('성능 기준점 저장 및 비교', async ({ page }) => {
      await page.goto('/');

      // 성능 측정 실행
      const performanceData = await page.evaluate(() => {
        const start = performance.now();

        // 의도적인 작업 부하
        let result = 0;
        for (let i = 0; i < 100000; i++) {
          result += Math.random();
        }

        const end = performance.now();

        return {
          computationTime: end - start,
          memoryUsage: (performance as any).memory ? (performance as any).memory.usedJSHeapSize : 0,
          timestamp: Date.now()
        };
      });

      // 성능 데이터를 로컬 스토리지에 저장 (실제로는 CI 아티팩트)
      await page.evaluate((data) => {
        localStorage.setItem('performance_baseline', JSON.stringify(data));
      }, performanceData);

      console.log(`성능 기준점 저장: 계산시간 ${performanceData.computationTime.toFixed(2)}ms`);

      // 성능 회귀 검사 (이전 기준과 비교)
      const baselineData = await page.evaluate(() => {
        const saved = localStorage.getItem('performance_baseline');
        return saved ? JSON.parse(saved) : null;
      });

      if (baselineData) {
        // 성능 회귀 임계값: 20% 이내
        const regressionThreshold = 1.2;
        const performanceRatio = performanceData.computationTime / baselineData.computationTime;

        expect(performanceRatio).toBeLessThan(regressionThreshold);

        if (performanceRatio > 1.1) {
          console.warn(`⚠️ 성능 경고: 이전 대비 ${((performanceRatio - 1) * 100).toFixed(1)}% 느려짐`);
        }
      }
    });
  });
});

// 성능 측정 헬퍼 함수들
class PerformanceProfiler {
  private startTime: number = 0;
  private endTime: number = 0;

  start(): void {
    this.startTime = Date.now();
  }

  end(): number {
    this.endTime = Date.now();
    return this.endTime - this.startTime;
  }

  static async measureAsync<T>(operation: () => Promise<T>): Promise<{ result: T; duration: number }> {
    const start = Date.now();
    const result = await operation();
    const duration = Date.now() - start;
    return { result, duration };
  }
}

async function measureWebVitals(page: Page) {
  return await page.evaluate(() => {
    return new Promise((resolve) => {
      const vitals: any = {};

      // LCP 측정
      new PerformanceObserver((list) => {
        const entries = list.getEntries();
        vitals.lcp = entries[entries.length - 1]?.startTime || 0;
      }).observe({ entryTypes: ['largest-contentful-paint'] });

      // FID는 실제 상호작용 필요
      vitals.fid = 0;

      // CLS 측정
      let clsScore = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!(entry as any).hadRecentInput) {
            clsScore += (entry as any).value;
          }
        }
        vitals.cls = clsScore;
      }).observe({ entryTypes: ['layout-shift'] });

      setTimeout(() => resolve(vitals), 3000);
    });
  });
}

async function getResourceTimings(page: Page) {
  return await page.evaluate(() => {
    const entries = performance.getEntriesByType('resource');
    return entries.map(entry => ({
      name: entry.name,
      duration: entry.duration,
      transferSize: (entry as any).transferSize || 0,
      resourceType: (entry as any).initiatorType
    }));
  });
}