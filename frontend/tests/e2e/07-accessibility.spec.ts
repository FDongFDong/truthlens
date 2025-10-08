/**
 * TruthLens E2E 테스트: 접근성
 *
 * 의도: WCAG 2.1 AA 기준 접근성 준수 검증
 * 전제: 모든 사용자가 애플리케이션을 사용할 수 있어야 함
 * 한계: 자동화된 도구로는 완전한 접근성 검증 불가
 * 대안: 수동 접근성 검사 및 실제 사용자 테스트 병행
 */

import { test, expect, Page } from '@playwright/test';
import { AccessibilityHelper, TruthLensPage } from './utils/test-helpers';

test.describe('접근성 테스트', () => {
  let truthLensPage: TruthLensPage;
  let accessibilityHelper: AccessibilityHelper;

  test.beforeEach(async ({ page }) => {
    truthLensPage = new TruthLensPage(page);
    accessibilityHelper = new AccessibilityHelper(page);

    await truthLensPage.goto();
  });

  test.describe('키보드 네비게이션', () => {
    test('Tab 키로 전체 인터페이스 탐색', async ({ page }) => {
      // 예상 포커스 순서 정의
      const expectedFocusOrder = [
        '[data-testid="skip-to-main"]',
        '[data-testid="language-toggle"]',
        '[data-testid="theme-toggle"]',
        '[data-testid="text-input"]',
        '[data-testid="character-counter"]',
        '[data-testid="mode-lite"]',
        '[data-testid="mode-pro"]',
        '[data-testid="analyze-button"]',
        '[data-testid="history-toggle"]',
        '[data-testid="settings-menu"]'
      ];

      // 키보드 네비게이션 테스트
      await accessibilityHelper.checkKeyboardNavigation(expectedFocusOrder);

      // 페이지 시작으로 다시 돌아가기
      await page.keyboard.press('Shift+Tab');
      await expect(page.locator(expectedFocusOrder[0])).toBeFocused();
    });

    test('Skip to main content 기능', async ({ page }) => {
      // When: Skip link 클릭
      await page.keyboard.press('Tab'); // Skip link로 이동
      await expect(page.locator('[data-testid="skip-to-main"]')).toBeFocused();
      await page.keyboard.press('Enter');

      // Then: 메인 콘텐츠 영역으로 포커스 이동
      await expect(page.locator('main')).toBeFocused();
    });

    test('모달 창에서의 키보드 트랩', async ({ page }) => {
      // Given: 설정 모달 열기
      await page.locator('[data-testid="settings-menu"]').click();
      await expect(page.locator('[data-testid="settings-modal"]')).toBeVisible();

      // When: Tab으로 모달 내 요소들 탐색
      await page.keyboard.press('Tab'); // 첫 번째 설정 옵션
      await page.keyboard.press('Tab'); // 두 번째 설정 옵션
      await page.keyboard.press('Tab'); // 닫기 버튼

      // Tab을 한 번 더 누르면 모달 내 첫 번째 요소로 다시 이동
      await page.keyboard.press('Tab');
      await expect(page.locator('[data-testid="theme-setting"]')).toBeFocused();

      // ESC로 모달 닫기
      await page.keyboard.press('Escape');
      await expect(page.locator('[data-testid="settings-modal"]')).not.toBeVisible();
    });

    test('드롭다운 메뉴 키보드 조작', async ({ page }) => {
      // Given: 언어 선택 드롭다운 포커스
      await page.locator('[data-testid="language-toggle"]').focus();

      // When: Enter로 드롭다운 열기
      await page.keyboard.press('Enter');
      await expect(page.locator('[data-testid="language-dropdown"]')).toBeVisible();

      // 화살표 키로 옵션 선택
      await page.keyboard.press('ArrowDown');
      await expect(page.locator('[data-testid="language-en"]')).toBeFocused();

      await page.keyboard.press('ArrowUp');
      await expect(page.locator('[data-testid="language-ko"]')).toBeFocused();

      // Enter로 선택 확정
      await page.keyboard.press('Enter');
      await expect(page.locator('[data-testid="language-dropdown"]')).not.toBeVisible();
    });

    test('폼 요소 키보드 접근', async ({ page }) => {
      // Given: 텍스트 입력 영역 포커스
      await truthLensPage.textInput.focus();

      // When: 텍스트 입력
      await page.keyboard.type('키보드 접근성 테스트용 텍스트');

      // Tab으로 분석 모드 선택
      await page.keyboard.press('Tab'); // character counter 건너뛰기
      await page.keyboard.press('Tab'); // Lite 모드로 이동
      await page.keyboard.press('Space'); // 선택

      // Tab으로 분석 버튼으로 이동
      await page.keyboard.press('Tab'); // Pro 모드 건너뛰기
      await page.keyboard.press('Tab'); // 분석 버튼으로 이동

      // Enter로 분석 실행
      await page.keyboard.press('Enter');

      // Then: 분석이 정상 실행됨
      await expect(page.locator('[data-testid="loading-spinner"]')).toBeVisible();
    });
  });

  test.describe('스크린 리더 지원', () => {
    test('ARIA 레이블 및 설명', async ({ page }) => {
      const ariaElements = [
        {
          selector: '[data-testid="text-input"]',
          expectedLabel: '분석할 텍스트를 입력하세요'
        },
        {
          selector: '[data-testid="analyze-button"]',
          expectedLabel: '텍스트 분석 시작'
        },
        {
          selector: '[data-testid="mode-lite"]',
          expectedLabel: '라이트 모드 (빠른 분석)'
        },
        {
          selector: '[data-testid="mode-pro"]',
          expectedLabel: '프로 모드 (상세 분석)'
        },
        {
          selector: '[data-testid="history-toggle"]',
          expectedLabel: '분석 히스토리 보기'
        }
      ];

      await accessibilityHelper.checkAriaLabels(ariaElements);
    });

    test('랜드마크 역할 정의', async ({ page }) => {
      // 주요 랜드마크 확인
      await expect(page.locator('header')).toHaveAttribute('role', 'banner');
      await expect(page.locator('main')).toHaveAttribute('role', 'main');
      await expect(page.locator('nav')).toHaveAttribute('role', 'navigation');
      await expect(page.locator('aside')).toHaveAttribute('role', 'complementary');

      // 스크린 리더를 위한 영역 제목
      await expect(page.locator('[data-testid="main-heading"]')).toHaveAttribute('id', 'main-content');
    });

    test('폼 레이블과 입력 필드 연결', async ({ page }) => {
      // 텍스트 입력 필드와 레이블 연결
      const textInput = page.locator('[data-testid="text-input"]');
      const labelId = await textInput.getAttribute('aria-labelledby');
      expect(labelId).toBeTruthy();

      const label = page.locator(`#${labelId}`);
      await expect(label).toBeVisible();
      await expect(label).toContainText('텍스트 입력');

      // 에러 메시지와 입력 필드 연결
      await truthLensPage.analyzeButton.click(); // 빈 텍스트로 에러 발생
      const errorMessage = page.locator('[data-testid="input-error-message"]');
      await expect(errorMessage).toBeVisible();

      const describedBy = await textInput.getAttribute('aria-describedby');
      expect(describedBy).toContain('input-error-message');
    });

    test('동적 콘텐츠 알림', async ({ page }) => {
      // Given: 분석 실행
      await truthLensPage.inputText('동적 콘텐츠 알림 테스트');

      // Mock API 응답
      await page.route('/api/analyze', route =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            aiProbability: 65,
            confidence: 0.8
          })
        })
      );

      await truthLensPage.analyzeButton.click();

      // When: 분석 결과 표시
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();

      // Then: 결과가 스크린 리더에 알림됨
      const resultRegion = page.locator('[data-testid="analysis-result"]');
      await expect(resultRegion).toHaveAttribute('aria-live', 'polite');
      await expect(resultRegion).toHaveAttribute('role', 'status');
    });

    test('제목 계층 구조', async ({ page }) => {
      // h1은 하나만 존재
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('h1')).toContainText('TruthLens');

      // 제목 계층 순서 확인
      const headings = await page.locator('h1, h2, h3, h4, h5, h6').all();
      let currentLevel = 0;

      for (const heading of headings) {
        const tagName = await heading.evaluate(el => el.tagName.toLowerCase());
        const level = parseInt(tagName.charAt(1));

        if (currentLevel === 0) {
          expect(level).toBe(1); // 첫 번째는 h1이어야 함
        } else {
          expect(level).toBeLessThanOrEqual(currentLevel + 1); // 레벨 건너뛰기 없음
        }

        currentLevel = level;
      }
    });
  });

  test.describe('색상 및 대비', () => {
    test('텍스트 대비율 검사', async ({ page }) => {
      const elementsToCheck = [
        '[data-testid="app-title"]',
        '[data-testid="analyze-button"]',
        '[data-testid="text-input"]',
        '[data-testid="mode-lite"]',
        '[data-testid="mode-pro"]'
      ];

      for (const selector of elementsToCheck) {
        await accessibilityHelper.checkColorContrast(selector, 4.5); // AA 기준
      }
    });

    test('다크 테마에서의 대비율', async ({ page }) => {
      // Given: 다크 테마 활성화
      await truthLensPage.switchTheme();
      await expect(page.locator('body')).toHaveClass(/dark/);

      // When & Then: 다크 테마에서도 충분한 대비율
      const elementsToCheck = [
        '[data-testid="app-title"]',
        '[data-testid="analyze-button"]',
        '[data-testid="text-input"]'
      ];

      for (const selector of elementsToCheck) {
        await accessibilityHelper.checkColorContrast(selector, 4.5);
      }
    });

    test('고대비 모드 지원', async ({ page, context }) => {
      // Given: 고대비 모드 시뮬레이션
      await context.emulateMedia({ forcedColors: 'active' });

      // When: 페이지 새로고침으로 고대비 모드 적용
      await page.reload();

      // Then: 시스템 색상 사용 확인
      const button = page.locator('[data-testid="analyze-button"]');
      const buttonColor = await button.evaluate(el => {
        const styles = getComputedStyle(el);
        return styles.color;
      });

      // 고대비 모드에서는 시스템 색상 사용
      expect(['ButtonText', 'CanvasText', 'WindowText']).toContain(buttonColor);
    });

    test('색상에만 의존하지 않는 정보 전달', async ({ page }) => {
      // Given: 분석 결과 표시
      await truthLensPage.inputText('색상 정보 전달 테스트');

      await page.route('/api/analyze', route =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            aiProbability: 85,
            confidence: 0.9
          })
        })
      );

      await truthLensPage.performAnalysis('색상 정보 전달 테스트');

      // When: 결과 확인
      const probabilityIndicator = page.locator('[data-testid="probability-indicator"]');
      await expect(probabilityIndicator).toBeVisible();

      // Then: 색상 외에도 텍스트나 아이콘으로 정보 전달
      await expect(probabilityIndicator).toHaveAttribute('aria-label', /높은 AI 확률/);
      await expect(page.locator('[data-testid="warning-icon"]')).toBeVisible();
      await expect(page.locator('[data-testid="probability-text"]')).toContainText('85%');
    });
  });

  test.describe('운동성 장애 고려', () => {
    test('충분한 클릭 영역 크기', async ({ page }) => {
      const interactiveElements = [
        '[data-testid="analyze-button"]',
        '[data-testid="mode-lite"]',
        '[data-testid="mode-pro"]',
        '[data-testid="theme-toggle"]',
        '[data-testid="language-toggle"]'
      ];

      for (const selector of interactiveElements) {
        const element = page.locator(selector);
        const boundingBox = await element.boundingBox();

        expect(boundingBox?.width).toBeGreaterThanOrEqual(44); // 최소 44px
        expect(boundingBox?.height).toBeGreaterThanOrEqual(44); // 최소 44px
      }
    });

    test('마우스 호버 상태의 키보드 대안', async ({ page }) => {
      // Given: 툴팁을 표시하는 요소
      const helpIcon = page.locator('[data-testid="help-icon"]');

      // When: 키보드로 포커스
      await helpIcon.focus();

      // Then: 툴팁이 호버 상태와 동일하게 표시
      await expect(page.locator('[data-testid="help-tooltip"]')).toBeVisible();
    });

    test('드래그 앤 드롭의 키보드 대안', async ({ page }) => {
      // 파일 업로드가 있는 경우의 키보드 접근성 테스트
      // (현재는 텍스트 입력만 있으므로 향후 파일 업로드 기능 추가 시)

      const fileInput = page.locator('[data-testid="file-upload"]');
      if (await fileInput.count() > 0) {
        // 키보드로 파일 선택 가능한지 확인
        await fileInput.focus();
        await page.keyboard.press('Enter');
        await expect(page.locator('[data-testid="file-dialog"]')).toBeVisible();
      }
    });

    test('애니메이션 감소 설정 대응', async ({ page, context }) => {
      // Given: 애니메이션 감소 선호도 설정
      await context.emulateMedia({ reducedMotion: 'reduce' });

      // When: 애니메이션이 있는 액션 수행
      await truthLensPage.inputText('애니메이션 테스트');
      await truthLensPage.analyzeButton.click();

      // Then: 애니메이션 지속시간이 0 또는 매우 짧음
      const animatedElement = page.locator('[data-testid="result-animation"]');
      if (await animatedElement.count() > 0) {
        const animationDuration = await animatedElement.evaluate(el =>
          getComputedStyle(el).animationDuration
        );
        expect(['0s', '0.01s']).toContain(animationDuration);
      }
    });
  });

  test.describe('인지 장애 고려', () => {
    test('명확한 에러 메시지 및 해결 방법', async ({ page }) => {
      // When: 다양한 에러 상황 발생
      const errorScenarios = [
        {
          action: () => page.locator('[data-testid="analyze-button"]').click(),
          expectedMessage: '텍스트를 입력해주세요',
          expectedSolution: '10자 이상의 텍스트를 입력하신 후 다시 시도해주세요'
        },
        {
          action: async () => {
            await truthLensPage.textInput.fill('짧음');
            await page.locator('[data-testid="analyze-button"]').click();
          },
          expectedMessage: '최소 10자 이상 입력해주세요',
          expectedSolution: '더 긴 텍스트를 입력해주세요'
        }
      ];

      for (const scenario of errorScenarios) {
        // 에러 발생
        await scenario.action();

        // 명확한 에러 메시지 확인
        const errorMessage = page.locator('[data-testid="error-message"]');
        await expect(errorMessage).toBeVisible();
        await expect(errorMessage).toContainText(scenario.expectedMessage);

        // 해결 방법 제시 확인
        const solutionMessage = page.locator('[data-testid="error-solution"]');
        await expect(solutionMessage).toBeVisible();
        await expect(solutionMessage).toContainText(scenario.expectedSolution);

        // 페이지 새로고침으로 상태 초기화
        await page.reload();
      }
    });

    test('시간 제한 없는 인터페이스', async ({ page }) => {
      // Given: 텍스트 입력 시작
      await truthLensPage.textInput.focus();

      // When: 긴 시간 동안 입력하지 않음 (5분)
      await page.waitForTimeout(300000); // 5분 (실제로는 더 짧게 설정)

      // Then: 세션이 만료되지 않고 입력 가능 상태 유지
      await expect(truthLensPage.textInput).toBeFocused();
      await expect(truthLensPage.textInput).not.toBeDisabled();
    });

    test('일관된 네비게이션 구조', async ({ page }) => {
      // 모든 페이지에서 동일한 네비게이션 구조 확인
      const navigationElements = [
        '[data-testid="home-link"]',
        '[data-testid="history-link"]',
        '[data-testid="settings-link"]'
      ];

      for (const selector of navigationElements) {
        const element = page.locator(selector);
        if (await element.count() > 0) {
          // 네비게이션 요소가 일관된 위치에 있는지 확인
          const boundingBox = await element.boundingBox();
          expect(boundingBox?.y).toBeLessThan(100); // 상단 100px 내에 위치
        }
      }
    });

    test('명확한 페이지 제목', async ({ page }) => {
      // 페이지 제목이 명확하게 페이지 내용을 설명하는지 확인
      const title = await page.title();
      expect(title).toBe('TruthLens - AI 작성 확률 분석');

      // 페이지 내 주제목과 일치성 확인
      const mainHeading = page.locator('h1');
      await expect(mainHeading).toContainText('TruthLens');
    });
  });

  test.describe('다국어 접근성', () => {
    test('언어별 올바른 언어 속성', async ({ page }) => {
      // 한국어 기본 설정 확인
      await expect(page.locator('html')).toHaveAttribute('lang', 'ko-KR');

      // 영어로 전환
      await truthLensPage.switchLanguage('en');
      await expect(page.locator('html')).toHaveAttribute('lang', 'en-US');

      // 한국어로 다시 전환
      await truthLensPage.switchLanguage('ko');
      await expect(page.locator('html')).toHaveAttribute('lang', 'ko-KR');
    });

    test('언어별 읽기 방향 설정', async ({ page }) => {
      // 한국어: 좌측에서 우측으로
      await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');

      // 아랍어 지원 시 우측에서 좌측으로 (향후 기능)
      // await truthLensPage.switchLanguage('ar');
      // await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    });
  });

  test.describe('보조 기술 호환성', () => {
    test('스크린 리더 테스트 시뮬레이션', async ({ page }) => {
      // 스크린 리더가 읽을 수 있는 텍스트 순서 확인
      const readableText = await page.evaluate(() => {
        // 모든 텍스트 노드를 DOM 순서대로 수집
        const walker = document.createTreeWalker(
          document.body,
          NodeFilter.SHOW_TEXT,
          null
        );

        const textContent = [];
        let node;
        while (node = walker.nextNode()) {
          const text = node.textContent?.trim();
          if (text && text.length > 0) {
            textContent.push(text);
          }
        }
        return textContent;
      });

      // 논리적 읽기 순서인지 확인
      expect(readableText[0]).toContain('TruthLens');
      expect(readableText).toContain('텍스트를 입력하세요');
      expect(readableText).toContain('분석하기');
    });

    test('음성 인식 소프트웨어 호환성', async ({ page }) => {
      // 음성 명령으로 활성화 가능한 요소들이 적절한 텍스트를 가지는지 확인
      const voiceActivatableElements = [
        { selector: '[data-testid="analyze-button"]', expectedText: '분석' },
        { selector: '[data-testid="theme-toggle"]', expectedText: '테마' },
        { selector: '[data-testid="language-toggle"]', expectedText: '언어' }
      ];

      for (const element of voiceActivatableElements) {
        const el = page.locator(element.selector);
        const text = await el.textContent();
        expect(text?.toLowerCase()).toContain(element.expectedText);
      }
    });
  });

  test.describe('WCAG 2.1 준수 검증', () => {
    test('A 레벨 기준 충족', async ({ page }) => {
      // 이미지에 alt 텍스트 존재
      const images = page.locator('img');
      const imageCount = await images.count();

      for (let i = 0; i < imageCount; i++) {
        const img = images.nth(i);
        const alt = await img.getAttribute('alt');
        expect(alt).toBeDefined();
      }

      // 폼 요소에 레이블 존재
      const inputs = page.locator('input, textarea, select');
      const inputCount = await inputs.count();

      for (let i = 0; i < inputCount; i++) {
        const input = inputs.nth(i);
        const ariaLabel = await input.getAttribute('aria-label');
        const ariaLabelledBy = await input.getAttribute('aria-labelledby');
        const id = await input.getAttribute('id');

        // aria-label, aria-labelledby, 또는 연결된 label 중 하나는 있어야 함
        expect(ariaLabel || ariaLabelledBy ||
               await page.locator(`label[for="${id}"]`).count() > 0
        ).toBeTruthy();
      }
    });

    test('AA 레벨 기준 충족', async ({ page }) => {
      // 대비율 4.5:1 이상 (이미 다른 테스트에서 검증됨)

      // 텍스트 크기 조정 가능 (200%까지)
      await page.evaluate(() => {
        document.body.style.fontSize = '200%';
      });

      // 여전히 사용 가능한지 확인
      await expect(truthLensPage.textInput).toBeVisible();
      await expect(truthLensPage.analyzeButton).toBeVisible();

      // 원래 크기로 복원
      await page.evaluate(() => {
        document.body.style.fontSize = '';
      });
    });

    test('접근성 자동 검사 도구 시뮬레이션', async ({ page }) => {
      // axe-core 같은 도구가 체크하는 항목들
      const accessibilityChecks = [
        // 모든 버튼에 접근 가능한 이름 존재
        async () => {
          const buttons = page.locator('button, [role="button"]');
          const count = await buttons.count();

          for (let i = 0; i < count; i++) {
            const button = buttons.nth(i);
            const accessibleName = await button.evaluate(el => {
              return el.getAttribute('aria-label') ||
                     el.getAttribute('aria-labelledby') ||
                     el.textContent?.trim();
            });
            expect(accessibleName).toBeTruthy();
          }
        },

        // 모든 링크에 목적지 설명 존재
        async () => {
          const links = page.locator('a, [role="link"]');
          const count = await links.count();

          for (let i = 0; i < count; i++) {
            const link = links.nth(i);
            const linkText = await link.textContent();
            const ariaLabel = await link.getAttribute('aria-label');

            expect(linkText?.trim() || ariaLabel).toBeTruthy();
            expect((linkText?.trim() || ariaLabel || '').length).toBeGreaterThan(0);
          }
        }
      ];

      // 모든 접근성 검사 실행
      for (const check of accessibilityChecks) {
        await check();
      }
    });
  });
});