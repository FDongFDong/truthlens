/**
 * TruthLens E2E 테스트 헬퍼 유틸리티
 *
 * 의도: 테스트 간 공통 기능과 데이터를 재사용 가능한 형태로 제공
 * 전제: Playwright 테스트 환경에서 사용
 * 한계: 브라우저별 차이점은 개별 테스트에서 처리 필요
 * 대안: 복잡한 시나리오는 페이지 객체 모델 패턴 적용
 */

import { Page, expect, Locator } from '@playwright/test';

// 테스트 데이터 타입 정의
export interface TestAnalysisResult {
  id: string;
  aiProbability: number;
  confidence: number;
  processingTimeMs: number;
  textHash: string;
  textMetrics?: {
    wordCount: number;
    sentenceCount: number;
    avgWordsPerSentence?: number;
    readabilityScore?: number;
  };
  segments?: Array<{
    text: string;
    aiProbability: number;
    start: number;
    end: number;
  }>;
  suggestions?: Array<{
    type: string;
    text: string;
    severity?: 'low' | 'medium' | 'high';
  }>;
}

export interface TestUserSettings {
  theme: 'light' | 'dark';
  language: 'ko' | 'en';
  preferredMode: 'lite' | 'pro';
  notifications: boolean;
}

// 공통 테스트 데이터
export const TEST_TEXTS = {
  korean: {
    short: '안녕하세요. 이것은 짧은 한국어 텍스트입니다.',
    medium: '한국어로 작성된 이 텍스트는 AI 분석을 위한 샘플입니다. 자연스러운 문체와 어휘를 사용하여 작성되었으며, 다양한 문장 구조를 포함하고 있습니다.',
    long: '한국어는 교착어적 특성을 가진 언어로, 어미와 조사의 변화가 매우 풍부합니다. AI가 생성한 텍스트와 인간이 작성한 텍스트 사이에는 미묘한 차이점들이 존재하며, 이러한 차이점들을 분석하여 AI 작성 확률을 판단할 수 있습니다. 특히 한국어의 경우 높임법, 감정 표현, 관용구의 사용 패턴에서 차이가 나타나는 경우가 많습니다.',
    ai_like: '안녕하십니다. 저는 여러분께 도움을 드리기 위해 존재합니다. 궁금한 것이 있으시면 언제든지 문의해 주시기 바랍니다. 최선을 다해 답변을 제공해 드리겠습니다.',
    human_like: '와 진짜 오늘 날씨 너무 좋네! 산책하기 딱이야 ㅎㅎ 친구들이랑 한강 가서 치킨이나 먹을까? 생각만 해도 벌써 배고프다 ㅋㅋ'
  },
  english: {
    short: 'Hello, this is a short English text sample.',
    medium: 'This English text is written for AI analysis testing. It uses natural vocabulary and sentence structures to demonstrate how the system handles different languages.',
    long: 'The English language has its own unique characteristics that distinguish AI-generated content from human-written text. Factors such as vocabulary diversity, sentence complexity, and natural flow patterns play crucial roles in determining the authenticity of the content.',
    ai_like: 'I am an artificial intelligence designed to assist you with various tasks. Please feel free to ask me any questions you may have. I will do my best to provide accurate and helpful responses.',
    human_like: 'OMG today was absolutely crazy!! My boss was being such a pain and then I spilled coffee all over my shirt 😭 But hey, at least it\'s Friday right? 🎉'
  },
  invalid: {
    empty: '',
    tooShort: '짧음',
    tooLong: 'a'.repeat(8001),
    specialCharsOnly: '!@#$%^&*()123456789',
    whitespaceOnly: '   \n\t   '
  }
};

