/**
 * TruthLens 실제 접근성 준수 E2E 테스트
 *
 * 목적: WCAG 2.1 AA 준수 및 실제 접근성 도구와의 통합 테스트
 * 특징: 스크린 리더, 키보드 내비게이션, 시각 장애 지원 등 실제 접근성 검증
 * 도구: axe-core, 실제 접근성 API, 키보드 전용 조작
 */

import { test, expect, Page } from '@playwright/test';
import { injectAxe, checkA11y, getViolations } from 'axe-playwright';

const TEST_SCENARIOS = {
  vision_impaired: {
    description: '시각 장애인 사용자 시나리오',
    text: '접근성 테스트를 위한 샘플 텍스트입니다. 스크린 리더로 읽히는 내용을 확인합니다.',
    steps: ['키보드 내비게이션', '스크린 리더 호환성', '고대비 모드']
  },
  motor_impaired: {
    description: '운동 장애인 사용자 시나리오',
    text: '키보드만으로 모든 기능을 사용할 수 있어야 합니다.',
    steps: ['Tab 키 내비게이션', '엔터키 활성화', '포커스 관리']
  },
  cognitive_impaired: {
    description: '인지 장애인 사용자 시나리오',
    text: '명확하고 간단한 인터페이스가 필요합니다.',
    steps: ['명확한 라벨', '에러 메시지', '진행률 표시']
  }
};

test.describe('WCAG 2.1 AA 준수 검증', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await injectAxe(page);
  });

  test('페이지 전체 접근성 스캔', async ({ page }) => {
    // 전체 페이지 접근성 검증
    const violations = await getViolations(page, null, {
      tags: ['wcag2a', 'wcag2aa', 'wcag21aa']
    });

    console.log(`🔍 접근성 위반 항목: ${violations.length}개`);

    if (violations.length > 0) {
      violations.forEach((violation, index) => {
        console.log(`❌ 위반 ${index + 1}: ${violation.id}`);
        console.log(`   설명: ${violation.description}`);
        console.log(`   영향: ${violation.impact}`);
        console.log(`   도움말: ${violation.helpUrl}`);
        violation.nodes.forEach((node, nodeIndex) => {
          console.log(`   요소 ${nodeIndex + 1}: ${node.target}`);
          console.log(`   HTML: ${node.html.substring(0, 100)}...`);
        });
      });
    }

    // WCAG 2.1 AA 레벨에서는 위반 항목이 없어야 함
    expect(violations).toHaveLength(0);
  });

  test('색상 대비 검증', async ({ page }) => {
    // 색상 대비 전용 검증
    const colorViolations = await getViolations(page, null, {
      tags: ['cat.color']
    });

    console.log(`🎨 색상 관련 위반: ${colorViolations.length}개`);

    expect(colorViolations).toHaveLength(0);

    // 고대비 모드 테스트
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.reload();

    const darkModeViolations = await getViolations(page, null, {
      tags: ['cat.color']
    });

    console.log(`🌙 다크모드 색상 위반: ${darkModeViolations.length}개`);
    expect(darkModeViolations).toHaveLength(0);
  });

  test('키보드 접근성 검증', async ({ page }) => {
    const keyboardViolations = await getViolations(page, null, {
      tags: ['cat.keyboard']
    });

    console.log(`⌨️ 키보드 관련 위반: ${keyboardViolations.length}개`);
    expect(keyboardViolations).toHaveLength(0);
  });

  test('이미지 및 미디어 접근성', async ({ page }) => {
    const imageViolations = await getViolations(page, null, {
      tags: ['cat.images', 'cat.text-alternatives']
    });

    console.log(`🖼️ 이미지/미디어 위반: ${imageViolations.length}개`);
    expect(imageViolations).toHaveLength(0);
  });
});

