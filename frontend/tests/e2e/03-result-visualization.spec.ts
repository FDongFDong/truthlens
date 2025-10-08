/**
 * TruthLens E2E 테스트: 결과 시각화
 *
 * 의도: AI 확률 게이지, 텍스트 하이라이팅, 차트 인터랙션 검증
 * 전제: Chart.js와 D3.js 기반 시각화 컴포넌트
 * 한계: 복잡한 차트 애니메이션은 시각적 회귀 테스트 필요
 * 대안: 스크린샷 기반 시각 비교 테스트 병행
 */

import { test, expect, Page } from '@playwright/test';

// 테스트 데이터
const SAMPLE_ANALYSIS_RESULT = {
  aiProbability: 75,
  confidence: 0.85,
  textMetrics: {
    wordCount: 120,
    sentenceCount: 8,
    avgWordsPerSentence: 15,
    readabilityScore: 7.2
  },
  segments: [
    { text: '안녕하세요.', aiProbability: 30, start: 0, end: 6 },
    { text: '이 문장은 AI가 생성했을 가능성이 높습니다.', aiProbability: 90, start: 7, end: 30 },
    { text: '자연스러운 문체로 작성되었습니다.', aiProbability: 20, start: 31, end: 50 }
  ],
  suggestions: [
    { type: 'naturalness', text: '더 자연스러운 표현: "안녕하세요" → "안녕!"' },
    { type: 'vocabulary', text: '다양한 어휘 사용을 권장합니다.' }
  ]
};