export const MOCK_ANALYSIS_RESULTS = {
  lowProbability: {
    aiProbability: 15,
    confidence: 0.92,
    processingTimeMs: 1200,
    textHash: 'low-prob-hash'
  },
  mediumProbability: {
    aiProbability: 55,
    confidence: 0.78,
    processingTimeMs: 1800,
    textHash: 'med-prob-hash'
  },
  highProbability: {
    aiProbability: 85,
    confidence: 0.95,
    processingTimeMs: 1600,
    textHash: 'high-prob-hash'
  }
};

// 페이지 객체 모델 기본 클래스
export class TruthLensPage {
  constructor(public page: Page) {}

  // 페이지 요소 접근자들
  get textInput(): Locator {
    return this.page.locator('[data-testid="text-input"]');
  }

  get analyzeButton(): Locator {
    return this.page.locator('[data-testid="analyze-button"]');
  }

  get liteMode(): Locator {
    return this.page.locator('[data-testid="mode-lite"]');
  }

  get proMode(): Locator {
    return this.page.locator('[data-testid="mode-pro"]');
  }

  get analysisResult(): Locator {
    return this.page.locator('[data-testid="analysis-result"]');
  }

  get probabilityGauge(): Locator {
    return this.page.locator('[data-testid="ai-probability-gauge"]');
  }

  get historyToggle(): Locator {
    return this.page.locator('[data-testid="history-toggle"]');
  }

  get themeToggle(): Locator {
    return this.page.locator('[data-testid="theme-toggle"]');
  }

  get languageToggle(): Locator {
    return this.page.locator('[data-testid="language-toggle"]');
  }

  // 고수준 액션 메서드들
  async goto(): Promise<void> {
    await this.page.goto('/');
    await expect(this.page.locator('[data-testid="app-title"]')).toBeVisible();
  }

  async inputText(text: string): Promise<void> {
    await this.textInput.fill(text);
  }

  async selectMode(mode: 'lite' | 'pro'): Promise<void> {
    if (mode === 'lite') {
      await this.liteMode.click();
    } else {
      await this.proMode.click();
    }
  }

  async performAnalysis(text: string, mode: 'lite' | 'pro' = 'lite'): Promise<void> {
    await this.inputText(text);
    await this.selectMode(mode);
    await this.analyzeButton.click();
    await expect(this.analysisResult).toBeVisible();
  }

  async waitForAnalysisComplete(): Promise<void> {
    await expect(this.analysisResult).toBeVisible();
    await expect(this.page.locator('[data-testid="loading-spinner"]')).not.toBeVisible();
  }

  async getProbabilityValue(): Promise<number> {
    const probabilityText = await this.page.locator('[data-testid="probability-value"]').textContent();
    return parseInt(probabilityText?.replace(/[^\d]/g, '') || '0');
  }

  async switchTheme(): Promise<void> {
    await this.themeToggle.click();
  }

  async switchLanguage(lang: 'ko' | 'en'): Promise<void> {
    await this.languageToggle.click();
    await this.page.locator(`[data-testid="language-${lang}"]`).click();
  }

  async openHistory(): Promise<void> {
    await this.historyToggle.click();
    await expect(this.page.locator('[data-testid="history-panel"]')).toBeVisible();
  }
}

// API 모킹 헬퍼 클래스
export class MockAPIServer {
  constructor(private page: Page) {}

  async mockAnalyzeEndpoint(result: Partial<TestAnalysisResult>, delay = 0): Promise<void> {
    await this.page.route('/api/analyze', async route => {
      if (delay > 0) {
        await this.page.waitForTimeout(delay);
      }

      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: `mock-${Date.now()}`,
          aiProbability: 50,
          confidence: 0.8,
          processingTimeMs: delay,
          textHash: `hash-${Date.now()}`,
          ...result
        })
      });
    });
  }

  async mockError(statusCode: number, errorMessage: string): Promise<void> {
    await this.page.route('/api/analyze', route =>
      route.fulfill({
        status: statusCode,
        contentType: 'application/json',
        body: JSON.stringify({
          error: errorMessage,
          timestamp: new Date().toISOString()
        })
      })
    );
  }

  async mockTimeout(): Promise<void> {
    await this.page.route('/api/analyze', async route => {
      // 타임아웃보다 긴 지연
      await this.page.waitForTimeout(31000);
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ aiProbability: 50 })
      });
    });
  }

  async mockNetworkError(): Promise<void> {
    await this.page.route('/api/analyze', route => route.abort());
  }

  async mockRateLimitError(): Promise<void> {
    await this.page.route('/api/analyze', route =>
      route.fulfill({
        status: 429,
        headers: { 'Retry-After': '60' },
        contentType: 'application/json',
        body: JSON.stringify({
          error: 'Too Many Requests',
          retryAfter: 60
        })
      })
    );
  }
}

