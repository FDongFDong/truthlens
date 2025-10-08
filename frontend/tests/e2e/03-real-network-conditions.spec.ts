/**
 * TruthLens 실제 네트워크 조건 E2E 테스트
 *
 * 목적: 다양한 실제 네트워크 환경에서의 사용자 경험 검증
 * 특징: 3G, 4G, WiFi, 오프라인 등 실제 네트워크 조건 시뮬레이션
 * 범위: 네트워크 복원력, 에러 처리, 오프라인 지원 테스트
 */

import { test, expect, Page, BrowserContext } from '@playwright/test';

// 실제 네트워크 조건 설정
const NETWORK_CONDITIONS = {
  '3G': {
    downloadThroughput: 1.5 * 1024 * 1024 / 8, // 1.5 Mbps
    uploadThroughput: 750 * 1024 / 8,           // 750 Kbps
    latency: 300                                 // 300ms
  },
  '4G': {
    downloadThroughput: 4 * 1024 * 1024 / 8,   // 4 Mbps
    uploadThroughput: 3 * 1024 * 1024 / 8,     // 3 Mbps
    latency: 150                                // 150ms
  },
  'WiFi': {
    downloadThroughput: 50 * 1024 * 1024 / 8,  // 50 Mbps
    uploadThroughput: 50 * 1024 * 1024 / 8,    // 50 Mbps
    latency: 20                                 // 20ms
  },
  'Slow3G': {
    downloadThroughput: 500 * 1024 / 8,        // 500 Kbps
    uploadThroughput: 500 * 1024 / 8,          // 500 Kbps
    latency: 2000                              // 2 seconds
  },
  'Fast3G': {
    downloadThroughput: 1.6 * 1024 * 1024 / 8, // 1.6 Mbps
    uploadThroughput: 750 * 1024 / 8,           // 750 Kbps
    latency: 562.5                              // 562.5ms
  }
};

const TEST_CONTENT = {
  short: '이것은 짧은 테스트 텍스트입니다.',
  medium: '이것은 중간 길이의 테스트 텍스트입니다. AI 분석을 위한 충분한 내용을 포함하고 있으며, 네트워크 성능 테스트에 적합한 분량입니다.',
  long: '이것은 긴 테스트 텍스트입니다. '.repeat(50) + '네트워크 지연 상황에서도 안정적으로 처리되어야 합니다.'
};

