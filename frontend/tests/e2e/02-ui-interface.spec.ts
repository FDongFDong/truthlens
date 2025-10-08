/**
 * TruthLens E2E 테스트: 사용자 인터페이스
 *
 * 의도: 반응형 디자인, 테마 전환, 접근성 검증
 * 전제: 모든 디바이스 해상도에서 일관된 UX 제공
 * 한계: 일부 접근성 테스트는 자동화 도구 한계 존재
 * 대안: 수동 접근성 검사와 병행 필요
 */

import { test, expect, Page, BrowserContext } from '@playwright/test';

test.describe('사용자 인터페이스 테스트', () => {
  test.describe('반응형 디자인', () => {
    test('데스크탑 해상도 (1920x1080) 레이아웃', async ({ page }) => {
      // Given: 데스크탑 해상도 설정
      await page.setViewportSize({ width: 1920, height: 1080 });
      await page.goto('/');

      // Then: 데스크탑 레이아웃 확인
      await expect(page.locator('[data-testid="desktop-layout"]')).toBeVisible();
      await expect(page.locator('[data-testid="sidebar"]')).toBeVisible();

      // 텍스트 입력 영역 크기 확인
      const textInput = page.locator('[data-testid="text-input"]');
      const inputBox = await textInput.boundingBox();
      expect(inputBox?.width).toBeGreaterThan(400);

      // 결과 패널 옆에 표시 확인
      await expect(page.locator('[data-testid="result-panel"]')).toHaveCSS('display', 'block');
    });

    test('태블릿 해상도 (768x1024) 레이아웃', async ({ page }) => {
      // Given: 태블릿 해상도 설정
      await page.setViewportSize({ width: 768, height: 1024 });
      await page.goto('/');

      // Then: 태블릿 레이아웃 확인
      await expect(page.locator('[data-testid="tablet-layout"]')).toBeVisible();

      // 햄버거 메뉴 표시 확인
      await expect(page.locator('[data-testid="hamburger-menu"]')).toBeVisible();

      // 사이드바는 숨겨짐
      await expect(page.locator('[data-testid="sidebar"]')).toBeHidden();
    });

    test('모바일 해상도 (375x667) 레이아웃', async ({ page }) => {
      // Given: 모바일 해상도 설정
      await page.setViewportSize({ width: 375, height: 667 });
      await page.goto('/');

      // Then: 모바일 레이아웃 확인
      await expect(page.locator('[data-testid="mobile-layout"]')).toBeVisible();

      // 세로 스택 레이아웃 확인
      const textInput = page.locator('[data-testid="text-input"]');
      const analyzeButton = page.locator('[data-testid="analyze-button"]');

      const textInputBox = await textInput.boundingBox();
      const buttonBox = await analyzeButton.boundingBox();

      // 버튼이 입력란 아래 위치
      expect(buttonBox?.y).toBeGreaterThan(textInputBox?.y || 0);

      // 터치 친화적 버튼 크기 (최소 44px)
      expect(buttonBox?.height).toBeGreaterThanOrEqual(44);
    });

    test('화면 회전 대응 (모바일 가로)', async ({ page }) => {
      // Given: 모바일 세로 모드
      await page.setViewportSize({ width: 375, height: 667 });
      await page.goto('/');

      // When: 화면 가로 회전
      await page.setViewportSize({ width: 667, height: 375 });

      // Then: 가로 모드 레이아웃 적용
      await expect(page.locator('[data-testid="landscape-layout"]')).toBeVisible();

      // 헤더 높이 축소 확인
      const header = page.locator('[data-testid="header"]');
      const headerBox = await header.boundingBox();
      expect(headerBox?.height).toBeLessThan(80);
    });

    test('큰 화면 (4K) 대응', async ({ page }) => {
      // Given: 4K 해상도 설정
      await page.setViewportSize({ width: 3840, height: 2160 });
      await page.goto('/');

      // Then: 컨텐츠가 과도하게 늘어나지 않음
      const mainContent = page.locator('[data-testid="main-content"]');
      const contentBox = await mainContent.boundingBox();

      // 최대 너비 제한 확인 (1400px 이하)
      expect(contentBox?.width).toBeLessThanOrEqual(1400);

      // 중앙 정렬 확인
      expect(contentBox?.x).toBeGreaterThan(1000);
    });
  });

  test.describe('다크/라이트 테마', () => {
    test('기본 라이트 테마 표시', async ({ page }) => {
      await page.goto('/');

      // Then: 라이트 테마 색상 확인
      const body = page.locator('body');
      await expect(body).toHaveCSS('background-color', 'rgb(255, 255, 255)');

      const themeToggle = page.locator('[data-testid="theme-toggle"]');
      await expect(themeToggle).toHaveAttribute('data-theme', 'light');
    });

    test('다크 테마 전환', async ({ page }) => {
      await page.goto('/');

      // When: 다크 테마로 전환
      await page.locator('[data-testid="theme-toggle"]').click();

      // Then: 다크 테마 색상 확인
      const body = page.locator('body');
      await expect(body).toHaveClass(/dark/);
      await expect(body).toHaveCSS('background-color', 'rgb(15, 23, 42)');

      // 텍스트 색상 변경 확인
      const title = page.locator('[data-testid="app-title"]');
      await expect(title).toHaveCSS('color', 'rgb(248, 250, 252)');
    });

    test('테마 설정 유지 (새로고침 후)', async ({ page }) => {
      await page.goto('/');

      // Given: 다크 테마로 전환
      await page.locator('[data-testid="theme-toggle"]').click();
      await expect(page.locator('body')).toHaveClass(/dark/);

      // When: 페이지 새로고침
      await page.reload();

      // Then: 다크 테마 유지
      await expect(page.locator('body')).toHaveClass(/dark/);
      const themeToggle = page.locator('[data-testid="theme-toggle"]');
      await expect(themeToggle).toHaveAttribute('data-theme', 'dark');
    });

    test('시스템 테마 설정 감지', async ({ page, context }) => {
      // Given: 시스템 다크 모드 선호 설정
      await context.emulateMedia({ colorScheme: 'dark' });
      await page.goto('/');

      // Then: 자동으로 다크 테마 적용
      await expect(page.locator('body')).toHaveClass(/dark/);
    });
  });

  test.describe('접근성 테스트', () => {
    test('키보드 네비게이션', async ({ page }) => {
      await page.goto('/');

      // Tab으로 순서대로 이동
      await page.keyboard.press('Tab');
      await expect(page.locator('[data-testid="skip-to-main"]')).toBeFocused();

      await page.keyboard.press('Tab');
      await expect(page.locator('[data-testid="language-toggle"]')).toBeFocused();

      await page.keyboard.press('Tab');
      await expect(page.locator('[data-testid="theme-toggle"]')).toBeFocused();

      await page.keyboard.press('Tab');
      await expect(page.locator('[data-testid="text-input"]')).toBeFocused();

      await page.keyboard.press('Tab');
      await expect(page.locator('[data-testid="mode-lite"]')).toBeFocused();

      await page.keyboard.press('Tab');
      await expect(page.locator('[data-testid="mode-pro"]')).toBeFocused();

      await page.keyboard.press('Tab');
      await expect(page.locator('[data-testid="analyze-button"]')).toBeFocused();
    });

    test('스크린 리더 지원', async ({ page }) => {
      await page.goto('/');

      // ARIA 레이블 확인
      await expect(page.locator('[data-testid="text-input"]')).toHaveAttribute('aria-label', '분석할 텍스트를 입력하세요');
      await expect(page.locator('[data-testid="analyze-button"]')).toHaveAttribute('aria-label', '텍스트 분석 시작');

      // 랜드마크 역할 확인
      await expect(page.locator('main')).toHaveAttribute('role', 'main');
      await expect(page.locator('header')).toHaveAttribute('role', 'banner');

      // 제목 계층 구조 확인
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('h1')).toContainText('TruthLens');
    });

    test('고대비 모드 지원', async ({ page, context }) => {
      // Given: 고대비 모드 선호 설정
      await context.emulateMedia({ forcedColors: 'active' });
      await page.goto('/');

      // Then: 고대비 색상 적용 확인
      const button = page.locator('[data-testid="analyze-button"]');
      const buttonStyles = await button.evaluate(el => getComputedStyle(el));

      // 시스템 색상 사용 확인
      expect(buttonStyles.backgroundColor).toMatch(/ButtonFace|Canvas/i);
      expect(buttonStyles.color).toMatch(/ButtonText|CanvasText/i);
    });

    test('애니메이션 감소 선호 대응', async ({ page, context }) => {
      // Given: 애니메이션 감소 선호 설정
      await context.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/');

      // When: 결과 표시 애니메이션 확인
      const textInput = page.locator('[data-testid="text-input"]');
      await textInput.fill('테스트 텍스트');
      await page.locator('[data-testid="analyze-button"]').click();

      // Then: 애니메이션 지속시간 0 또는 매우 짧음
      const resultPanel = page.locator('[data-testid="analysis-result"]');
      await expect(resultPanel).toBeVisible();

      // CSS 애니메이션 지속시간 확인
      const animationDuration = await resultPanel.evaluate(el =>
        getComputedStyle(el).animationDuration
      );
      expect(['0s', '0.01s']).toContain(animationDuration);
    });

    test('포커스 표시기 명확성', async ({ page }) => {
      await page.goto('/');

      // When: 요소에 포커스
      await page.locator('[data-testid="analyze-button"]').focus();

      // Then: 명확한 포커스 링 표시
      const button = page.locator('[data-testid="analyze-button"]');
      const focusOutline = await button.evaluate(el =>
        getComputedStyle(el).outline
      );

      expect(focusOutline).not.toBe('none');
      expect(focusOutline).not.toBe('');
    });

    test('에러 메시지 접근성', async ({ page }) => {
      await page.goto('/');

      // When: 에러 발생 (빈 텍스트 분석)
      await page.locator('[data-testid="analyze-button"]').click();

      // Then: 에러 메시지 접근성 속성 확인
      const errorMessage = page.locator('[data-testid="error-message"]');
      await expect(errorMessage).toBeVisible();
      await expect(errorMessage).toHaveAttribute('role', 'alert');
      await expect(errorMessage).toHaveAttribute('aria-live', 'polite');

      // 에러와 관련된 입력 필드 연결 확인
      await expect(page.locator('[data-testid="text-input"]')).toHaveAttribute('aria-describedby');
    });
  });

  test.describe('브라우저별 호환성', () => {
    test('Chrome 브라우저 호환성', async ({ page }) => {
      // Chrome 특정 기능 테스트
      await page.goto('/');

      // CSS Grid/Flexbox 레이아웃 확인
      const mainLayout = page.locator('[data-testid="main-layout"]');
      const display = await mainLayout.evaluate(el => getComputedStyle(el).display);
      expect(['grid', 'flex']).toContain(display);
    });

    // Firefox, Safari는 playwright.config.ts의 projects에서 자동 실행
  });

  test.describe('성능 최적화', () => {
    test('이미지 지연 로딩', async ({ page }) => {
      await page.goto('/');

      // 화면 밖 이미지는 로딩되지 않음
      const offscreenImage = page.locator('[data-testid="feature-image"]');
      const isLoaded = await offscreenImage.evaluate(img =>
        (img as HTMLImageElement).complete
      );
      expect(isLoaded).toBeFalsy();

      // 스크롤 후 이미지 로딩
      await offscreenImage.scrollIntoViewIfNeeded();
      await expect(offscreenImage).toHaveAttribute('src', /.+/);
    });

    test('자바스크립트 번들 크기 검증', async ({ page }) => {
      await page.goto('/');

      // 네트워크 요청 모니터링
      const jsRequests: string[] = [];
      page.on('response', response => {
        if (response.url().endsWith('.js')) {
          jsRequests.push(response.url());
        }
      });

      await page.waitForLoadState('networkidle');

      // 초기 JS 번들이 500KB 이하
      const mainBundle = jsRequests.find(url => url.includes('main'));
      if (mainBundle) {
        const response = await page.request.get(mainBundle);
        const size = (await response.body()).length;
        expect(size).toBeLessThan(500 * 1024); // 500KB
      }
    });
  });
});