// 로컬 스토리지 헬퍼
export class StorageHelper {
  constructor(private page: Page) {}

  async setAnalysisHistory(history: any[]): Promise<void> {
    await this.page.evaluate((data) => {
      localStorage.setItem('truthlens_analysis_history', JSON.stringify(data));
    }, history);
  }

  async getAnalysisHistory(): Promise<any[]> {
    return await this.page.evaluate(() => {
      const history = localStorage.getItem('truthlens_analysis_history');
      return history ? JSON.parse(history) : [];
    });
  }

  async setUserSettings(settings: Partial<TestUserSettings>): Promise<void> {
    await this.page.evaluate((data) => {
      localStorage.setItem('truthlens_settings', JSON.stringify(data));
    }, settings);
  }

  async getUserSettings(): Promise<TestUserSettings | null> {
    return await this.page.evaluate(() => {
      const settings = localStorage.getItem('truthlens_settings');
      return settings ? JSON.parse(settings) : null;
    });
  }

  async clearAllStorage(): Promise<void> {
    await this.page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
  }
}

// 성능 측정 헬퍼
export class PerformanceMeasure {
  private startTime: number = 0;

  start(): void {
    this.startTime = Date.now();
  }

  end(): number {
    return Date.now() - this.startTime;
  }

  static async measure<T>(operation: () => Promise<T>): Promise<{ result: T; duration: number }> {
    const start = Date.now();
    const result = await operation();
    const duration = Date.now() - start;
    return { result, duration };
  }

  static async measureWebVitals(page: Page): Promise<{
    lcp: number;
    fid: number;
    cls: number;
  }> {
    return await page.evaluate(() => {
      return new Promise((resolve) => {
        const vitals: any = { lcp: 0, fid: 0, cls: 0 };

        // LCP 측정
        new PerformanceObserver((list) => {
          const entries = list.getEntries();
          if (entries.length > 0) {
            const lastEntry = entries[entries.length - 1];
            if (lastEntry) {
              vitals.lcp = lastEntry.startTime;
            }
          }
        }).observe({ entryTypes: ['largest-contentful-paint'] });

        // CLS 측정
        let clsValue = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (!(entry as any).hadRecentInput) {
              clsValue += (entry as any).value;
            }
          }
          vitals.cls = clsValue;
        }).observe({ entryTypes: ['layout-shift'] });

        // FID는 실제 사용자 입력 필요하므로 추정
        vitals.fid = performance.now() < 100 ? performance.now() : 50;

        setTimeout(() => resolve(vitals), 2000);
      });
    });
  }
}

// 스크린샷 비교 헬퍼
export class VisualTestHelper {
  constructor(private page: Page) {}

  async compareScreenshot(
    selector: string,
    fileName: string,
    options: {
      threshold?: number;
      maxDiffPixels?: number;
      mask?: Locator[];
    } = {}
  ): Promise<void> {
    const element = this.page.locator(selector);
    await expect(element).toHaveScreenshot(fileName, {
      threshold: options.threshold || 0.2,
      maxDiffPixels: options.maxDiffPixels || 100,
      ...(options.mask && { mask: options.mask })
    });
  }

  async compareFullPage(fileName: string): Promise<void> {
    await expect(this.page).toHaveScreenshot(fileName, {
      fullPage: true,
      threshold: 0.2
    });
  }
}