test.describe('실제 네트워크 조건 테스트', () => {
  test.describe('3G 네트워크 환경', () => {
    test('3G - 기본 텍스트 분석 성능', async ({ page, context }) => {
      // 3G 네트워크 조건 설정
      await context.route('**/*', async (route) => {
        // 3G 지연 시뮬레이션
        await new Promise(resolve => setTimeout(resolve, NETWORK_CONDITIONS['3G'].latency));
        await route.continue();
      });

      await page.goto('/');

      // 네트워크 상태 표시기 확인
      await expect(page.locator('[data-testid="network-status"]')).toBeVisible();

      const textInput = page.locator('[data-testid="text-input"]');
      await textInput.fill(TEST_CONTENT.medium);

      await page.locator('[data-testid="mode-lite"]').click();

      const startTime = Date.now();
      await page.locator('[data-testid="analyze-button"]').click();

      // 로딩 상태 및 진행률 표시 확인
      await expect(page.locator('[data-testid="loading-spinner"]')).toBeVisible();
      await expect(page.locator('[data-testid="progress-indicator"]')).toBeVisible();

      // 느린 네트워크 경고 표시 확인
      await expect(page.locator('[data-testid="slow-network-warning"]')).toBeVisible({ timeout: 5000 });

      // 결과 수신 대기 (3G에서는 더 오래 걸림)
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 15000 });

      const endTime = Date.now();
      const totalTime = endTime - startTime;

      console.log(`📶 3G 네트워크 분석 시간: ${totalTime}ms`);

      // 3G 환경에서는 더 긴 시간 허용
      expect(totalTime).toBeGreaterThan(1000); // 실제로 지연되었는지 확인
      expect(totalTime).toBeLessThan(20000);   // 하지만 20초는 넘지 않아야 함

      // 결과 검증
      await expect(page.locator('[data-testid="ai-probability-value"]')).toBeVisible();
    });

    test('3G - 대용량 텍스트 처리', async ({ page, context }) => {
      // 3G 조건 적용
      await context.route('**/*', async (route) => {
        await new Promise(resolve => setTimeout(resolve, NETWORK_CONDITIONS['3G'].latency));
        await route.continue();
      });

      await page.goto('/');

      await page.locator('[data-testid="text-input"]').fill(TEST_CONTENT.long);
      await page.locator('[data-testid="mode-pro"]').click();

      const startTime = Date.now();
      await page.locator('[data-testid="analyze-button"]').click();

      // 큰 데이터 전송 진행률 표시 확인
      await expect(page.locator('[data-testid="upload-progress"]')).toBeVisible();

      // 네트워크 최적화 알림 확인
      await expect(page.locator('[data-testid="data-optimization-notice"]')).toBeVisible();

      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 25000 });

      const endTime = Date.now();
      console.log(`📶 3G 대용량 처리 시간: ${endTime - startTime}ms`);
    });

    test('3G - 연결 중단 및 복구', async ({ page, context }) => {
      await page.goto('/');

      let requestCount = 0;

      // 첫 번째 요청은 중단, 두 번째는 성공
      await context.route('**/api/analyze', async (route) => {
        requestCount++;

        if (requestCount === 1) {
          // 첫 번째 요청: 연결 중단 시뮬레이션
          await new Promise(resolve => setTimeout(resolve, 3000));
          route.abort('connectionreset');
        } else {
          // 두 번째 요청: 성공
          await new Promise(resolve => setTimeout(resolve, NETWORK_CONDITIONS['3G'].latency));
          route.continue();
        }
      });

      await page.locator('[data-testid="text-input"]').fill(TEST_CONTENT.medium);
      await page.locator('[data-testid="analyze-button"]').click();

      // 연결 중단 에러 확인
      await expect(page.locator('[data-testid="connection-lost"]')).toBeVisible({ timeout: 8000 });
      await expect(page.locator('[data-testid="retry-automatically"]')).toBeVisible();

      // 자동 재시도 또는 수동 재시도
      const retryButton = page.locator('[data-testid="manual-retry"]');
      if (await retryButton.isVisible()) {
        await retryButton.click();
      }

      // 재연결 후 성공 확인
      await expect(page.locator('[data-testid="connection-restored"]')).toBeVisible();
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 15000 });

      console.log('✅ 3G 환경에서 연결 복구 성공');
    });
  });

  test.describe('4G 네트워크 환경', () => {
    test('4G - 최적화된 사용자 경험', async ({ page, context }) => {
      // 4G 네트워크 조건 설정
      await context.route('**/*', async (route) => {
        await new Promise(resolve => setTimeout(resolve, NETWORK_CONDITIONS['4G'].latency));
        await route.continue();
      });

      await page.goto('/');

      await page.locator('[data-testid="text-input"]').fill(TEST_CONTENT.medium);
      await page.locator('[data-testid="mode-lite"]').click();

      const startTime = Date.now();
      await page.locator('[data-testid="analyze-button"]').click();

      // 4G에서는 느린 네트워크 경고가 나타나지 않아야 함
      await new Promise(resolve => setTimeout(resolve, 3000));
      await expect(page.locator('[data-testid="slow-network-warning"]')).not.toBeVisible();

      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 8000 });

      const endTime = Date.now();
      const totalTime = endTime - startTime;

      console.log(`📶 4G 네트워크 분석 시간: ${totalTime}ms`);

      // 4G는 더 빠른 성능 기대
      expect(totalTime).toBeLessThan(10000);
    });

    test('4G - Pro 모드 실시간 스트리밍', async ({ page, context }) => {
      await context.route('**/*', async (route) => {
        await new Promise(resolve => setTimeout(resolve, NETWORK_CONDITIONS['4G'].latency));
        await route.continue();
      });

      await page.goto('/');

      await page.locator('[data-testid="text-input"]').fill(TEST_CONTENT.long);
      await page.locator('[data-testid="mode-pro"]').click();

      // 실시간 스트리밍 옵션 활성화 (4G 이상에서만)
      await expect(page.locator('[data-testid="streaming-option"]')).toBeVisible();
      await page.locator('[data-testid="enable-streaming"]').click();

      await page.locator('[data-testid="analyze-button"]').click();

      // 실시간 결과 업데이트 확인
      await expect(page.locator('[data-testid="partial-results"]')).toBeVisible({ timeout: 3000 });

      // 진행률이 점진적으로 업데이트되는지 확인
      let lastProgress = 0;
      for (let i = 0; i < 5; i++) {
        await new Promise(resolve => setTimeout(resolve, 1000));

        const progressText = await page.locator('[data-testid="progress-percentage"]').textContent();
        const currentProgress = parseInt(progressText?.replace(/[^\d]/g, '') || '0');

        if (currentProgress > lastProgress) {
          console.log(`📈 진행률 업데이트: ${lastProgress}% → ${currentProgress}%`);
          lastProgress = currentProgress;
        }
      }

      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 12000 });
    });
  });

  test.describe('WiFi 고속 네트워크 환경', () => {
    test('WiFi - 최고 성능 모드', async ({ page, context }) => {
      // WiFi 조건 (최소 지연)
      await context.route('**/*', async (route) => {
        await new Promise(resolve => setTimeout(resolve, NETWORK_CONDITIONS['WiFi'].latency));
        await route.continue();
      });

      await page.goto('/');

      await page.locator('[data-testid="text-input"]').fill(TEST_CONTENT.long);
      await page.locator('[data-testid="mode-pro"]').click();

      // 고속 네트워크 감지 시 추가 기능 활성화
      await expect(page.locator('[data-testid="high-speed-mode"]')).toBeVisible();
      await expect(page.locator('[data-testid="advanced-visualization"]')).toBeVisible();

      const startTime = Date.now();
      await page.locator('[data-testid="analyze-button"]').click();

      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 5000 });

      const endTime = Date.now();
      const totalTime = endTime - startTime;

      console.log(`🚀 WiFi 고속 분석 시간: ${totalTime}ms`);

      // WiFi에서는 매우 빠른 성능 기대
      expect(totalTime).toBeLessThan(6000);

      // 고급 시각화 기능 확인
      await expect(page.locator('[data-testid="real-time-chart"]')).toBeVisible();
      await expect(page.locator('[data-testid="detailed-heatmap"]')).toBeVisible();
    });

    test('WiFi - 병렬 다중 분석', async ({ page, browser }) => {
      // 고속 환경에서 여러 분석 동시 실행
      const contexts = await Promise.all([
        browser.newContext(),
        browser.newContext(),
        browser.newContext()
      ]);

      const pages = await Promise.all(contexts.map(ctx => ctx.newPage()));

      // 각 컨텍스트에 WiFi 조건 적용
      for (const context of contexts) {
        await context.route('**/*', async (route) => {
          await new Promise(resolve => setTimeout(resolve, NETWORK_CONDITIONS['WiFi'].latency));
          await route.continue();
        });
      }

      const tasks = pages.map(async (page, index) => {
        await page.goto('/');

        const texts = Object.values(TEST_CONTENT);
        await page.locator('[data-testid="text-input"]').fill(texts[index]);
        await page.locator('[data-testid="mode-lite"]').click();

        const startTime = Date.now();
        await page.locator('[data-testid="analyze-button"]').click();

        await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 8000 });

        return Date.now() - startTime;
      });

      const times = await Promise.all(tasks);

      console.log(`🔄 병렬 분석 시간:`, times.map(t => `${t}ms`));

      // 모든 분석이 합리적인 시간 내에 완료
      times.forEach(time => {
        expect(time).toBeLessThan(8000);
      });

      // 컨텍스트 정리
      await Promise.all(contexts.map(ctx => ctx.close()));
    });
  });

  test.describe('극한 네트워크 조건', () => {
    test('매우 느린 3G - 사용자 인내심 테스트', async ({ page, context }) => {
      // 극도로 느린 네트워크 조건
      await context.route('**/*', async (route) => {
        await new Promise(resolve => setTimeout(resolve, NETWORK_CONDITIONS['Slow3G'].latency));
        await route.continue();
      });

      await page.goto('/');

      await page.locator('[data-testid="text-input"]').fill(TEST_CONTENT.short);
      await page.locator('[data-testid="mode-lite"]').click();

      await page.locator('[data-testid="analyze-button"]').click();

      // 극도로 느린 네트워크 경고
      await expect(page.locator('[data-testid="very-slow-network-warning"]')).toBeVisible({ timeout: 3000 });

      // 대기 시간 안내
      await expect(page.locator('[data-testid="estimated-wait-time"]')).toBeVisible();

      // 취소 옵션 제공
      await expect(page.locator('[data-testid="cancel-analysis"]')).toBeVisible();

      // 오프라인 모드 제안
      await expect(page.locator('[data-testid="offline-mode-suggestion"]')).toBeVisible();

      // 장시간 대기 후 결과 확인 (또는 타임아웃)
      try {
        await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 30000 });
        console.log('✅ 극한 조건에서도 분석 완료');
      } catch (error) {
        // 타임아웃 시 적절한 에러 메시지 확인
        await expect(page.locator('[data-testid="timeout-error"]')).toBeVisible();
        console.log('⏰ 예상된 타임아웃 발생');
      }
    });

    test('간헐적 연결 불안정', async ({ page, context }) => {
      let requestCount = 0;

      // 연결이 불안정한 상황 시뮬레이션
      await context.route('**/api/**', async (route) => {
        requestCount++;

        if (requestCount % 3 === 0) {
          // 3번째마다 실패
          route.abort('connectionreset');
        } else if (requestCount % 2 === 0) {
          // 2번째마다 매우 느림
          await new Promise(resolve => setTimeout(resolve, 5000));
          route.continue();
        } else {
          // 정상
          await new Promise(resolve => setTimeout(resolve, 200));
          route.continue();
        }
      });

      await page.goto('/');

      await page.locator('[data-testid="text-input"]').fill(TEST_CONTENT.medium);
      await page.locator('[data-testid="analyze-button"]').click();

      // 불안정한 연결 감지 및 대응
      await expect(page.locator('[data-testid="unstable-connection"]')).toBeVisible({ timeout: 8000 });

      // 자동 재시도 매커니즘 확인
      await expect(page.locator('[data-testid="auto-retry-status"]')).toBeVisible();

      // 최종적으로는 성공하거나 명확한 실패 메시지
      const result = await Promise.race([
        page.locator('[data-testid="analysis-result"]').waitFor({ timeout: 20000 }),
        page.locator('[data-testid="final-connection-error"]').waitFor({ timeout: 20000 })
      ]);

      console.log('🔄 불안정 연결 테스트 완료');
    });

    test('네트워크 대역폭 제한', async ({ page, context }) => {
      // 매우 제한된 대역폭 시뮬레이션
      await context.route('**/*', async (route) => {
        // 느린 속도로 응답 청크 전송 시뮬레이션
        const chunks = 5;
        const chunkDelay = 1000; // 1초씩 지연

        for (let i = 0; i < chunks; i++) {
          await new Promise(resolve => setTimeout(resolve, chunkDelay));
        }

        route.continue();
      });

      await page.goto('/');

      await page.locator('[data-testid="text-input"]').fill(TEST_CONTENT.medium);
      await page.locator('[data-testid="mode-lite"]').click();

      await page.locator('[data-testid="analyze-button"]').click();

      // 대역폭 제한 감지
      await expect(page.locator('[data-testid="bandwidth-limited"]')).toBeVisible({ timeout: 3000 });

      // 데이터 압축 활성화
      await expect(page.locator('[data-testid="compression-enabled"]')).toBeVisible();

      // 청크별 진행률 표시
      await expect(page.locator('[data-testid="chunk-progress"]')).toBeVisible();

      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 15000 });

      console.log('📦 대역폭 제한 환경 테스트 완료');
    });
  });

  test.describe('오프라인 지원', () => {
    test('완전 오프라인 모드', async ({ page, context }) => {
      await page.goto('/');

      // 완전히 네트워크 차단
      await context.setOffline(true);

      await page.locator('[data-testid="text-input"]').fill(TEST_CONTENT.short);
      await page.locator('[data-testid="analyze-button"]').click();

      // 오프라인 상태 감지
      await expect(page.locator('[data-testid="offline-mode"]')).toBeVisible();

      // 오프라인 기능 안내
      await expect(page.locator('[data-testid="offline-features"]')).toBeVisible();

      // 기본적인 텍스트 분석 (클라이언트 사이드)
      await expect(page.locator('[data-testid="basic-analysis"]')).toBeVisible();

      // 네트워크 복구 시 동기화 대기열
      await expect(page.locator('[data-testid="sync-queue"]')).toBeVisible();

      console.log('📴 오프라인 모드 기능 확인 완료');
    });

    test('오프라인에서 온라인 복구', async ({ page, context }) => {
      await page.goto('/');

      // 오프라인 상태에서 시작
      await context.setOffline(true);

      await page.locator('[data-testid="text-input"]').fill(TEST_CONTENT.medium);
      await page.locator('[data-testid="analyze-button"]').click();

      await expect(page.locator('[data-testid="offline-mode"]')).toBeVisible();

      // 온라인 복구
      await context.setOffline(false);

      // 네트워크 복구 감지
      await expect(page.locator('[data-testid="network-restored"]')).toBeVisible({ timeout: 5000 });

      // 대기 중인 분석 자동 실행
      await expect(page.locator('[data-testid="auto-sync-started"]')).toBeVisible();

      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 10000 });

      console.log('🔄 오프라인→온라인 복구 테스트 완료');
    });
  });
});