// 헬퍼 함수들
async function waitForAnimation(page: Page, selector: string) {
  await page.locator(selector).waitFor({ state: 'visible' });

  // CSS 애니메이션 완료 대기
  await page.locator(selector).evaluate(el => {
    return new Promise(resolve => {
      const onEnd = () => {
        el.removeEventListener('animationend', onEnd);
        el.removeEventListener('transitionend', onEnd);
        resolve(undefined);
      };
      el.addEventListener('animationend', onEnd);
      el.addEventListener('transitionend', onEnd);

      // 타임아웃 설정
      setTimeout(resolve, 1000);
    });
  });
}

async function checkColorContrast(page: Page, selector: string): Promise<number> {
  return await page.locator(selector).evaluate(el => {
    const styles = getComputedStyle(el);
    const bgColor = styles.backgroundColor;
    const textColor = styles.color;

    // 간단한 대비율 계산 (실제로는 더 복잡한 WCAG 공식 필요)
    const contrast = calculateContrastRatio(bgColor, textColor);
    return contrast;
  });
}

function calculateContrastRatio(color1: string, color2: string): number {
  // 실제 구현에서는 WCAG 2.1 대비율 계산 공식 사용
  // 여기서는 테스트용 간소화된 버전
  return 4.5; // WCAG AA 기준
}