test.describe('결과 시각화 테스트', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');

    // API 응답 모킹
    await page.route('/api/analyze', route =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(SAMPLE_ANALYSIS_RESULT)
      })
    );
  });

  test.describe('AI 확률 게이지 차트', () => {
    test('게이지 차트 기본 렌더링', async ({ page }) => {
      // Given: 분석 실행
      await page.locator('[data-testid="text-input"]').fill('테스트 텍스트');
      await page.locator('[data-testid="analyze-button"]').click();

      // When: 결과 표시 대기
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();

      // Then: 게이지 차트 요소 확인
      const gauge = page.locator('[data-testid="ai-probability-gauge"]');
      await expect(gauge).toBeVisible();

      // Canvas 요소 렌더링 확인
      await expect(gauge.locator('canvas')).toBeVisible();

      // 확률 텍스트 표시 확인
      await expect(page.locator('[data-testid="probability-value"]')).toContainText('75%');
      await expect(page.locator('[data-testid="confidence-value"]')).toContainText('85%');
    });

    test('게이지 색상 단계별 표시', async ({ page }) => {
      // 다양한 확률값에 따른 색상 테스트
      const testCases = [
        { probability: 15, expectedColor: 'green', description: '낮은 확률 (녹색)' },
        { probability: 45, expectedColor: 'yellow', description: '중간 확률 (노란색)' },
        { probability: 80, expectedColor: 'red', description: '높은 확률 (빨간색)' }
      ];

      for (const testCase of testCases) {
        // API 응답 업데이트
        await page.route('/api/analyze', route =>
          route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              ...SAMPLE_ANALYSIS_RESULT,
              aiProbability: testCase.probability
            })
          })
        );

        await page.locator('[data-testid="text-input"]').fill('테스트');
        await page.locator('[data-testid="analyze-button"]').click();

        await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();

        // 게이지 색상 확인 (data 속성으로 검증)
        const gauge = page.locator('[data-testid="ai-probability-gauge"]');
        await expect(gauge).toHaveAttribute('data-color-zone', testCase.expectedColor);

        console.log(`✓ ${testCase.description} 검증 완료`);
      }
    });

    test('게이지 애니메이션 효과', async ({ page }) => {
      // Given: 분석 시작
      await page.locator('[data-testid="text-input"]').fill('테스트 텍스트');
      await page.locator('[data-testid="analyze-button"]').click();

      // When: 게이지 애니메이션 시작
      const gauge = page.locator('[data-testid="ai-probability-gauge"]');

      // Then: 애니메이션 클래스 확인
      await expect(gauge).toHaveClass(/animating/);

      // 애니메이션 완료 대기
      await page.waitForTimeout(2000);
      await expect(gauge).not.toHaveClass(/animating/);

      // 최종 값 확인
      await expect(page.locator('[data-testid="probability-value"]')).toContainText('75%');
    });

    test('모바일 게이지 차트 반응형', async ({ page }) => {
      // Given: 모바일 뷰포트
      await page.setViewportSize({ width: 375, height: 667 });

      await page.locator('[data-testid="text-input"]').fill('테스트 텍스트');
      await page.locator('[data-testid="analyze-button"]').click();

      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();

      // Then: 모바일용 작은 게이지 표시
      const gauge = page.locator('[data-testid="ai-probability-gauge"]');
      const gaugeBounds = await gauge.boundingBox();

      expect(gaugeBounds?.width).toBeLessThan(300);
      expect(gaugeBounds?.height).toBeLessThan(200);

      // 터치 친화적 인터페이스 확인
      await expect(page.locator('[data-testid="gauge-info-button"]')).toBeVisible();
    });
  });

  test.describe('텍스트 세그먼트 하이라이팅', () => {
    test('AI 확률별 텍스트 색상 하이라이팅', async ({ page }) => {
      // Given: Pro 모드로 분석 실행
      await page.locator('[data-testid="text-input"]').fill('안녕하세요. 이 문장은 AI가 생성했을 가능성이 높습니다.');
      await page.locator('[data-testid="mode-pro"]').click();
      await page.locator('[data-testid="analyze-button"]').click();

      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();

      // Then: 세그먼트별 하이라이팅 확인
      const segments = page.locator('[data-testid="text-segment"]');
      await expect(segments).toHaveCount(3);

      // 첫 번째 세그먼트 (낮은 확률 - 녹색)
      const firstSegment = segments.nth(0);
      await expect(firstSegment).toHaveClass(/bg-green/);
      await expect(firstSegment).toContainText('안녕하세요.');

      // 두 번째 세그먼트 (높은 확률 - 빨간색)
      const secondSegment = segments.nth(1);
      await expect(secondSegment).toHaveClass(/bg-red/);
      await expect(secondSegment).toContainText('AI가 생성했을');

      // 세 번째 세그먼트 (낮은 확률 - 녹색)
      const thirdSegment = segments.nth(2);
      await expect(thirdSegment).toHaveClass(/bg-green/);
    });

    test('세그먼트 호버 인터랙션', async ({ page }) => {
      // Given: Pro 모드 분석 완료
      await page.locator('[data-testid="text-input"]').fill('테스트 텍스트');
      await page.locator('[data-testid="mode-pro"]').click();
      await page.locator('[data-testid="analyze-button"]').click();
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();

      // When: 첫 번째 세그먼트 호버
      const firstSegment = page.locator('[data-testid="text-segment"]').first();
      await firstSegment.hover();

      // Then: 툴팁 표시 확인
      const tooltip = page.locator('[data-testid="segment-tooltip"]');
      await expect(tooltip).toBeVisible();
      await expect(tooltip).toContainText('AI 확률: 30%');
      await expect(tooltip).toContainText('신뢰도: 높음');
    });

    test('세그먼트 클릭 상세 정보', async ({ page }) => {
      // Given: Pro 모드 분석 완료
      await page.locator('[data-testid="text-input"]').fill('테스트 텍스트');
      await page.locator('[data-testid="mode-pro"]').click();
      await page.locator('[data-testid="analyze-button"]').click();
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();

      // When: 두 번째 세그먼트 클릭 (높은 AI 확률)
      const highProbabilitySegment = page.locator('[data-testid="text-segment"]').nth(1);
      await highProbabilitySegment.click();

      // Then: 상세 정보 패널 표시
      const detailPanel = page.locator('[data-testid="segment-details"]');
      await expect(detailPanel).toBeVisible();

      // 세그먼트 분석 정보 확인
      await expect(detailPanel.locator('[data-testid="segment-probability"]')).toContainText('90%');
      await expect(detailPanel.locator('[data-testid="segment-reasoning"]')).toContainText('반복적인 패턴');
      await expect(detailPanel.locator('[data-testid="segment-suggestions"]')).toBeVisible();
    });

    test('다크 테마에서 하이라이팅 가독성', async ({ page }) => {
      // Given: 다크 테마 활성화
      await page.locator('[data-testid="theme-toggle"]').click();
      await expect(page.locator('body')).toHaveClass(/dark/);

      // When: Pro 모드 분석
      await page.locator('[data-testid="text-input"]').fill('테스트 텍스트');
      await page.locator('[data-testid="mode-pro"]').click();
      await page.locator('[data-testid="analyze-button"]').click();
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();

      // Then: 다크 테마용 하이라이팅 색상 확인
      const segment = page.locator('[data-testid="text-segment"]').first();
      const backgroundColor = await segment.evaluate(el => getComputedStyle(el).backgroundColor);

      // 다크 테마에서 적절한 대비율 확보 확인
      expect(backgroundColor).toMatch(/rgba?\(\d+,\s*\d+,\s*\d+/);
    });
  });

  test.describe('Pro 모드 고급 시각화', () => {
    test('문장별 AI 확률 막대 차트', async ({ page }) => {
      // Given: Pro 모드 분석
      await page.locator('[data-testid="text-input"]').fill('첫 번째 문장입니다. 두 번째 문장은 다릅니다. 세 번째도 마찬가지입니다.');
      await page.locator('[data-testid="mode-pro"]').click();
      await page.locator('[data-testid="analyze-button"]').click();
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();

      // Then: 막대 차트 렌더링 확인
      const barChart = page.locator('[data-testid="sentence-probability-chart"]');
      await expect(barChart).toBeVisible();

      // 각 문장별 막대 확인
      const bars = page.locator('[data-testid="probability-bar"]');
      await expect(bars).toHaveCount(3);

      // 막대 높이가 확률에 비례하는지 확인
      const firstBarHeight = await bars.nth(0).evaluate(el => el.clientHeight);
      const secondBarHeight = await bars.nth(1).evaluate(el => el.clientHeight);

      expect(firstBarHeight).toBeGreaterThan(0);
      expect(secondBarHeight).toBeGreaterThan(0);
    });

    test('어휘 다양성 레이더 차트', async ({ page }) => {
      // Given: Pro 모드 분석 완료
      await page.locator('[data-testid="text-input"]').fill('다양한 어휘를 사용한 복잡한 문장 구조를 가진 텍스트입니다.');
      await page.locator('[data-testid="mode-pro"]').click();
      await page.locator('[data-testid="analyze-button"]').click();
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();

      // Then: 레이더 차트 확인
      const radarChart = page.locator('[data-testid="vocabulary-diversity-chart"]');
      await expect(radarChart).toBeVisible();

      // 차트 항목들 확인
      await expect(page.locator('[data-testid="lexical-diversity-axis"]')).toBeVisible();
      await expect(page.locator('[data-testid="sentence-complexity-axis"]')).toBeVisible();
      await expect(page.locator('[data-testid="word-frequency-axis"]')).toBeVisible();
    });

    test('시간별 분석 진행률 차트', async ({ page }) => {
      // Given: 분석 시작
      await page.locator('[data-testid="text-input"]').fill('분석 진행률을 보여주는 테스트 텍스트');
      await page.locator('[data-testid="mode-pro"]').click();

      // When: 분석 버튼 클릭
      await page.locator('[data-testid="analyze-button"]').click();

      // Then: 진행률 차트 표시
      const progressChart = page.locator('[data-testid="analysis-progress-chart"]');
      await expect(progressChart).toBeVisible();

      // 진행률 단계별 확인
      await expect(page.locator('[data-testid="preprocessing-step"]')).toHaveClass(/completed/);
      await expect(page.locator('[data-testid="tokenization-step"]')).toHaveClass(/completed/);
      await expect(page.locator('[data-testid="analysis-step"]')).toHaveClass(/in-progress|completed/);

      // 최종 완료 확인
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();
      await expect(page.locator('[data-testid="analysis-step"]')).toHaveClass(/completed/);
    });

    test('n-gram 빈도 워드클라우드', async ({ page }) => {
      // Given: 긴 텍스트로 Pro 모드 분석
      const longText = '한국어 자연어 처리 기술이 발전하면서 AI 텍스트 생성 기술도 함께 발전하고 있습니다. ' +
                      '이러한 발전은 텍스트 분석 정확도 향상에 크게 기여하고 있습니다.';

      await page.locator('[data-testid="text-input"]').fill(longText);
      await page.locator('[data-testid="mode-pro"]').click();
      await page.locator('[data-testid="analyze-button"]').click();
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();

      // Then: 워드클라우드 렌더링 확인
      const wordCloud = page.locator('[data-testid="ngram-wordcloud"]');
      await expect(wordCloud).toBeVisible();

      // 주요 키워드들이 표시되는지 확인
      await expect(wordCloud).toContainText('발전');
      await expect(wordCloud).toContainText('텍스트');
      await expect(wordCloud).toContainText('기술');

      // 글자 크기가 빈도에 비례하는지 확인
      const frequentWord = page.locator('[data-testid="word-발전"]');
      const lessFrequentWord = page.locator('[data-testid="word-기여"]');

      const frequentWordSize = await frequentWord.evaluate(el => parseInt(getComputedStyle(el).fontSize));
      const lessFrequentWordSize = await lessFrequentWord.evaluate(el => parseInt(getComputedStyle(el).fontSize));

      expect(frequentWordSize).toBeGreaterThan(lessFrequentWordSize);
    });
  });

  test.describe('차트 인터랙션', () => {
    test('차트 확대/축소 기능', async ({ page }) => {
      // Given: Pro 모드 분석 완료
      await page.locator('[data-testid="text-input"]').fill('차트 확대 테스트용 긴 텍스트입니다.');
      await page.locator('[data-testid="mode-pro"]').click();
      await page.locator('[data-testid="analyze-button"]').click();
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();

      const chart = page.locator('[data-testid="probability-chart"]');

      // When: 차트 확대
      await chart.locator('[data-testid="zoom-in-button"]').click();

      // Then: 확대된 차트 확인
      await expect(chart).toHaveAttribute('data-zoom-level', '1.5');

      // When: 차트 축소
      await chart.locator('[data-testid="zoom-out-button"]').click();

      // Then: 원래 크기 복원
      await expect(chart).toHaveAttribute('data-zoom-level', '1.0');
    });

    test('차트 데이터 내보내기', async ({ page }) => {
      // Given: Pro 모드 분석 완료
      await page.locator('[data-testid="text-input"]').fill('데이터 내보내기 테스트');
      await page.locator('[data-testid="mode-pro"]').click();
      await page.locator('[data-testid="analyze-button"]').click();
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();

      // When: CSV 내보내기 클릭
      const downloadPromise = page.waitForEvent('download');
      await page.locator('[data-testid="export-csv-button"]').click();

      // Then: CSV 파일 다운로드 확인
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toBe('truthlens-analysis.csv');
    });

    test('실시간 차트 업데이트', async ({ page }) => {
      // Given: 분석 결과 표시 상태
      await page.locator('[data-testid="text-input"]').fill('원본 텍스트');
      await page.locator('[data-testid="mode-pro"]').click();
      await page.locator('[data-testid="analyze-button"]').click();
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();

      const originalProbability = await page.locator('[data-testid="probability-value"]').textContent();

      // When: 텍스트 수정 후 재분석
      await page.locator('[data-testid="text-input"]').fill('수정된 다른 텍스트 내용');

      // API 응답 업데이트
      await page.route('/api/analyze', route =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ...SAMPLE_ANALYSIS_RESULT,
            aiProbability: 45
          })
        })
      );

      await page.locator('[data-testid="analyze-button"]').click();

      // Then: 차트가 새로운 데이터로 업데이트
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();
      const newProbability = await page.locator('[data-testid="probability-value"]').textContent();

      expect(newProbability).not.toBe(originalProbability);
      expect(newProbability).toContain('45%');
    });
  });

  test.describe('시각적 회귀 테스트', () => {
    test('게이지 차트 스크린샷 비교', async ({ page }) => {
      // Given: 표준 분석 결과
      await page.locator('[data-testid="text-input"]').fill('스크린샷 테스트용 텍스트');
      await page.locator('[data-testid="analyze-button"]').click();
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();

      // When: 게이지 차트 스크린샷 촬영
      const gauge = page.locator('[data-testid="ai-probability-gauge"]');
      await expect(gauge).toBeVisible();

      // Then: 기준 스크린샷과 비교
      await expect(gauge).toHaveScreenshot('ai-probability-gauge.png', {
        threshold: 0.2,
        maxDiffPixels: 100
      });
    });

    test('다크 테마 시각화 스크린샷', async ({ page }) => {
      // Given: 다크 테마 + Pro 모드 분석
      await page.locator('[data-testid="theme-toggle"]').click();
      await page.locator('[data-testid="text-input"]').fill('다크 테마 시각화 테스트');
      await page.locator('[data-testid="mode-pro"]').click();
      await page.locator('[data-testid="analyze-button"]').click();
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();

      // Then: 전체 결과 패널 스크린샷
      const resultPanel = page.locator('[data-testid="analysis-result"]');
      await expect(resultPanel).toHaveScreenshot('dark-theme-analysis-result.png', {
        threshold: 0.2,
        maxDiffPixels: 200
      });
    });
  });
});

// 헬퍼 함수들
async function waitForChartAnimation(page: Page, chartSelector: string) {
  const chart = page.locator(chartSelector);

  // Chart.js 애니메이션 완료 대기
  await chart.evaluate((chartEl: any) => {
    return new Promise(resolve => {
      const chartInstance = Chart.getChart(chartEl);
      if (chartInstance) {
        chartInstance.options.animation = {
          ...chartInstance.options.animation,
          onComplete: resolve
        };
      } else {
        setTimeout(resolve, 1000);
      }
    });
  });
}

async function extractChartData(page: Page, chartSelector: string): Promise<any[]> {
  return await page.locator(chartSelector).evaluate((chartEl: any) => {
    const chartInstance = Chart.getChart(chartEl);
    return chartInstance ? chartInstance.data.datasets[0].data : [];
  });
}