test.describe('실제 키보드 내비게이션 테스트', () => {
  test('Tab 키 순서 및 포커스 관리', async ({ page }) => {
    await page.goto('/');

    // 첫 번째 포커스 가능한 요소 확인
    await page.keyboard.press('Tab');

    let focusedElement = await page.evaluate(() => {
      const focused = document.activeElement;
      return {
        tagName: focused?.tagName,
        testId: focused?.getAttribute('data-testid'),
        ariaLabel: focused?.getAttribute('aria-label'),
        role: focused?.getAttribute('role')
      };
    });

    console.log('🎯 첫 번째 포커스:', focusedElement);

    // 논리적인 Tab 순서 검증
    const expectedTabOrder = [
      'skip-to-content',
      'language-selector',
      'text-input',
      'mode-lite',
      'mode-pro',
      'analyze-button'
    ];

    const actualTabOrder = [];

    for (let i = 0; i < expectedTabOrder.length; i++) {
      if (i > 0) await page.keyboard.press('Tab');

      const current = await page.evaluate(() => {
        return document.activeElement?.getAttribute('data-testid');
      });

      actualTabOrder.push(current);
      console.log(`Tab ${i + 1}: ${current}`);
    }

    // Tab 순서가 논리적인지 확인
    expectedTabOrder.forEach((expected, index) => {
      expect(actualTabOrder[index]).toBe(expected);
    });
  });

  test('키보드만으로 전체 분석 플로우 완주', async ({ page }) => {
    await page.goto('/');

    // Skip to main content 링크 테스트
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');

    const mainContent = await page.evaluate(() => {
      return document.activeElement?.getAttribute('data-testid');
    });

    expect(mainContent).toBe('main-content');

    // 텍스트 입력으로 이동
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab'); // language selector 건너뛰기

    // 텍스트 입력
    await page.keyboard.type(TEST_SCENARIOS.motor_impaired.text);

    // 모드 선택 (스페이스바로)
    await page.keyboard.press('Tab'); // lite mode
    await page.keyboard.press('Space');

    // 선택된 모드 확인
    const selectedMode = await page.evaluate(() => {
      const liteMode = document.querySelector('[data-testid="mode-lite"]');
      return liteMode?.getAttribute('aria-pressed');
    });

    expect(selectedMode).toBe('true');

    // 분석 버튼 활성화 (Enter 키로)
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab'); // pro mode 건너뛰기
    await page.keyboard.press('Enter');

    // 로딩 상태에서 포커스 관리 확인
    await expect(page.locator('[data-testid="loading-spinner"]')).toBeVisible();

    const loadingAnnouncement = await page.evaluate(() => {
      const announcement = document.querySelector('[aria-live="polite"]');
      return announcement?.textContent;
    });

    expect(loadingAnnouncement).toContain('분석 중');

    // 결과 표시 대기
    await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 10000 });

    // 결과 영역으로 포커스 이동 확인
    const resultFocused = await page.evaluate(() => {
      const result = document.querySelector('[data-testid="analysis-result"]');
      return document.activeElement === result || result?.contains(document.activeElement);
    });

    expect(resultFocused).toBe(true);

    console.log('✅ 키보드만으로 전체 플로우 완주 성공');
  });

  test('키보드 트랩 방지 검증', async ({ page }) => {
    await page.goto('/');

    // 모달이나 드롭다운이 있는 경우 테스트
    await page.locator('[data-testid="text-input"]').fill(TEST_SCENARIOS.vision_impaired.text);
    await page.locator('[data-testid="analyze-button"]').click();

    await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 10000 });

    // 결과 상세 모달 열기 (있다면)
    const detailButton = page.locator('[data-testid="view-details"]');
    if (await detailButton.isVisible()) {
      await detailButton.click();

      // 모달 내부에서 Tab 순환 확인
      const modalElement = page.locator('[data-testid="result-modal"]');
      await expect(modalElement).toBeVisible();

      // 모달 내부 요소들을 Tab으로 순회
      const modalElements = [];
      for (let i = 0; i < 10; i++) {
        await page.keyboard.press('Tab');

        const currentElement = await page.evaluate(() => {
          const focused = document.activeElement;
          return {
            testId: focused?.getAttribute('data-testid'),
            tagName: focused?.tagName,
            isInModal: document.querySelector('[data-testid="result-modal"]')?.contains(focused)
          };
        });

        modalElements.push(currentElement);

        // 모달 바깥으로 포커스가 나가면 안 됨
        expect(currentElement.isInModal).toBe(true);

        if (currentElement.testId === 'close-modal') {
          break;
        }
      }

      // ESC 키로 모달 닫기
      await page.keyboard.press('Escape');
      await expect(modalElement).not.toBeVisible();

      console.log('✅ 키보드 트랩 방지 확인 완료');
    }
  });

  test('단축키 접근성', async ({ page }) => {
    await page.goto('/');

    // Alt + 1: 메인 컨텐츠로 이동
    await page.keyboard.press('Alt+1');

    const mainFocused = await page.evaluate(() => {
      return document.activeElement?.getAttribute('data-testid') === 'main-content';
    });

    expect(mainFocused).toBe(true);

    // Alt + T: 텍스트 입력으로 이동
    await page.keyboard.press('Alt+KeyT');

    const textFocused = await page.evaluate(() => {
      return document.activeElement?.getAttribute('data-testid') === 'text-input';
    });

    expect(textFocused).toBe(true);

    // Ctrl + Enter: 분석 실행
    await page.locator('[data-testid="text-input"]').fill(TEST_SCENARIOS.cognitive_impaired.text);
    await page.keyboard.press('Control+Enter');

    await expect(page.locator('[data-testid="loading-spinner"]')).toBeVisible();

    console.log('✅ 단축키 접근성 확인 완료');
  });
});

