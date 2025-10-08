/**
 * TruthLens 실제 백엔드 통합 E2E 테스트
 *
 * 목적: 실제 백엔드 서버와의 완전한 통신 테스트 (Mock 절대 금지)
 * 전제: 백엔드 서버(8000)가 실제로 실행되어 있어야 함
 * 특징: 실제 AI 모델 API 호출 및 실제 네트워크 통신
 * 환경: TEST_ENV=integration 환경에서만 실행
 */

import { test, expect, Page } from '@playwright/test';

// 실제 서버 상태 확인
test.beforeAll(async ({ request }) => {
  // 백엔드 서버 응답 확인
  try {
    const healthResponse = await request.get('http://localhost:8000/health');
    expect(healthResponse.status()).toBe(200);

    const healthData = await healthResponse.json();
    expect(healthData.status).toBe('healthy');
    console.log('✅ 백엔드 서버 연결 확인:', healthData);
  } catch (error) {
    throw new Error('❌ 백엔드 서버가 실행되지 않았습니다. "cd ../backend && npm run dev" 실행 필요');
  }
});

// 실제 테스트 데이터 (다양한 AI 생성 확률을 가진 실제 텍스트)
const REAL_TEST_TEXTS = {
  human_written: {
    text: '오늘 아침 일찍 일어나서 창문을 열었더니 시원한 바람이 불어왔다. 어제까지만 해도 더웠는데 갑자기 선선해진 날씨가 가을이 성큼 다가왔음을 알려준다. 근처 카페에서 따뜻한 커피 한 잔을 사서 공원 벤치에 앉아 책을 읽었다. 평범한 일상이지만 이런 소소한 행복이 참 좋다.',
    expectedRange: { min: 0, max: 30 } // 인간이 작성한 텍스트는 낮은 AI 확률
  },
  ai_like: {
    text: '인공지능 기술의 발전은 현대 사회에 매우 중요한 영향을 미치고 있습니다. 특히 자연어 처리 분야에서는 혁신적인 발전이 이루어지고 있으며, 이는 다양한 산업 분야에서 활용되고 있습니다. 기업들은 효율성 향상을 위해 AI 기술을 적극적으로 도입하고 있으며, 이러한 추세는 앞으로도 계속될 것으로 예상됩니다.',
    expectedRange: { min: 70, max: 100 } // AI가 작성할 법한 텍스트는 높은 AI 확률
  },
  mixed_content: {
    text: '최근에 ChatGPT를 사용해보았는데 정말 놀라웠다. 내가 질문하면 즉시 답변을 해주는 것이 신기했고, 특히 한국어도 자연스럽게 구사하는 것을 보고 기술의 발전을 실감했다. 하지만 가끔 틀린 정보를 제공하기도 해서 100% 신뢰하기는 어려울 것 같다.',
    expectedRange: { min: 30, max: 70 } // 혼합된 형태의 텍스트
  }
};

