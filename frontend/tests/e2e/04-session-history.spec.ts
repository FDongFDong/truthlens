/**
 * TruthLens E2E 테스트: 세션 및 히스토리
 *
 * 의도: 분석 히스토리 저장/로드, 세션 관리, 사용자 설정 유지 검증
 * 전제: 로컬 스토리지 기반 데이터 관리, 4시간 세션 타임아웃
 * 한계: IndexedDB 큰 데이터는 별도 성능 테스트 필요
 * 대안: 클라우드 동기화는 추후 구현 예정
 */

import { test, expect, Page, BrowserContext } from '@playwright/test';

// 테스트 데이터
const TEST_ANALYSES = [
  {
    id: '1',
    text: '첫 번째 분석 텍스트입니다.',
    mode: 'lite' as const,
    result: { aiProbability: 25, confidence: 0.8 },
    timestamp: Date.now() - 3600000, // 1시간 전
    language: 'ko'
  },
  {
    id: '2',
    text: '두 번째 Pro 모드 분석 샘플입니다. 더 긴 텍스트로 상세한 분석을 수행합니다.',
    mode: 'pro' as const,
    result: { aiProbability: 78, confidence: 0.92 },
    timestamp: Date.now() - 7200000, // 2시간 전
    language: 'ko'
  },
  {
    id: '3',
    text: 'This is an English analysis sample for testing multilingual support.',
    mode: 'lite' as const,
    result: { aiProbability: 42, confidence: 0.75 },
    timestamp: Date.now() - 1800000, // 30분 전
    language: 'en'
  }
];