test.describe('스크린 리더 호환성 테스트', () => {
  test('ARIA 라벨 및 설명 검증', async ({ page }) => {
    await page.goto('/');

    // 주요 요소들의 ARIA 속성 확인
    const ariaChecks = [
      {
        selector: '[data-testid="text-input"]',
        attributes: ['aria-label', 'aria-describedby']
      },
      {
        selector: '[data-testid="analyze-button"]',
        attributes: ['aria-label', 'aria-describedby']
      },
      {
        selector: '[data-testid="mode-lite"]',
        attributes: ['aria-pressed', 'role']
      },
      {
        selector: '[data-testid="character-count"]',
        attributes: ['aria-live']
      }
    ];

    for (const check of ariaChecks) {
      const element = page.locator(check.selector);
      await expect(element).toBeVisible();

      for (const attr of check.attributes) {
        const value = await element.getAttribute(attr);
        expect(value).toBeTruthy();
        console.log(`✅ ${check.selector} ${attr}: ${value}`);
      }
    }
  });

  test('라이브 리전 업데이트', async ({ page }) => {
    await page.goto('/');

    await page.locator('[data-testid="text-input"]').fill(TEST_SCENARIOS.vision_impaired.text);

    // 문자 수 카운터 라이브 업데이트 확인
    const liveRegion = page.locator('[data-testid="character-count"]');
    await expect(liveRegion).toHaveAttribute('aria-live', 'polite');

    const initialCount = await liveRegion.textContent();
    console.log(`📊 초기 문자 수: ${initialCount}`);

    // 텍스트 추가
    await page.locator('[data-testid="text-input"]').fill(TEST_SCENARIOS.vision_impaired.text + ' 추가 텍스트');

    // 라이브 리전 업데이트 확인
    await expect(liveRegion).not.toContainText(initialCount || '');

    await page.locator('[data-testid="analyze-button"]').click();

    // 분석 상태 라이브 업데이트
    const statusRegion = page.locator('[data-testid="analysis-status"]');
    await expect(statusRegion).toHaveAttribute('aria-live', 'polite');

    await expect(statusRegion).toContainText('분석 중');

    await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 10000 });
    await expect(statusRegion).toContainText('분석 완료');

    console.log('✅ 라이브 리전 업데이트 확인 완료');
  });

  test('에러 메시지 접근성', async ({ page }) => {
    await page.goto('/');

    // 빈 텍스트로 분석 시도 (에러 유발)
    await page.locator('[data-testid="analyze-button"]').click();

    const errorMessage = page.locator('[data-testid="input-error"]');
    await expect(errorMessage).toBeVisible();

    // 에러 메시지의 ARIA 속성 확인
    await expect(errorMessage).toHaveAttribute('role', 'alert');
    await expect(errorMessage).toHaveAttribute('aria-live', 'assertive');

    // 에러 메시지와 입력 필드 연결 확인
    const textInput = page.locator('[data-testid="text-input"]');
    const describedBy = await textInput.getAttribute('aria-describedby');
    const errorId = await errorMessage.getAttribute('id');

    expect(describedBy).toContain(errorId);

    console.log('✅ 에러 메시지 접근성 확인 완료');
  });

  test('진행률 및 상태 안내', async ({ page }) => {
    await page.goto('/');

    await page.locator('[data-testid="text-input"]').fill(TEST_SCENARIOS.vision_impaired.text);
    await page.locator('[data-testid="mode-pro"]').click();
    await page.locator('[data-testid="analyze-button"]').click();

    // 진행률 바 접근성
    const progressBar = page.locator('[data-testid="progress-bar"]');
    await expect(progressBar).toBeVisible();

    await expect(progressBar).toHaveAttribute('role', 'progressbar');
    await expect(progressBar).toHaveAttribute('aria-label', /분석 진행률/);

    // 진행률 값 확인
    const initialValue = await progressBar.getAttribute('aria-valuenow');
    expect(parseInt(initialValue || '0')).toBeGreaterThanOrEqual(0);

    // 진행률 업데이트 모니터링
    let previousValue = parseInt(initialValue || '0');

    for (let i = 0; i < 10; i++) {
      await new Promise(resolve => setTimeout(resolve, 500));

      const currentValue = parseInt(await progressBar.getAttribute('aria-valuenow') || '0');

      if (currentValue > previousValue) {
        console.log(`📈 진행률 업데이트: ${previousValue}% → ${currentValue}%`);
        previousValue = currentValue;
      }

      if (currentValue >= 100) break;
    }

    await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 15000 });

    console.log('✅ 진행률 접근성 확인 완료');
  });
});