test.describe('실제 백엔드 통합 테스트', () => {
  test.describe('Lite 모드 실제 API 테스트', () => {
    test('인간이 작성한 텍스트 - Lite 모드 실제 분석', async ({ page }) => {
      await page.goto('/');

      // 실제 사용자 입력 시뮬레이션
      const textInput = page.locator('[data-testid="text-input"]');
      await textInput.click();
      await textInput.fill(REAL_TEST_TEXTS.human_written.text);

      // Lite 모드 선택
      await page.locator('[data-testid="mode-lite"]').click();

      // 분석 시작 시간 측정
      const startTime = Date.now();
      await page.locator('[data-testid="analyze-button"]').click();

      // 실제 API 호출 대기 (Mock 없이)
      await expect(page.locator('[data-testid="loading-spinner"]')).toBeVisible();
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 10000 });

      const endTime = Date.now();
      const processingTime = endTime - startTime;

      console.log(`✅ Lite 모드 처리 시간: ${processingTime}ms`);

      // 성능 검증 (실제 서버 응답 시간)
      expect(processingTime).toBeLessThan(5000); // 5초 이내

      // 실제 AI 확률 결과 검증
      const probabilityElement = page.locator('[data-testid="ai-probability-value"]');
      await expect(probabilityElement).toBeVisible();

      const probabilityText = await probabilityElement.textContent();
      const probability = parseInt(probabilityText?.replace(/[^\d]/g, '') || '0');

      console.log(`📊 인간 작성 텍스트 AI 확률: ${probability}%`);

      // 인간이 작성한 텍스트는 낮은 AI 확률을 가져야 함
      expect(probability).toBeGreaterThanOrEqual(REAL_TEST_TEXTS.human_written.expectedRange.min);
      expect(probability).toBeLessThanOrEqual(REAL_TEST_TEXTS.human_written.expectedRange.max);

      // 기본 메트릭 확인
      await expect(page.locator('[data-testid="text-length"]')).toBeVisible();
      await expect(page.locator('[data-testid="word-count"]')).toBeVisible();
      await expect(page.locator('[data-testid="sentence-count"]')).toBeVisible();
    });

    test('AI 스타일 텍스트 - Lite 모드 실제 분석', async ({ page }) => {
      await page.goto('/');

      const textInput = page.locator('[data-testid="text-input"]');
      await textInput.fill(REAL_TEST_TEXTS.ai_like.text);

      await page.locator('[data-testid="mode-lite"]').click();
      await page.locator('[data-testid="analyze-button"]').click();

      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 10000 });

      const probabilityElement = page.locator('[data-testid="ai-probability-value"]');
      const probabilityText = await probabilityElement.textContent();
      const probability = parseInt(probabilityText?.replace(/[^\d]/g, '') || '0');

      console.log(`🤖 AI 스타일 텍스트 AI 확률: ${probability}%`);

      // AI 스타일 텍스트는 높은 AI 확률을 가져야 함
      expect(probability).toBeGreaterThanOrEqual(REAL_TEST_TEXTS.ai_like.expectedRange.min);
      expect(probability).toBeLessThanOrEqual(REAL_TEST_TEXTS.ai_like.expectedRange.max);
    });
  });

  test.describe('Pro 모드 실제 API 테스트', () => {
    test('혼합 콘텐츠 - Pro 모드 고급 분석', async ({ page }) => {
      await page.goto('/');

      const textInput = page.locator('[data-testid="text-input"]');
      await textInput.fill(REAL_TEST_TEXTS.mixed_content.text);

      await page.locator('[data-testid="mode-pro"]').click();

      const startTime = Date.now();
      await page.locator('[data-testid="analyze-button"]').click();

      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 15000 });

      const endTime = Date.now();
      const processingTime = endTime - startTime;

      console.log(`✅ Pro 모드 처리 시간: ${processingTime}ms`);

      // Pro 모드는 더 오래 걸릴 수 있음
      expect(processingTime).toBeLessThan(15000); // 15초 이내

      // Pro 모드 전용 기능 확인
      await expect(page.locator('[data-testid="sentence-breakdown"]')).toBeVisible();
      await expect(page.locator('[data-testid="confidence-score"]')).toBeVisible();
      await expect(page.locator('[data-testid="detailed-analysis"]')).toBeVisible();

      // 문장별 분석 결과 확인
      const sentenceElements = page.locator('[data-testid="sentence-item"]');
      const sentenceCount = await sentenceElements.count();
      expect(sentenceCount).toBeGreaterThan(0);

      // 각 문장의 AI 확률 확인
      for (let i = 0; i < Math.min(sentenceCount, 3); i++) {
        const sentence = sentenceElements.nth(i);
        const sentenceProbability = sentence.locator('[data-testid="sentence-probability"]');
        await expect(sentenceProbability).toBeVisible();

        const probText = await sentenceProbability.textContent();
        const prob = parseInt(probText?.replace(/[^\d]/g, '') || '0');
        expect(prob).toBeGreaterThanOrEqual(0);
        expect(prob).toBeLessThanOrEqual(100);
      }

      // 전체 확률 검증
      const probabilityElement = page.locator('[data-testid="ai-probability-value"]');
      const probabilityText = await probabilityElement.textContent();
      const probability = parseInt(probabilityText?.replace(/[^\d]/g, '') || '0');

      console.log(`🔄 혼합 콘텐츠 AI 확률: ${probability}%`);

      expect(probability).toBeGreaterThanOrEqual(REAL_TEST_TEXTS.mixed_content.expectedRange.min);
      expect(probability).toBeLessThanOrEqual(REAL_TEST_TEXTS.mixed_content.expectedRange.max);
    });

    test('Pro 모드 시각화 및 인터랙션', async ({ page }) => {
      await page.goto('/');

      const textInput = page.locator('[data-testid="text-input"]');
      await textInput.fill(REAL_TEST_TEXTS.human_written.text);

      await page.locator('[data-testid="mode-pro"]').click();
      await page.locator('[data-testid="analyze-button"]').click();

      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 15000 });

      // 차트 시각화 확인
      const probabilityChart = page.locator('[data-testid="probability-chart"]');
      await expect(probabilityChart).toBeVisible();

      // 차트 호버 인터랙션
      await probabilityChart.hover();
      await expect(page.locator('[data-testid="chart-tooltip"]')).toBeVisible();

      // 문장 하이라이팅 테스트
      const firstSentence = page.locator('[data-testid="sentence-item"]').first();
      await firstSentence.click();

      // 클릭한 문장의 상세 정보 표시
      await expect(page.locator('[data-testid="sentence-detail-modal"]')).toBeVisible();
      await expect(page.locator('[data-testid="sentence-analysis-reason"]')).toBeVisible();

      // 모달 닫기
      await page.locator('[data-testid="close-modal"]').click();
      await expect(page.locator('[data-testid="sentence-detail-modal"]')).not.toBeVisible();
    });
  });

  test.describe('실제 네트워크 조건 테스트', () => {
    test('느린 네트워크 환경 시뮬레이션', async ({ page, context }) => {
      // 느린 네트워크 조건 설정 (3G 수준)
      await context.route('**/*', async (route) => {
        await new Promise(resolve => setTimeout(resolve, 500)); // 500ms 지연
        route.continue();
      });

      await page.goto('/');

      const textInput = page.locator('[data-testid="text-input"]');
      await textInput.fill(REAL_TEST_TEXTS.human_written.text);

      await page.locator('[data-testid="mode-lite"]').click();

      const startTime = Date.now();
      await page.locator('[data-testid="analyze-button"]').click();

      // 로딩 상태 확인
      await expect(page.locator('[data-testid="loading-spinner"]')).toBeVisible();
      await expect(page.locator('[data-testid="analyze-button"]')).toBeDisabled();

      // 느린 네트워크 경고 확인
      await expect(page.locator('[data-testid="slow-network-warning"]')).toBeVisible({ timeout: 3000 });

      // 최종 결과 확인
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 20000 });

      const endTime = Date.now();
      const totalTime = endTime - startTime;

      console.log(`🐌 느린 네트워크 환경 처리 시간: ${totalTime}ms`);
      expect(totalTime).toBeGreaterThan(2000); // 실제로 지연되었는지 확인
    });

    test('동시 다중 요청 처리', async ({ browser }) => {
      // 여러 페이지에서 동시에 요청
      const contexts = await Promise.all([
        browser.newContext(),
        browser.newContext(),
        browser.newContext()
      ]);

      const pages = await Promise.all(contexts.map(context => context.newPage()));

      const requests = pages.map(async (page, index) => {
        await page.goto('/');

        const textInput = page.locator('[data-testid="text-input"]');
        await textInput.fill(Object.values(REAL_TEST_TEXTS)[index].text);

        await page.locator('[data-testid="mode-lite"]').click();

        const startTime = Date.now();
        await page.locator('[data-testid="analyze-button"]').click();

        await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 15000 });

        const endTime = Date.now();
        return endTime - startTime;
      });

      const times = await Promise.all(requests);

      console.log(`🔄 동시 요청 처리 시간:`, times.map(t => `${t}ms`));

      // 모든 요청이 합리적인 시간 내에 완료되었는지 확인
      times.forEach(time => {
        expect(time).toBeLessThan(20000); // 20초 이내
      });

      // 컨텍스트 정리
      await Promise.all(contexts.map(context => context.close()));
    });
  });

  test.describe('실제 에러 시나리오 테스트', () => {
    test('백엔드 서버 다운 상황', async ({ page }) => {
      await page.goto('/');

      // 실제 서버 연결을 차단 (실제 네트워크 에러 시뮬레이션)
      await page.route('**/api/**', route => route.abort('connectionreset'));

      const textInput = page.locator('[data-testid="text-input"]');
      await textInput.fill(REAL_TEST_TEXTS.human_written.text);

      await page.locator('[data-testid="analyze-button"]').click();

      // 실제 네트워크 에러 처리 확인
      await expect(page.locator('[data-testid="network-error"]')).toBeVisible({ timeout: 10000 });
      await expect(page.locator('[data-testid="retry-button"]')).toBeVisible();

      // 에러 상태에서도 UI가 깨지지 않음을 확인
      await expect(page.locator('[data-testid="text-input"]')).toBeVisible();
      await expect(page.locator('[data-testid="analyze-button"]')).toBeEnabled();
    });

    test('대용량 텍스트 실제 처리 한계 테스트', async ({ page }) => {
      await page.goto('/');

      // 실제 8000자 텍스트 생성
      const longText = REAL_TEST_TEXTS.human_written.text.repeat(50).substring(0, 8000);

      const textInput = page.locator('[data-testid="text-input"]');
      await textInput.fill(longText);

      // 문자 수 카운터 확인
      await expect(page.locator('[data-testid="character-count"]')).toContainText('8000');

      await page.locator('[data-testid="mode-pro"]').click();

      const startTime = Date.now();
      await page.locator('[data-testid="analyze-button"]').click();

      // 대용량 텍스트 처리 시간 측정
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 30000 });

      const endTime = Date.now();
      const processingTime = endTime - startTime;

      console.log(`📄 대용량 텍스트 (8000자) 처리 시간: ${processingTime}ms`);

      // 대용량이라도 합리적인 시간 내에 처리되어야 함
      expect(processingTime).toBeLessThan(30000); // 30초 이내

      // 결과 검증
      const probabilityElement = page.locator('[data-testid="ai-probability-value"]');
      await expect(probabilityElement).toBeVisible();

      const probability = parseInt((await probabilityElement.textContent())?.replace(/[^\d]/g, '') || '0');
      expect(probability).toBeGreaterThanOrEqual(0);
      expect(probability).toBeLessThanOrEqual(100);
    });
  });

  test.describe('실제 사용자 플로우 테스트', () => {
    test('완전한 사용자 여정 - 입력부터 결과 공유까지', async ({ page }) => {
      await page.goto('/');

      // 1. 초기 페이지 로딩 확인
      await expect(page.locator('[data-testid="welcome-message"]')).toBeVisible();

      // 2. 텍스트 입력
      const textInput = page.locator('[data-testid="text-input"]');
      await textInput.click();
      await textInput.fill(REAL_TEST_TEXTS.mixed_content.text);

      // 3. 실시간 문자 수 확인
      await expect(page.locator('[data-testid="character-count"]')).toContainText('169');

      // 4. Pro 모드 선택
      await page.locator('[data-testid="mode-pro"]').click();
      await expect(page.locator('[data-testid="mode-description"]')).toContainText('문장별 분석');

      // 5. 분석 실행
      await page.locator('[data-testid="analyze-button"]').click();

      // 6. 로딩 상태 확인
      await expect(page.locator('[data-testid="loading-spinner"]')).toBeVisible();
      await expect(page.locator('[data-testid="progress-bar"]')).toBeVisible();

      // 7. 결과 표시 확인
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 15000 });

      // 8. 결과 상세 확인
      await expect(page.locator('[data-testid="ai-probability-gauge"]')).toBeVisible();
      await expect(page.locator('[data-testid="confidence-level"]')).toBeVisible();
      await expect(page.locator('[data-testid="sentence-breakdown"]')).toBeVisible();

      // 9. 히스토리 저장 확인
      await expect(page.locator('[data-testid="save-to-history"]')).toBeVisible();
      await page.locator('[data-testid="save-to-history"]').click();
      await expect(page.locator('[data-testid="save-success"]')).toBeVisible();

      // 10. 결과 공유 기능
      await page.locator('[data-testid="share-result"]').click();
      await expect(page.locator('[data-testid="share-modal"]')).toBeVisible();

      // 11. 새로운 분석 시작
      await page.locator('[data-testid="new-analysis"]').click();
      await expect(textInput).toHaveValue('');
      await expect(page.locator('[data-testid="analysis-result"]')).not.toBeVisible();
    });

    test('다국어 환경에서의 실제 분석', async ({ page }) => {
      await page.goto('/');

      // 영어 환경 전환
      await page.locator('[data-testid="language-selector"]').click();
      await page.locator('[data-testid="language-en"]').click();

      // 영어 UI 확인
      await expect(page.locator('[data-testid="analyze-button"]')).toContainText('Analyze');

      // 영어 텍스트 분석
      const englishText = "This is a sample text for testing the AI detection system. It should work properly with English content.";

      const textInput = page.locator('[data-testid="text-input"]');
      await textInput.fill(englishText);

      await page.locator('[data-testid="mode-lite"]').click();
      await page.locator('[data-testid="analyze-button"]').click();

      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 10000 });

      // 언어 감지 확인
      await expect(page.locator('[data-testid="detected-language"]')).toContainText('English');

      // 결과 검증
      const probabilityElement = page.locator('[data-testid="ai-probability-value"]');
      await expect(probabilityElement).toBeVisible();

      // 한국어로 재전환
      await page.locator('[data-testid="language-selector"]').click();
      await page.locator('[data-testid="language-ko"]').click();

      await expect(page.locator('[data-testid="analyze-button"]')).toContainText('분석하기');
    });
  });
});

