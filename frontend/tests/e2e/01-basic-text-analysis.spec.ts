/**
 * TruthLens E2E 테스트: 기본 텍스트 분석 플로우
 *
 * 의도: 사용자 기본 워크플로우 검증 (텍스트 입력 → 분석 → 결과 표시)
 * 전제: 프론트엔드(3000)와 백엔드(8000) 서버 실행 상태
 * 한계: 실제 AI 모델 없이 목 서버 사용
 * 대안: 스테이징 환경에서는 실제 API 호출 테스트
 */

import { test, expect, Page } from '@playwright/test';

// 테스트 데이터
const TEST_TEXTS = {
  korean: {
    short: '안녕하세요. 이것은 짧은 한국어 텍스트입니다.',
    medium: '한국어로 작성된 이 텍스트는 AI 분석을 위한 샘플입니다. 자연스러운 문체와 어휘를 사용하여 작성되었으며, 다양한 문장 구조를 포함하고 있습니다. 이를 통해 AI 작성 확률을 정확하게 측정할 수 있을 것입니다.',
    long: '한국어는 교착어적 특성을 가진 언어로, 어미와 조사의 변화가 매우 풍부합니다. ' +
          'AI가 생성한 텍스트와 인간이 작성한 텍스트 사이에는 미묘한 차이점들이 존재하며, ' +
          '이러한 차이점들을 분석하여 AI 작성 확률을 판단할 수 있습니다. ' +
          '특히 한국어의 경우 높임법, 감정 표현, 관용구의 사용 패턴에서 차이가 나타나는 경우가 많습니다. ' +
          '또한 문맥의 일관성과 논리적 흐름, 그리고 자연스러운 문체의 변화 등도 중요한 판단 기준이 됩니다.'
  },
  english: {
    short: 'Hello, this is a short English text sample.',
    medium: 'This English text is written for AI analysis testing. It uses natural vocabulary and sentence structures to demonstrate how the system handles different languages.',
    long: 'The English language has its own unique characteristics that distinguish AI-generated content from human-written text. Factors such as vocabulary diversity, sentence complexity, and natural flow patterns play crucial roles in determining the authenticity of the content. Machine learning models often exhibit specific patterns in their output that can be detected through careful analysis.'
  }
};