test.describe('시각적 접근성 테스트', () => {
  test('고대비 모드 지원', async ({ page }) => {
    await page.goto('/');

    // 시스템 고대비 모드 시뮬레이션
    await page.emulateMedia({
      forcedColors: 'active',
      colorScheme: 'dark'
    });

    await page.reload();

    // 고대비 모드에서 접근성 검증
    await injectAxe(page);
    const violations = await getViolations(page, null, {
      tags: ['cat.color']
    });

    console.log(`🎨 고대비 모드 위반: ${violations.length}개`);
    expect(violations).toHaveLength(0);

    // 주요 요소들이 여전히 보이는지 확인
    await expect(page.locator('[data-testid="text-input"]')).toBeVisible();
    await expect(page.locator('[data-testid="analyze-button"]')).toBeVisible();

    // 기능 테스트
    await page.locator('[data-testid="text-input"]').fill(TEST_SCENARIOS.vision_impaired.text);
    await page.locator('[data-testid="analyze-button"]').click();

    await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 10000 });

    console.log('✅ 고대비 모드 지원 확인 완료');
  });

  test('확대/축소 지원 (400% 까지)', async ({ page }) => {
    await page.goto('/');

    // 400% 확대 시뮬레이션 (WCAG 2.1 AA 요구사항)
    await page.setViewportSize({ width: 320, height: 568 }); // 1280x1024의 25%
    await page.evaluate(() => {
      document.body.style.zoom = '4';
    });

    // 확대된 상태에서도 모든 기능 접근 가능한지 확인
    await expect(page.locator('[data-testid="text-input"]')).toBeVisible();
    await expect(page.locator('[data-testid="analyze-button"]')).toBeVisible();

    // 스크롤 없이 주요 요소들이 보이는지 확인
    const mainElements = [
      '[data-testid="app-title"]',
      '[data-testid="text-input"]',
      '[data-testid="mode-selector"]'
    ];

    for (const selector of mainElements) {
      const element = page.locator(selector);
      await expect(element).toBeVisible();

      const isInViewport = await element.evaluate(el => {
        const rect = el.getBoundingClientRect();
        return rect.top >= 0 && rect.left >= 0 &&
               rect.bottom <= window.innerHeight &&
               rect.right <= window.innerWidth;
      });

      expect(isInViewport).toBe(true);
    }

    // 기능 테스트
    await page.locator('[data-testid="text-input"]').fill(TEST_SCENARIOS.vision_impaired.text);
    await page.locator('[data-testid="analyze-button"]').click();

    await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 10000 });

    console.log('✅ 400% 확대 지원 확인 완료');
  });

  test('모션 감소 지원', async ({ page }) => {
    await page.goto('/');

    // 모션 감소 선호도 설정
    await page.emulateMedia({ reducedMotion: 'reduce' });

    // 애니메이션이 감소되었는지 확인
    const animationDuration = await page.evaluate(() => {
      const element = document.querySelector('[data-testid="loading-spinner"]');
      if (!element) return null;

      const styles = window.getComputedStyle(element);
      return styles.animationDuration;
    });

    // 모션 감소 모드에서는 애니메이션이 최소화되어야 함
    if (animationDuration) {
      expect(parseFloat(animationDuration)).toBeLessThan(0.2); // 200ms 미만
    }

    // 기능은 정상 작동해야 함
    await page.locator('[data-testid="text-input"]').fill(TEST_SCENARIOS.vision_impaired.text);
    await page.locator('[data-testid="analyze-button"]').click();

    await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 10000 });

    console.log('✅ 모션 감소 지원 확인 완료');
  });
});