// 실제 백엔드 상태 모니터링 헬퍼
async function verifyBackendHealth(page: Page) {
  const response = await page.request.get('http://localhost:8000/health');
  const data = await response.json();

  console.log('🔍 백엔드 상태:', data);
  return data.status === 'healthy';
}

// 실제 API 응답 시간 측정 헬퍼
async function measureApiResponseTime(page: Page, apiEndpoint: string): Promise<number> {
  const startTime = Date.now();

  const response = await page.request.get(apiEndpoint);

  const endTime = Date.now();
  const responseTime = endTime - startTime;

  console.log(`⏱️ API 응답 시간 (${apiEndpoint}): ${responseTime}ms`);

  return responseTime;
}

// 실제 분석 결과 검증 헬퍼
async function validateAnalysisResult(page: Page) {
  const probability = parseInt((await page.locator('[data-testid="ai-probability-value"]').textContent())?.replace(/[^\d]/g, '') || '0');
  const confidence = parseFloat((await page.locator('[data-testid="confidence-score"]').textContent())?.replace(/[^\d.]/g, '') || '0');

  // 기본 검증
  expect(probability).toBeGreaterThanOrEqual(0);
  expect(probability).toBeLessThanOrEqual(100);
  expect(confidence).toBeGreaterThanOrEqual(0);
  expect(confidence).toBeLessThanOrEqual(1);

  console.log(`📊 분석 결과 - AI 확률: ${probability}%, 신뢰도: ${confidence}`);

  return { probability, confidence };
}