test.describe('세션 및 히스토리 관리', () => {
  test.beforeEach(async ({ page }) => {
    // 로컬 스토리지 초기화
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
  });

  test.describe('분석 히스토리 저장', () => {
    test('새로운 분석 결과 히스토리 저장', async ({ page }) => {
      // Given: 분석 실행
      const testText = '히스토리 저장 테스트용 텍스트입니다.';

      // API 응답 모킹
      await page.route('/api/analyze', route =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 'new-analysis',
            aiProbability: 65,
            confidence: 0.87,
            processingTimeMs: 1250,
            textHash: 'abc123'
          })
        })
      );

      await page.locator('[data-testid="text-input"]').fill(testText);
      await page.locator('[data-testid="mode-lite"]').click();
      await page.locator('[data-testid="analyze-button"]').click();

      // When: 분석 완료 대기
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();

      // Then: 로컬 스토리지에 히스토리 저장 확인
      const savedHistory = await page.evaluate(() => {
        const history = localStorage.getItem('truthlens_analysis_history');
        return history ? JSON.parse(history) : null;
      });

      expect(savedHistory).toBeTruthy();
      expect(savedHistory).toHaveLength(1);
      expect(savedHistory[0]).toMatchObject({
        text: testText,
        mode: 'lite',
        result: {
          aiProbability: 65,
          confidence: 0.87
        }
      });
      expect(savedHistory[0].timestamp).toBeDefined();
      expect(savedHistory[0].id).toBeDefined();
    });

    test('히스토리 최대 개수 제한 (50개)', async ({ page }) => {
      // Given: 기존 히스토리 49개 설정
      const existingHistory = Array.from({ length: 49 }, (_, i) => ({
        id: `existing-${i}`,
        text: `기존 분석 ${i + 1}`,
        mode: 'lite',
        result: { aiProbability: Math.random() * 100, confidence: 0.8 },
        timestamp: Date.now() - (i * 60000), // i분 전
        language: 'ko'
      }));

      await page.evaluate((history) => {
        localStorage.setItem('truthlens_analysis_history', JSON.stringify(history));
      }, existingHistory);

      // When: 새로운 분석 추가 (50번째)
      await page.route('/api/analyze', route =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ aiProbability: 50, confidence: 0.8 })
        })
      );

      await page.locator('[data-testid="text-input"]').fill('50번째 분석');
      await page.locator('[data-testid="analyze-button"]').click();
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();

      // Then: 히스토리 개수 50개 유지 (가장 오래된 것 제거)
      const updatedHistory = await page.evaluate(() => {
        const history = localStorage.getItem('truthlens_analysis_history');
        return history ? JSON.parse(history) : [];
      });

      expect(updatedHistory).toHaveLength(50);
      expect(updatedHistory[0].text).toBe('50번째 분석'); // 최신 항목이 맨 앞
      expect(updatedHistory.find((item: any) => item.id === 'existing-48')).toBeFalsy(); // 가장 오래된 항목 제거
    });

    test('중복 텍스트 분석 히스토리 관리', async ({ page }) => {
      const duplicateText = '중복 테스트용 동일한 텍스트';

      // Given: 첫 번째 분석
      await page.route('/api/analyze', route =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 'first-analysis',
            textHash: 'duplicate-hash',
            aiProbability: 60,
            confidence: 0.8
          })
        })
      );

      await page.locator('[data-testid="text-input"]').fill(duplicateText);
      await page.locator('[data-testid="analyze-button"]').click();
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();

      // When: 동일한 텍스트 재분석
      await page.route('/api/analyze', route =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 'second-analysis',
            textHash: 'duplicate-hash',
            aiProbability: 62, // 약간 다른 결과
            confidence: 0.82
          })
        })
      );

      await page.locator('[data-testid="analyze-button"]').click();
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();

      // Then: 기존 항목 업데이트 (중복 저장 안함)
      const history = await page.evaluate(() => {
        const saved = localStorage.getItem('truthlens_analysis_history');
        return saved ? JSON.parse(saved) : [];
      });

      expect(history).toHaveLength(1);
      expect(history[0].result.aiProbability).toBe(62); // 최신 결과로 업데이트
    });
  });

  test.describe('히스토리 로드 및 탐색', () => {
    test.beforeEach(async ({ page }) => {
      // 테스트 히스토리 데이터 설정
      await page.evaluate((history) => {
        localStorage.setItem('truthlens_analysis_history', JSON.stringify(history));
      }, TEST_ANALYSES);

      await page.goto('/');
    });

    test('히스토리 패널 열기 및 목록 표시', async ({ page }) => {
      // When: 히스토리 패널 열기
      await page.locator('[data-testid="history-toggle"]').click();

      // Then: 히스토리 패널 표시
      await expect(page.locator('[data-testid="history-panel"]')).toBeVisible();

      // 히스토리 항목들 확인
      const historyItems = page.locator('[data-testid="history-item"]');
      await expect(historyItems).toHaveCount(3);

      // 최신 항목이 맨 위에 표시 (시간 순 정렬)
      const firstItem = historyItems.first();
      await expect(firstItem).toContainText('English analysis sample');
      await expect(firstItem).toContainText('30분 전');

      // AI 확률 표시 확인
      await expect(firstItem.locator('[data-testid="history-probability"]')).toContainText('42%');
      await expect(firstItem.locator('[data-testid="history-mode"]')).toContainText('Lite');
    });

    test('히스토리 항목 클릭으로 이전 분석 복원', async ({ page }) => {
      // Given: 히스토리 패널 열기
      await page.locator('[data-testid="history-toggle"]').click();
      await expect(page.locator('[data-testid="history-panel"]')).toBeVisible();

      // When: 두 번째 히스토리 항목 클릭 (Pro 모드)
      const proAnalysisItem = page.locator('[data-testid="history-item"]').nth(1);
      await proAnalysisItem.click();

      // Then: 이전 분석 내용 복원
      const textInput = page.locator('[data-testid="text-input"]');
      await expect(textInput).toHaveValue('두 번째 Pro 모드 분석 샘플입니다. 더 긴 텍스트로 상세한 분석을 수행합니다.');

      // 분석 모드 복원 확인
      await expect(page.locator('[data-testid="mode-pro"]')).toBeChecked();

      // 분석 결과 표시
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();
      await expect(page.locator('[data-testid="probability-value"]')).toContainText('78%');

      // 히스토리 패널 자동 닫힘
      await expect(page.locator('[data-testid="history-panel"]')).toBeHidden();
    });

    test('히스토리 검색 기능', async ({ page }) => {
      // Given: 히스토리 패널 열기
      await page.locator('[data-testid="history-toggle"]').click();
      await expect(page.locator('[data-testid="history-panel"]')).toBeVisible();

      // When: 검색어 입력
      const searchInput = page.locator('[data-testid="history-search"]');
      await searchInput.fill('Pro 모드');

      // Then: 검색 결과 필터링
      const visibleItems = page.locator('[data-testid="history-item"]:visible');
      await expect(visibleItems).toHaveCount(1);
      await expect(visibleItems.first()).toContainText('두 번째 Pro 모드 분석');

      // When: 검색어 지우기
      await searchInput.clear();

      // Then: 전체 히스토리 다시 표시
      await expect(page.locator('[data-testid="history-item"]')).toHaveCount(3);
    });

    test('히스토리 항목 삭제', async ({ page }) => {
      // Given: 히스토리 패널 열기
      await page.locator('[data-testid="history-toggle"]').click();
      await expect(page.locator('[data-testid="history-panel"]')).toBeVisible();

      // When: 첫 번째 항목 삭제 버튼 클릭
      const firstItem = page.locator('[data-testid="history-item"]').first();
      await firstItem.hover();
      await firstItem.locator('[data-testid="delete-history-item"]').click();

      // 확인 대화상자 승인
      await page.locator('[data-testid="confirm-delete"]').click();

      // Then: 항목 제거 확인
      await expect(page.locator('[data-testid="history-item"]')).toHaveCount(2);

      // 로컬 스토리지에서도 제거되었는지 확인
      const updatedHistory = await page.evaluate(() => {
        const history = localStorage.getItem('truthlens_analysis_history');
        return history ? JSON.parse(history) : [];
      });

      expect(updatedHistory).toHaveLength(2);
      expect(updatedHistory.find((item: any) => item.id === '3')).toBeFalsy();
    });

    test('전체 히스토리 삭제', async ({ page }) => {
      // Given: 히스토리 패널 열기
      await page.locator('[data-testid="history-toggle"]').click();
      await expect(page.locator('[data-testid="history-panel"]')).toBeVisible();

      // When: 전체 삭제 버튼 클릭
      await page.locator('[data-testid="clear-all-history"]').click();

      // 확인 대화상자 승인
      await page.locator('[data-testid="confirm-clear-all"]').click();

      // Then: 모든 히스토리 제거
      await expect(page.locator('[data-testid="empty-history-message"]')).toBeVisible();
      await expect(page.locator('[data-testid="history-item"]')).toHaveCount(0);

      // 로컬 스토리지 확인
      const clearedHistory = await page.evaluate(() => {
        const history = localStorage.getItem('truthlens_analysis_history');
        return history ? JSON.parse(history) : [];
      });

      expect(clearedHistory).toHaveLength(0);
    });
  });

  test.describe('세션 관리', () => {
    test('세션 유지 (페이지 새로고침 후)', async ({ page }) => {
      // Given: 분석 수행 및 결과 확인
      await page.locator('[data-testid="text-input"]').fill('세션 유지 테스트');
      await page.locator('[data-testid="mode-pro"]').click();

      await page.route('/api/analyze', route =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ aiProbability: 55, confidence: 0.9 })
        })
      );

      await page.locator('[data-testid="analyze-button"]').click();
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();

      // When: 페이지 새로고침
      await page.reload();

      // Then: 마지막 분석 상태 복원
      await expect(page.locator('[data-testid="text-input"]')).toHaveValue('세션 유지 테스트');
      await expect(page.locator('[data-testid="mode-pro"]')).toBeChecked();
      await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();
    });

    test('세션 타임아웃 (4시간)', async ({ page }) => {
      // Given: 4시간 전 세션 데이터 설정
      const expiredSession = {
        lastActivity: Date.now() - (4 * 60 * 60 * 1000 + 60000), // 4시간 1분 전
        currentAnalysis: {
          text: '만료된 세션 텍스트',
          mode: 'pro',
          result: { aiProbability: 70 }
        }
      };

      await page.evaluate((session) => {
        sessionStorage.setItem('truthlens_session', JSON.stringify(session));
      }, expiredSession);

      // When: 페이지 로드
      await page.goto('/');

      // Then: 만료된 세션은 복원되지 않음
      await expect(page.locator('[data-testid="text-input"]')).toHaveValue('');
      await expect(page.locator('[data-testid="analysis-result"]')).not.toBeVisible();

      // 세션 만료 알림 표시
      await expect(page.locator('[data-testid="session-expired-notice"]')).toBeVisible();
    });

    test('세션 활동 시간 업데이트', async ({ page }) => {
      // Given: 초기 세션 생성
      await page.locator('[data-testid="text-input"]').fill('활동 추적 테스트');

      // When: 다양한 사용자 활동
      await page.locator('[data-testid="mode-lite"]').click();
      await page.locator('[data-testid="theme-toggle"]').click();
      await page.locator('[data-testid="language-toggle"]').click();

      // Then: 세션 활동 시간 업데이트 확인
      const sessionData = await page.evaluate(() => {
        const session = sessionStorage.getItem('truthlens_session');
        return session ? JSON.parse(session) : null;
      });

      expect(sessionData).toBeTruthy();
      expect(sessionData.lastActivity).toBeGreaterThan(Date.now() - 10000); // 10초 이내
    });
  });

  test.describe('사용자 설정 저장', () => {
    test('테마 설정 유지', async ({ page }) => {
      // Given: 다크 테마 설정
      await page.locator('[data-testid="theme-toggle"]').click();
      await expect(page.locator('body')).toHaveClass(/dark/);

      // When: 페이지 새로고침
      await page.reload();

      // Then: 다크 테마 유지
      await expect(page.locator('body')).toHaveClass(/dark/);

      // 로컬 스토리지 확인
      const themeSettings = await page.evaluate(() => {
        return localStorage.getItem('truthlens_theme');
      });
      expect(themeSettings).toBe('dark');
    });

    test('언어 설정 유지', async ({ page }) => {
      // Given: 영어로 언어 변경
      await page.locator('[data-testid="language-toggle"]').click();
      await page.locator('[data-testid="language-en"]').click();
      await expect(page.locator('[data-testid="analyze-button"]')).toContainText('Analyze');

      // When: 페이지 새로고침
      await page.reload();

      // Then: 영어 설정 유지
      await expect(page.locator('[data-testid="analyze-button"]')).toContainText('Analyze');

      const languageSettings = await page.evaluate(() => {
        return localStorage.getItem('truthlens_language');
      });
      expect(languageSettings).toBe('en');
    });

    test('분석 모드 선호도 저장', async ({ page }) => {
      // Given: Pro 모드를 여러 번 사용
      for (let i = 0; i < 3; i++) {
        await page.locator('[data-testid="text-input"]').fill(`테스트 ${i + 1}`);
        await page.locator('[data-testid="mode-pro"]').click();

        await page.route('/api/analyze', route =>
          route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ aiProbability: 50 })
          })
        );

        await page.locator('[data-testid="analyze-button"]').click();
        await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible();
      }

      // When: 페이지 새로고침
      await page.reload();

      // Then: Pro 모드가 기본 선택
      await expect(page.locator('[data-testid="mode-pro"]')).toBeChecked();

      const userPreferences = await page.evaluate(() => {
        const prefs = localStorage.getItem('truthlens_preferences');
        return prefs ? JSON.parse(prefs) : null;
      });

      expect(userPreferences.preferredMode).toBe('pro');
    });

    test('사용자 설정 내보내기/가져오기', async ({ page }) => {
      // Given: 다양한 사용자 설정
      await page.locator('[data-testid="theme-toggle"]').click(); // 다크 테마
      await page.locator('[data-testid="language-toggle"]').click();
      await page.locator('[data-testid="language-en"]').click(); // 영어

      // 설정 패널 열기
      await page.locator('[data-testid="settings-menu"]').click();

      // When: 설정 내보내기
      const downloadPromise = page.waitForEvent('download');
      await page.locator('[data-testid="export-settings"]').click();

      const download = await downloadPromise;
      expect(download.suggestedFilename()).toBe('truthlens-settings.json');

      // When: 설정 초기화 후 가져오기
      await page.locator('[data-testid="reset-settings"]').click();
      await page.locator('[data-testid="confirm-reset"]').click();

      // 설정이 초기화되었는지 확인
      await expect(page.locator('body')).not.toHaveClass(/dark/);

      // 파일 업로드로 설정 복원
      const fileChooserPromise = page.waitForEvent('filechooser');
      await page.locator('[data-testid="import-settings"]').click();

      const fileChooser = await fileChooserPromise;
      await fileChooser.setFiles({
        name: 'truthlens-settings.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify({
          theme: 'dark',
          language: 'en',
          preferences: { preferredMode: 'pro' }
        }))
      });

      // Then: 설정 복원 확인
      await expect(page.locator('body')).toHaveClass(/dark/);
      await expect(page.locator('[data-testid="analyze-button"]')).toContainText('Analyze');
    });
  });

  test.describe('크로스 세션 동기화', () => {
    test('여러 탭 간 히스토리 동기화', async ({ context }) => {
      // Given: 첫 번째 탭에서 분석 수행
      const firstTab = await context.newPage();
      await firstTab.goto('/');

      await firstTab.route('/api/analyze', route =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ aiProbability: 60 })
        })
      );

      await firstTab.locator('[data-testid="text-input"]').fill('첫 번째 탭 분석');
      await firstTab.locator('[data-testid="analyze-button"]').click();
      await expect(firstTab.locator('[data-testid="analysis-result"]')).toBeVisible();

      // When: 두 번째 탭 열기
      const secondTab = await context.newPage();
      await secondTab.goto('/');

      // Then: 히스토리가 동기화됨
      await secondTab.locator('[data-testid="history-toggle"]').click();
      const historyItems = secondTab.locator('[data-testid="history-item"]');
      await expect(historyItems).toHaveCount(1);
      await expect(historyItems.first()).toContainText('첫 번째 탭 분석');

      await firstTab.close();
      await secondTab.close();
    });
  });
});

// 헬퍼 함수들
async function createMockHistory(page: Page, count: number) {
  const mockHistory = Array.from({ length: count }, (_, i) => ({
    id: `mock-${i}`,
    text: `모킹 히스토리 텍스트 ${i + 1}`,
    mode: i % 2 === 0 ? 'lite' : 'pro',
    result: {
      aiProbability: Math.floor(Math.random() * 100),
      confidence: Math.random()
    },
    timestamp: Date.now() - (i * 300000), // 5분 간격
    language: 'ko'
  }));

  await page.evaluate((history) => {
    localStorage.setItem('truthlens_analysis_history', JSON.stringify(history));
  }, mockHistory);
}

async function getStorageData(page: Page, key: string, storage: 'local' | 'session' = 'local') {
  return await page.evaluate(({ key, storage }) => {
    const storageObj = storage === 'local' ? localStorage : sessionStorage;
    const data = storageObj.getItem(key);
    return data ? JSON.parse(data) : null;
  }, { key, storage });
}