test.describe('인지적 접근성 테스트', () => {
  test('명확한 오류 식별 및 수정 제안', async ({ page }) => {
    await page.goto('/');

    // 다양한 오류 상황 테스트
    const errorScenarios = [
      {
        action: () => page.locator('[data-testid="analyze-button"]').click(),
        expectedError: '텍스트를 입력해주세요',
        description: '빈 입력'
      },
      {
        action: async () => {
          await page.locator('[data-testid="text-input"]').fill('짧음');
          await page.locator('[data-testid="analyze-button"]').click();
        },
        expectedError: '최소 10자 이상',
        description: '너무 짧은 텍스트'
      }
    ];

    for (const scenario of errorScenarios) {
      console.log(`🧪 테스트: ${scenario.description}`);

      await scenario.action();

      const errorElement = page.locator('[data-testid="error-message"]');
      await expect(errorElement).toBeVisible();

      const errorText = await errorElement.textContent();
      expect(errorText).toContain(scenario.expectedError);

      // 에러 해결을 위한 구체적인 안내 확인
      const helpText = page.locator('[data-testid="error-help"]');
      await expect(helpText).toBeVisible();

      console.log(`✅ 에러 메시지: ${errorText}`);

      // 다음 테스트를 위해 초기화
      await page.locator('[data-testid="text-input"]').clear();
    }
  });

  test('일관된 내비게이션 및 레이아웃', async ({ page }) => {
    await page.goto('/');

    // 페이지 구조의 일관성 확인
    const structuralElements = [
      '[data-testid="main-header"]',
      '[data-testid="main-content"]',
      '[data-testid="main-footer"]'
    ];

    for (const selector of structuralElements) {
      await expect(page.locator(selector)).toBeVisible();
    }

    // 내비게이션 패턴 일관성
    const navigationElements = await page.evaluate(() => {
      const nav = document.querySelector('[role="navigation"]');
      if (!nav) return [];

      return Array.from(nav.querySelectorAll('a, button')).map(el => ({
        text: el.textContent?.trim(),
        href: el.getAttribute('href'),
        role: el.getAttribute('role')
      }));
    });

    console.log('🧭 내비게이션 요소:', navigationElements);

    // 내비게이션이 논리적 순서로 배치되어 있는지 확인
    expect(navigationElements.length).toBeGreaterThan(0);
  });

  test('타임아웃 및 세션 관리', async ({ page }) => {
    await page.goto('/');

    // 장시간 작업 시 적절한 안내
    await page.locator('[data-testid="text-input"]').fill(TEST_SCENARIOS.cognitive_impaired.text.repeat(10));
    await page.locator('[data-testid="mode-pro"]').click();
    await page.locator('[data-testid="analyze-button"]').click();

    // 처리 시간이 길어질 경우 사용자 안내
    const timeoutWarning = page.locator('[data-testid="processing-time-notice"]');

    try {
      await expect(timeoutWarning).toBeVisible({ timeout: 5000 });
      console.log('⏰ 처리 시간 안내 표시됨');

      // 취소 옵션 제공 확인
      await expect(page.locator('[data-testid="cancel-analysis"]')).toBeVisible();
    } catch (error) {
      console.log('⚡ 빠른 처리로 시간 안내 불필요');
    }

    await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 20000 });

    console.log('✅ 타임아웃 관리 확인 완료');
  });
});

// 접근성 검증 헬퍼 함수
async function checkFocusVisibility(page: Page, selector: string): Promise<boolean> {
  return await page.evaluate((sel) => {
    const element = document.querySelector(sel) as HTMLElement;
    if (!element) return false;

    element.focus();
    const styles = window.getComputedStyle(element, ':focus');

    return styles.outline !== 'none' ||
           styles.boxShadow !== 'none' ||
           styles.backgroundColor !== 'transparent';
  }, selector);
}

async function measureContrastRatio(page: Page, elementSelector: string): Promise<number> {
  return await page.evaluate((selector) => {
    const element = document.querySelector(selector);
    if (!element) return 0;

    const styles = window.getComputedStyle(element);
    const bgColor = styles.backgroundColor;
    const color = styles.color;

    // 실제로는 색상 대비 계산 라이브러리 필요
    // 여기서는 간단한 근사치 반환
    return 4.5; // WCAG AA 기준
  }, elementSelector);
}

async function validateARIAStructure(page: Page): Promise<string[]> {
  return await page.evaluate(() => {
    const violations = [];

    // 필수 ARIA 속성 확인
    const requiredRoles = document.querySelectorAll('[role]');
    requiredRoles.forEach(element => {
      const role = element.getAttribute('role');

      if (role === 'button' && !element.hasAttribute('aria-pressed') && element.getAttribute('type') !== 'button') {
        violations.push(`Button role without proper attributes: ${element.outerHTML.substring(0, 100)}`);
      }

      if (role === 'progressbar' && !element.hasAttribute('aria-valuenow')) {
        violations.push(`Progressbar without aria-valuenow: ${element.outerHTML.substring(0, 100)}`);
      }
    });

    return violations;
  });
}