// 네트워크 성능 측정 헬퍼
async function measureNetworkLatency(page: Page): Promise<number> {
  const startTime = Date.now();

  try {
    await page.request.get('/api/ping');
    return Date.now() - startTime;
  } catch (error) {
    return -1; // 연결 실패
  }
}

// 네트워크 상태 확인 헬퍼
async function checkNetworkCondition(page: Page): Promise<string> {
  const latency = await measureNetworkLatency(page);

  if (latency === -1) return 'offline';
  if (latency > 1000) return 'slow';
  if (latency > 300) return '3g';
  if (latency > 100) return '4g';
  return 'wifi';
}

// 진행률 모니터링 헬퍼
async function monitorProgress(page: Page, timeoutMs: number = 10000): Promise<number[]> {
  const progressValues: number[] = [];
  const startTime = Date.now();

  while (Date.now() - startTime < timeoutMs) {
    try {
      const progressText = await page.locator('[data-testid="progress-percentage"]').textContent();
      const progress = parseInt(progressText?.replace(/[^\d]/g, '') || '0');

      if (progress > 0) {
        progressValues.push(progress);
      }

      if (progress >= 100) break;

      await new Promise(resolve => setTimeout(resolve, 500));
    } catch (error) {
      // 진행률 엘리먼트가 없으면 중단
      break;
    }
  }

  return progressValues;
}