test.describe('기본 텍스트 분석 플로우', () => {
  test.beforeEach(async ({ page }) => {
    // 메인 페이지로 이동
    await page.goto('/');

    // 페이지 로딩 완료 대기
    await expect(page.locator('[data-testid="app-title"]')).toBeVisible();
  });

  test.describe('Lite 모드 분석', () => {
    test('한국어 텍스트 Lite 모드 분석 - 성능 검증', async ({ page }) => {
      // Given: 한국어 텍스트 입력
      const textInput = page.locator('[data-testid="text-input"]');
      await textInput.fill(TEST_TEXTS.korean.medium);

      // When: Lite 모드 선택 및 분석 실행
      await page.locator('[data-testid="mode-lite"]').click();

      const startTime = Date.now();
      await page.locator('[data-testid="analyze-button"]').click();

      // Then: 결과 표시 및 성능 검증
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();

      const endTime = Date.now();
      const analysisTime = endTime - startTime;

      // 성능 요구사항: Lite 모드 ≤ 2초
      expect(analysisTime).toBeLessThan(2000);

      // AI 확률 결과 검증
      const probabilityGauge = page.locator('[data-testid="ai-probability-gauge"]');
      await expect(probabilityGauge).toBeVisible();

      const probabilityText = await probabilityGauge.textContent();
      const probability = parseInt(probabilityText?.replace(/[^\d]/g, '') || '0');
      expect(probability).toBeGreaterThanOrEqual(0);
      expect(probability).toBeLessThanOrEqual(100);

      // 기본 메트릭 표시 확인
      await expect(page.locator('[data-testid="text-metrics"]')).toBeVisible();
      await expect(page.locator('[data-testid="analysis-confidence"]')).toBeVisible();
    });

    test('영어 텍스트 Lite 모드 분석', async ({ page }) => {
      // Given: 영어 텍스트 입력
      const textInput = page.locator('[data-testid="text-input"]');
      await textInput.fill(TEST_TEXTS.english.medium);

      // When: Lite 모드 선택 및 분석 실행
      await page.locator('[data-testid="mode-lite"]').click();
      await page.locator('[data-testid="analyze-button"]').click();

      // Then: 결과 표시 확인
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();

      // 언어 감지 확인
      const detectedLanguage = page.locator('[data-testid="detected-language"]');
      await expect(detectedLanguage).toContainText('English');

      // AI 확률 결과 검증
      const probabilityValue = await page.locator('[data-testid="probability-value"]').textContent();
      const probability = parseInt(probabilityValue?.replace(/[^\d]/g, '') || '0');
      expect(probability).toBeGreaterThanOrEqual(0);
      expect(probability).toBeLessThanOrEqual(100);
    });

    test('대용량 텍스트 처리 (10,000자)', async ({ page }) => {
      // Given: 긴 텍스트 생성 (10,000자 근사)
      const longText = TEST_TEXTS.korean.long.repeat(50); // 약 10,000자

      const textInput = page.locator('[data-testid="text-input"]');
      await textInput.fill(longText);

      // When: Lite 모드 분석
      await page.locator('[data-testid="mode-lite"]').click();
      await page.locator('[data-testid="analyze-button"]').click();

      // Then: 정상 처리 확인
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 5000 });

      // 텍스트 길이 메트릭 확인
      const lengthMetric = page.locator('[data-testid="text-length-metric"]');
      await expect(lengthMetric).toContainText('10,000');
    });
  });

  test.describe('Pro 모드 분석', () => {
    test('한국어 텍스트 Pro 모드 분석 - 고급 기능 검증', async ({ page }) => {
      // Given: 한국어 텍스트 입력
      const textInput = page.locator('[data-testid="text-input"]');
      await textInput.fill(TEST_TEXTS.korean.long);

      // When: Pro 모드 선택 및 분석 실행
      await page.locator('[data-testid="mode-pro"]').click();

      const startTime = Date.now();
      await page.locator('[data-testid="analyze-button"]').click();

      // Then: 결과 표시 및 성능 검증
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();

      const endTime = Date.now();
      const analysisTime = endTime - startTime;

      // 성능 요구사항: Pro 모드 ≤ 5초
      expect(analysisTime).toBeLessThan(5000);

      // Pro 모드 전용 기능 확인
      await expect(page.locator('[data-testid="improvement-suggestions"]')).toBeVisible();
      await expect(page.locator('[data-testid="advanced-metrics"]')).toBeVisible();
      await expect(page.locator('[data-testid="text-visualization"]')).toBeVisible();

      // 개선 제안 개수 검증 (최대 20개)
      const suggestions = await page.locator('[data-testid="suggestion-item"]').count();
      expect(suggestions).toBeLessThanOrEqual(20);
      expect(suggestions).toBeGreaterThan(0);

      // 시각화 차트 렌더링 확인
      await expect(page.locator('[data-testid="probability-chart"]')).toBeVisible();
      await expect(page.locator('[data-testid="segment-highlighting"]')).toBeVisible();
    });

    test('Pro 모드 시각화 인터랙션 테스트', async ({ page }) => {
      // Given: 분석 완료된 상태
      const textInput = page.locator('[data-testid="text-input"]');
      await textInput.fill(TEST_TEXTS.korean.medium);
      await page.locator('[data-testid="mode-pro"]').click();
      await page.locator('[data-testid="analyze-button"]').click();
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();

      // When: 차트 호버 인터랙션
      const chart = page.locator('[data-testid="probability-chart"]');
      await chart.hover();

      // Then: 툴팁 표시 확인
      await expect(page.locator('[data-testid="chart-tooltip"]')).toBeVisible();

      // When: 텍스트 세그먼트 클릭
      const firstSegment = page.locator('[data-testid="text-segment"]').first();
      await firstSegment.click();

      // Then: 세그먼트 상세 정보 표시
      await expect(page.locator('[data-testid="segment-details"]')).toBeVisible();
    });
  });

  test.describe('에러 처리 테스트', () => {
    test('빈 텍스트 입력 검증', async ({ page }) => {
      // When: 빈 텍스트로 분석 시도
      await page.locator('[data-testid="analyze-button"]').click();

      // Then: 에러 메시지 표시
      await expect(page.locator('[data-testid="error-message"]')).toBeVisible();
      await expect(page.locator('[data-testid="error-message"]')).toContainText('텍스트를 입력해주세요');
    });

    test('너무 긴 텍스트 입력 검증', async ({ page }) => {
      // Given: 8000자 초과 텍스트
      const veryLongText = 'a'.repeat(8001);

      const textInput = page.locator('[data-testid="text-input"]');
      await textInput.fill(veryLongText);

      // When: 분석 시도
      await page.locator('[data-testid="analyze-button"]').click();

      // Then: 에러 메시지 표시
      await expect(page.locator('[data-testid="error-message"]')).toBeVisible();
      await expect(page.locator('[data-testid="error-message"]')).toContainText('최대 8000자');
    });

    test('네트워크 에러 시 대응', async ({ page }) => {
      // Given: 네트워크 요청 차단
      await page.route('/api/analyze', route => route.abort());

      const textInput = page.locator('[data-testid="text-input"]');
      await textInput.fill(TEST_TEXTS.korean.short);

      // When: 분석 시도
      await page.locator('[data-testid="analyze-button"]').click();

      // Then: 네트워크 에러 메시지 표시
      await expect(page.locator('[data-testid="network-error"]')).toBeVisible();
      await expect(page.locator('[data-testid="retry-button"]')).toBeVisible();
    });

    test('서버 에러 시 대응', async ({ page }) => {
      // Given: 서버 500 에러 모킹
      await page.route('/api/analyze', route =>
        route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: '서버 내부 오류' })
        })
      );

      const textInput = page.locator('[data-testid="text-input"]');
      await textInput.fill(TEST_TEXTS.korean.short);

      // When: 분석 시도
      await page.locator('[data-testid="analyze-button"]').click();

      // Then: 서버 에러 메시지 표시
      await expect(page.locator('[data-testid="server-error"]')).toBeVisible();
      await expect(page.locator('[data-testid="error-message"]')).toContainText('서버 오류가 발생했습니다');
    });
  });

  test.describe('다국어 지원 테스트', () => {
    test('한국어/영어 언어 전환', async ({ page }) => {
      // Given: 기본 한국어 화면
      await expect(page.locator('[data-testid="app-title"]')).toContainText('TruthLens');

      // When: 영어로 언어 전환
      await page.locator('[data-testid="language-toggle"]').click();
      await page.locator('[data-testid="language-en"]').click();

      // Then: 영어 UI 표시 확인
      await expect(page.locator('[data-testid="analyze-button"]')).toContainText('Analyze');
      await expect(page.locator('[data-testid="mode-lite"]')).toContainText('Lite Mode');

      // When: 한국어로 재전환
      await page.locator('[data-testid="language-toggle"]').click();
      await page.locator('[data-testid="language-ko"]').click();

      // Then: 한국어 UI 복원 확인
      await expect(page.locator('[data-testid="analyze-button"]')).toContainText('분석하기');
    });
  });
});

// 헬퍼 함수들
async function waitForAnalysisComplete(page: Page, timeout = 5000) {
  await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout });
  await expect(page.locator('[data-testid="loading-spinner"]')).not.toBeVisible();
}

async function extractProbabilityValue(page: Page): Promise<number> {
  const probabilityText = await page.locator('[data-testid="probability-value"]').textContent();
  return parseInt(probabilityText?.replace(/[^\d]/g, '') || '0');
}