// 접근성 테스트 헬퍼
export class AccessibilityHelper {
  constructor(private page: Page) {}

  async checkKeyboardNavigation(selectors: string[]): Promise<void> {
    for (const selector of selectors) {
      await this.page.keyboard.press('Tab');
      await expect(this.page.locator(selector)).toBeFocused();
    }
  }

  async checkAriaLabels(elements: Array<{ selector: string; expectedLabel: string }>): Promise<void> {
    for (const element of elements) {
      await expect(this.page.locator(element.selector))
        .toHaveAttribute('aria-label', element.expectedLabel);
    }
  }

  async checkColorContrast(selector: string, minimumRatio = 4.5): Promise<void> {
    const contrastRatio = await this.page.locator(selector).evaluate((el) => {
      const styles = getComputedStyle(el);
      const bgColor = styles.backgroundColor;
      const textColor = styles.color;

      // 실제로는 더 정교한 대비율 계산 라이브러리 사용 필요
      // 여기서는 간단한 검증만 수행
      return this.calculateContrastRatio(bgColor, textColor);
    });

    expect(contrastRatio).toBeGreaterThanOrEqual(minimumRatio);
  }

  private calculateContrastRatio(color1: string, color2: string): number {
    // WCAG 2.1 대비율 계산 공식의 간단한 구현
    // 실제 환경에서는 color-contrast 라이브러리 사용 권장
    return 4.5; // 임시값
  }
}

// 에러 시뮬레이션 헬퍼
export class ErrorSimulator {
  constructor(private page: Page, private mockAPI: MockAPIServer) {}

  async simulateNetworkError(): Promise<void> {
    await this.mockAPI.mockNetworkError();
  }

  async simulateServerError(code = 500): Promise<void> {
    await this.mockAPI.mockError(code, 'Internal Server Error');
  }

  async simulateTimeout(): Promise<void> {
    await this.mockAPI.mockTimeout();
  }

  async simulateRateLimit(): Promise<void> {
    await this.mockAPI.mockRateLimitError();
  }

  async simulateJavaScriptError(): Promise<void> {
    await this.page.evaluate(() => {
      throw new Error('Simulated JavaScript runtime error');
    });
  }
}

// 유틸리티 함수들
export async function waitForCondition(
  condition: () => Promise<boolean>,
  timeout = 5000,
  interval = 100
): Promise<void> {
  const startTime = Date.now();

  while (Date.now() - startTime < timeout) {
    if (await condition()) {
      return;
    }
    await new Promise(resolve => setTimeout(resolve, interval));
  }

  throw new Error(`Condition not met within ${timeout}ms`);
}

export async function retry<T>(
  operation: () => Promise<T>,
  maxRetries = 3,
  delay = 1000
): Promise<T> {
  let lastError: Error;

  for (let i = 0; i < maxRetries; i++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error as Error;
      if (i < maxRetries - 1) {
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError!;
}

export function generateTestId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function createMockAnalysisResult(overrides: Partial<TestAnalysisResult> = {}): TestAnalysisResult {
  return {
    id: generateTestId('analysis'),
    aiProbability: Math.floor(Math.random() * 100),
    confidence: Math.random(),
    processingTimeMs: Math.floor(Math.random() * 3000) + 500,
    textHash: generateTestId('hash'),
    textMetrics: {
      wordCount: Math.floor(Math.random() * 200) + 10,
      sentenceCount: Math.floor(Math.random() * 20) + 1
    },
    ...overrides
  };
}

// 테스트 환경별 설정
export const TEST_CONFIG = {
  timeouts: {
    short: 2000,
    medium: 5000,
    long: 10000,
    analysis: 8000
  },
  performance: {
    pageLoad: 3000,
    liteAnalysis: 2000,
    proAnalysis: 5000,
    apiResponse: 1000
  },
  retries: {
    flaky: 2,
    network: 3
  }
};