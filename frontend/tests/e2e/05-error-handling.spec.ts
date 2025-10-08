/**
 * TruthLens E2E 테스트: 에러 처리
 *
 * 의도: 네트워크 에러, API 타임아웃, 서버 에러, 클라이언트 에러 대응 검증
 * 전제: 사용자 친화적 에러 메시지와 복구 옵션 제공
 * 한계: 일부 네트워크 시나리오는 실제 환경에서만 재현 가능
 * 대안: Playwright 네트워크 모킹으로 다양한 에러 상황 시뮬레이션
 */

import { test, expect, Page } from '@playwright/test';

test.describe('에러 처리 테스트', () => {
  test.describe('입력 검증 에러', () => {
    test('빈 텍스트 입력 에러', async ({ page }) => {
      await page.goto('/');

      // When: 빈 텍스트로 분석 시도
      await page.locator('[data-testid="analyze-button"]').click();

      // Then: 클라이언트 사이드 검증 에러 표시
      const errorMessage = page.locator('[data-testid="input-error-message"]');
      await expect(errorMessage).toBeVisible();
      await expect(errorMessage).toContainText('텍스트를 입력해주세요');

      // 에러 상태 스타일 적용 확인
      const textInput = page.locator('[data-testid="text-input"]');
      await expect(textInput).toHaveClass(/error/);

      // 접근성: 에러 메시지와 입력 필드 연결
      await expect(textInput).toHaveAttribute('aria-describedby');
      await expect(errorMessage).toHaveAttribute('role', 'alert');
    });

    test('텍스트 길이 초과 에러 (8000자)', async ({ page }) => {
      await page.goto('/');

      // Given: 8000자 초과 텍스트
      const longText = 'a'.repeat(8001);

      // When: 긴 텍스트 입력
      const textInput = page.locator('[data-testid="text-input"]');
      await textInput.fill(longText);

      // Then: 실시간 글자 수 표시 및 경고
      const charCounter = page.locator('[data-testid="character-counter"]');
      await expect(charCounter).toContainText('8001 / 8000');
      await expect(charCounter).toHaveClass(/error/);

      // When: 분석 시도
      await page.locator('[data-testid="analyze-button"]').click();

      // Then: 길이 초과 에러 메시지
      const errorMessage = page.locator('[data-testid="input-error-message"]');
      await expect(errorMessage).toBeVisible();
      await expect(errorMessage).toContainText('최대 8000자까지 입력 가능합니다');

      // 분석 버튼 비활성화 확인
      await expect(page.locator('[data-testid="analyze-button"]')).toBeDisabled();
    });

    test('최소 텍스트 길이 에러 (10자 미만)', async ({ page }) => {
      await page.goto('/');

      // When: 너무 짧은 텍스트 입력
      await page.locator('[data-testid="text-input"]').fill('짧음');
      await page.locator('[data-testid="analyze-button"]').click();

      // Then: 최소 길이 에러 메시지
      const errorMessage = page.locator('[data-testid="input-error-message"]');
      await expect(errorMessage).toBeVisible();
      await expect(errorMessage).toContainText('최소 10자 이상 입력해주세요');
    });

    test('특수 문자만 입력 에러', async ({ page }) => {
      await page.goto('/');

      // When: 특수 문자와 숫자만 입력
      await page.locator('[data-testid="text-input"]').fill('!@#$%^&*()123456789');
      await page.locator('[data-testid="analyze-button"]').click();

      // Then: 의미 있는 텍스트 요구 에러
      const errorMessage = page.locator('[data-testid="input-error-message"]');
      await expect(errorMessage).toBeVisible();
      await expect(errorMessage).toContainText('의미 있는 텍스트를 입력해주세요');
    });
  });

  test.describe('네트워크 에러', () => {
    test('완전한 네트워크 연결 실패', async ({ page }) => {
      await page.goto('/');

      // Given: 모든 네트워크 요청 차단
      await page.route('**/*', route => route.abort());

      await page.locator('[data-testid="text-input"]').fill('네트워크 에러 테스트용 텍스트');

      // When: 분석 시도
      await page.locator('[data-testid="analyze-button"]').click();

      // Then: 네트워크 에러 메시지 표시
      const errorAlert = page.locator('[data-testid="network-error-alert"]');
      await expect(errorAlert).toBeVisible();
      await expect(errorAlert).toContainText('네트워크 연결을 확인해주세요');

      // 재시도 버튼 표시
      await expect(page.locator('[data-testid="retry-button"]')).toBeVisible();
      await expect(page.locator('[data-testid="retry-button"]')).toContainText('다시 시도');

      // 오프라인 모드 안내
      await expect(page.locator('[data-testid="offline-notice"]')).toBeVisible();
    });

    test('API 타임아웃 에러', async ({ page }) => {
      await page.goto('/');

      // Given: API 응답 지연 (30초 타임아웃)
      await page.route('/api/analyze', async route => {
        await page.waitForTimeout(31000); // 타임아웃보다 긴 지연
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ aiProbability: 50 })
        });
      });

      await page.locator('[data-testid="text-input"]').fill('타임아웃 테스트 텍스트');

      // When: 분석 시도
      await page.locator('[data-testid="analyze-button"]').click();

      // Then: 로딩 상태 표시
      await expect(page.locator('[data-testid="loading-spinner"]')).toBeVisible();
      await expect(page.locator('[data-testid="analyze-button"]')).toBeDisabled();

      // 타임아웃 후 에러 메시지
      const timeoutError = page.locator('[data-testid="timeout-error"]');
      await expect(timeoutError).toBeVisible({ timeout: 35000 });
      await expect(timeoutError).toContainText('분석 시간이 초과되었습니다');

      // 재시도 옵션 제공
      await expect(page.locator('[data-testid="retry-button"]')).toBeVisible();
    });

    test('네트워크 속도 저하 상황', async ({ page }) => {
      await page.goto('/');

      // Given: 매우 느린 네트워크 시뮬레이션
      await page.route('/api/analyze', async route => {
        await page.waitForTimeout(8000); // 8초 지연
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ aiProbability: 75 })
        });
      });

      await page.locator('[data-testid="text-input"]').fill('느린 네트워크 테스트');

      // When: 분석 시도
      await page.locator('[data-testid="analyze-button"]').click();

      // Then: 느린 연결 경고 표시
      const slowConnectionWarning = page.locator('[data-testid="slow-connection-warning"]');
      await expect(slowConnectionWarning).toBeVisible({ timeout: 5000 });
      await expect(slowConnectionWarning).toContainText('네트워크가 느립니다');

      // 진행률 표시기
      const progressBar = page.locator('[data-testid="analysis-progress"]');
      await expect(progressBar).toBeVisible();

      // 최종 성공 확인
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 15000 });
    });

    test('간헐적 네트워크 오류 (재시도 로직)', async ({ page }) => {
      await page.goto('/');

      let attemptCount = 0;

      // Given: 처음 두 번은 실패, 세 번째는 성공
      await page.route('/api/analyze', route => {
        attemptCount++;
        if (attemptCount <= 2) {
          route.abort(); // 네트워크 오류
        } else {
          route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ aiProbability: 65 })
          });
        }
      });

      await page.locator('[data-testid="text-input"]').fill('재시도 테스트 텍스트');

      // When: 분석 시도
      await page.locator('[data-testid="analyze-button"]').click();

      // Then: 첫 번째 실패 후 자동 재시도
      await expect(page.locator('[data-testid="retry-attempt-1"]')).toBeVisible();

      // 두 번째 실패 후 재시도
      await expect(page.locator('[data-testid="retry-attempt-2"]')).toBeVisible();

      // 세 번째 시도 성공
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout: 10000 });

      // 재시도 횟수 로그 확인
      const retryLog = page.locator('[data-testid="retry-log"]');
      await expect(retryLog).toContainText('2번 재시도 후 성공');
    });
  });

  test.describe('서버 에러', () => {
    test('500 서버 내부 에러', async ({ page }) => {
      await page.goto('/');

      // Given: 서버 500 에러 응답
      await page.route('/api/analyze', route =>
        route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({
            error: 'Internal Server Error',
            message: '서버에서 오류가 발생했습니다'
          })
        })
      );

      await page.locator('[data-testid="text-input"]').fill('서버 에러 테스트 텍스트');

      // When: 분석 시도
      await page.locator('[data-testid="analyze-button"]').click();

      // Then: 서버 에러 메시지 표시
      const serverError = page.locator('[data-testid="server-error-alert"]');
      await expect(serverError).toBeVisible();
      await expect(serverError).toContainText('서버에서 오류가 발생했습니다');

      // 고객 지원 연결 링크
      await expect(page.locator('[data-testid="support-link"]')).toBeVisible();

      // 나중에 다시 시도 안내
      await expect(page.locator('[data-testid="try-later-message"]')).toBeVisible();
    });

    test('429 요청 한도 초과 에러', async ({ page }) => {
      await page.goto('/');

      // Given: Rate Limit 초과 응답
      await page.route('/api/analyze', route =>
        route.fulfill({
          status: 429,
          contentType: 'application/json',
          headers: {
            'Retry-After': '60'
          },
          body: JSON.stringify({
            error: 'Too Many Requests',
            message: '요청 한도를 초과했습니다',
            retryAfter: 60
          })
        })
      );

      await page.locator('[data-testid="text-input"]').fill('Rate Limit 테스트');

      // When: 분석 시도
      await page.locator('[data-testid="analyze-button"]').click();

      // Then: Rate Limit 에러 메시지
      const rateLimitError = page.locator('[data-testid="rate-limit-error"]');
      await expect(rateLimitError).toBeVisible();
      await expect(rateLimitError).toContainText('요청 한도를 초과했습니다');

      // 재시도 타이머 표시
      const retryTimer = page.locator('[data-testid="retry-timer"]');
      await expect(retryTimer).toBeVisible();
      await expect(retryTimer).toContainText('60초 후');

      // 분석 버튼 임시 비활성화
      await expect(page.locator('[data-testid="analyze-button"]')).toBeDisabled();
    });

    test('404 API 엔드포인트 없음 에러', async ({ page }) => {
      await page.goto('/');

      // Given: 존재하지 않는 API 엔드포인트
      await page.route('/api/analyze', route =>
        route.fulfill({
          status: 404,
          contentType: 'application/json',
          body: JSON.stringify({
            error: 'Not Found',
            message: 'API 엔드포인트를 찾을 수 없습니다'
          })
        })
      );

      await page.locator('[data-testid="text-input"]').fill('404 에러 테스트');

      // When: 분석 시도
      await page.locator('[data-testid="analyze-button"]').click();

      // Then: API 엔드포인트 에러 메시지
      const notFoundError = page.locator('[data-testid="api-not-found-error"]');
      await expect(notFoundError).toBeVisible();
      await expect(notFoundError).toContainText('서비스를 일시적으로 사용할 수 없습니다');
    });

    test('503 서비스 일시 중단', async ({ page }) => {
      await page.goto('/');

      // Given: 서비스 점검 중 응답
      await page.route('/api/analyze', route =>
        route.fulfill({
          status: 503,
          contentType: 'application/json',
          headers: {
            'Retry-After': '3600'
          },
          body: JSON.stringify({
            error: 'Service Unavailable',
            message: '서비스 점검 중입니다',
            maintenanceEnd: new Date(Date.now() + 3600000).toISOString()
          })
        })
      );

      await page.locator('[data-testid="text-input"]').fill('점검 중 테스트');

      // When: 분석 시도
      await page.locator('[data-testid="analyze-button"]').click();

      // Then: 점검 안내 메시지
      const maintenanceNotice = page.locator('[data-testid="maintenance-notice"]');
      await expect(maintenanceNotice).toBeVisible();
      await expect(maintenanceNotice).toContainText('서비스 점검 중입니다');

      // 점검 종료 예상 시간 표시
      await expect(page.locator('[data-testid="maintenance-end-time"]')).toBeVisible();
    });
  });

  test.describe('클라이언트 에러', () => {
    test('메모리 부족 상황', async ({ page }) => {
      await page.goto('/');

      // Given: 메모리 부족 시뮬레이션 (매우 큰 텍스트)
      const hugeText = 'a'.repeat(1000000); // 1MB 텍스트

      // When: 대용량 텍스트 처리 시도
      await page.evaluate(() => {
        // 메모리 부족 상황 강제 발생
        const arrays = [];
        try {
          while (true) {
            arrays.push(new Array(1000000).fill('memory'));
          }
        } catch (e) {
          console.error('Memory error simulated');
        }
      });

      // Then: 메모리 부족 에러 처리
      const memoryError = page.locator('[data-testid="memory-error"]');
      // 실제로는 브라우저가 크래시되지 않도록 적절히 처리되어야 함
    });

    test('JavaScript 런타임 에러', async ({ page }) => {
      await page.goto('/');

      // Given: 의도적인 JavaScript 에러 발생
      await page.evaluate(() => {
        // @ts-ignore - 의도적 에러 발생
        window.triggerRuntimeError = () => {
          throw new Error('의도적인 런타임 에러');
        };
      });

      // When: 에러 발생 트리거
      await page.evaluate(() => {
        // @ts-ignore
        window.triggerRuntimeError();
      });

      // Then: 글로벌 에러 핸들러 동작
      const errorBoundary = page.locator('[data-testid="error-boundary"]');
      await expect(errorBoundary).toBeVisible();
      await expect(errorBoundary).toContainText('예상치 못한 오류가 발생했습니다');

      // 페이지 새로고침 옵션
      await expect(page.locator('[data-testid="reload-page-button"]')).toBeVisible();
    });

    test('LocalStorage 용량 초과', async ({ page }) => {
      await page.goto('/');

      // Given: LocalStorage 용량 한계 시뮬레이션
      await page.evaluate(() => {
        try {
          // LocalStorage 용량 채우기
          let data = 'x'.repeat(1024 * 1024); // 1MB
          for (let i = 0; i < 10; i++) {
            localStorage.setItem(`large-data-${i}`, data);
          }
        } catch (e) {
          console.error('LocalStorage quota exceeded');
        }
      });

      // When: 히스토리 저장 시도
      await page.locator('[data-testid="text-input"]').fill('LocalStorage 테스트');

      await page.route('/api/analyze', route =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ aiProbability: 50 })
        })
      );

      await page.locator('[data-testid="analyze-button"]').click();

      // Then: 저장소 용량 초과 에러 처리
      const storageError = page.locator('[data-testid="storage-error"]');
      await expect(storageError).toBeVisible();
      await expect(storageError).toContainText('저장 공간이 부족합니다');

      // 히스토리 정리 옵션 제공
      await expect(page.locator('[data-testid="clear-storage-button"]')).toBeVisible();
    });
  });

  test.describe('에러 복구 및 사용자 안내', () => {
    test('에러 후 자동 복구 시도', async ({ page }) => {
      await page.goto('/');

      let requestCount = 0;

      // Given: 처음엔 에러, 나중엔 성공
      await page.route('/api/analyze', route => {
        requestCount++;
        if (requestCount === 1) {
          route.fulfill({ status: 500 });
        } else {
          route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ aiProbability: 70 })
          });
        }
      });

      await page.locator('[data-testid="text-input"]').fill('복구 테스트 텍스트');

      // When: 분석 시도 및 에러 발생
      await page.locator('[data-testid="analyze-button"]').click();
      await expect(page.locator('[data-testid="server-error-alert"]')).toBeVisible();

      // When: 재시도 버튼 클릭
      await page.locator('[data-testid="retry-button"]').click();

      // Then: 성공적으로 복구
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();
      await expect(page.locator('[data-testid="server-error-alert"]')).not.toBeVisible();
    });

    test('에러 상황별 사용자 가이드', async ({ page }) => {
      await page.goto('/');

      // Given: 다양한 에러 상황에 대한 도움말
      await page.route('/api/analyze', route =>
        route.fulfill({ status: 500 })
      );

      await page.locator('[data-testid="text-input"]').fill('가이드 테스트');
      await page.locator('[data-testid="analyze-button"]').click();

      await expect(page.locator('[data-testid="server-error-alert"]')).toBeVisible();

      // When: 도움말 버튼 클릭
      await page.locator('[data-testid="error-help-button"]').click();

      // Then: 상황별 해결 방법 안내
      const helpModal = page.locator('[data-testid="error-help-modal"]');
      await expect(helpModal).toBeVisible();
      await expect(helpModal).toContainText('서버 오류 해결 방법');
      await expect(helpModal).toContainText('1. 잠시 후 다시 시도해주세요');
      await expect(helpModal).toContainText('2. 페이지를 새로고침해보세요');
      await expect(helpModal).toContainText('3. 문제가 지속되면 고객지원에 문의하세요');
    });

    test('에러 보고 기능', async ({ page }) => {
      await page.goto('/');

      // Given: 서버 에러 발생
      await page.route('/api/analyze', route =>
        route.fulfill({
          status: 500,
          body: JSON.stringify({
            error: 'Critical Server Error',
            errorId: 'ERR-2024-001'
          })
        })
      );

      await page.locator('[data-testid="text-input"]').fill('에러 보고 테스트');
      await page.locator('[data-testid="analyze-button"]').click();
      await expect(page.locator('[data-testid="server-error-alert"]')).toBeVisible();

      // When: 에러 보고 버튼 클릭
      await page.locator('[data-testid="report-error-button"]').click();

      // Then: 에러 보고 양식 표시
      const reportModal = page.locator('[data-testid="error-report-modal"]');
      await expect(reportModal).toBeVisible();

      // 에러 정보 자동 입력 확인
      await expect(page.locator('[data-testid="error-id-field"]')).toHaveValue('ERR-2024-001');
      await expect(page.locator('[data-testid="timestamp-field"]')).not.toHaveValue('');

      // 사용자 추가 설명 입력
      await page.locator('[data-testid="user-description"]').fill('분석 중 갑자기 에러가 발생했습니다.');

      // When: 보고 전송
      await page.locator('[data-testid="submit-report"]').click();

      // Then: 보고 완료 확인
      await expect(page.locator('[data-testid="report-success"]')).toBeVisible();
      await expect(page.locator('[data-testid="report-success"]')).toContainText('에러 보고가 전송되었습니다');
    });

    test('다국어 에러 메시지', async ({ page }) => {
      await page.goto('/');

      // Given: 영어 환경 설정
      await page.locator('[data-testid="language-toggle"]').click();
      await page.locator('[data-testid="language-en"]').click();

      await page.route('/api/analyze', route =>
        route.fulfill({ status: 500 })
      );

      await page.locator('[data-testid="text-input"]').fill('English error test');

      // When: 에러 발생
      await page.locator('[data-testid="analyze-button"]').click();

      // Then: 영어 에러 메시지 표시
      const errorMessage = page.locator('[data-testid="server-error-alert"]');
      await expect(errorMessage).toBeVisible();
      await expect(errorMessage).toContainText('Server error occurred');
      await expect(errorMessage).not.toContainText('서버 오류'); // 한국어 메시지 없음
    });
  });
});

// 헬퍼 함수들
async function triggerErrorScenario(
  page: Page,
  errorType: 'network' | 'server' | 'timeout',
  errorCode?: number
) {
  switch (errorType) {
    case 'network':
      await page.route('/api/analyze', route => route.abort());
      break;
    case 'server':
      await page.route('/api/analyze', route =>
        route.fulfill({
          status: errorCode || 500,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Server Error' })
        })
      );
      break;
    case 'timeout':
      await page.route('/api/analyze', async route => {
        await page.waitForTimeout(31000);
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ aiProbability: 50 })
        });
      });
      break;
  }
}

async function verifyErrorRecovery(page: Page, expectedSuccessMessage: string) {
  // 재시도 후 성공 확인
  await page.locator('[data-testid="retry-button"]').click();
  await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();
  if (expectedSuccessMessage) {
    await expect(page.locator('[data-testid="success-message"]')).toContainText(expectedSuccessMessage);
  }
}