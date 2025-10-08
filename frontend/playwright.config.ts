import { defineConfig, devices } from '@playwright/test';

/**
 * TruthLens 실제 E2E 테스트 Playwright 설정
 *
 * 특징: Mock 없는 실제 백엔드 통신, 실제 네트워크 조건, 실제 성능 측정
 * 목적: 진정한 End-to-End 테스트로 실제 사용자 경험 검증
 */

// 환경별 설정
const testEnvironment = process.env.TEST_ENV || 'development';
const isCI = !!process.env.CI;

// 환경별 엔드포인트
const endpoints = {
  development: {
    frontend: 'http://localhost:3010',
    backend: 'http://localhost:8000'
  },
  staging: {
    frontend: process.env.STAGING_URL || 'https://staging.truthlens.ai',
    backend: process.env.STAGING_API || 'https://api-staging.truthlens.ai'
  },
  production: {
    frontend: process.env.PRODUCTION_URL || 'https://truthlens.ai',
    backend: process.env.PRODUCTION_API || 'https://api.truthlens.ai'
  }
};

const currentEndpoint = endpoints[testEnvironment as keyof typeof endpoints] || endpoints.development;

export default defineConfig({
  // 테스트 디렉터리 및 파일 설정
  testDir: './tests/e2e',
  testMatch: '**/*.spec.ts',

  // 실제 백엔드 통합을 위한 글로벌 설정
  globalSetup: './tests/e2e/global-setup.ts',
  globalTeardown: './tests/e2e/global-teardown.ts',

  // 실제 환경에 적합한 타임아웃 설정
  timeout: isCI ? 60 * 1000 : 30 * 1000, // CI에서 더 긴 타임아웃
  expect: {
    timeout: isCI ? 15 * 1000 : 10 * 1000, // 실제 API 응답 대기
    toHaveScreenshot: {
      threshold: 0.2,
      maxDiffPixels: 100
    }
  },

  // 실제 환경에 최적화된 병렬 설정
  fullyParallel: true,
  forbidOnly: !!isCI,
  retries: isCI ? 3 : 1, // 실제 네트워크 환경에서 재시도 필요
  workers: isCI ? 2 : 4, // CI에서는 안정성 우선

  // 실제 환경 테스트 리포트
  reporter: [
    ['html', {
      outputFolder: 'test-results/playwright-report',
      open: isCI ? 'never' : 'on-failure'
    }],
    ['json', { outputFile: 'test-results/e2e-results.json' }],
    ['junit', { outputFile: 'test-results/e2e-junit.xml' }],
    ['line'],
    // CI 환경별 리포터
    ...(isCI ? [
      ['github'] as const,
      ['blob'] as const
    ] : [])
  ],

  // 실제 환경 기본 설정
  use: {
    // 실제 프론트엔드 URL
    baseURL: currentEndpoint.frontend,

    // 실제 환경 아티팩트 수집
    trace: isCI ? 'retain-on-failure' : 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',

    // 실제 사용자 환경 시뮬레이션
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',

    // 접근성 테스트 기본 설정
    reducedMotion: 'no-preference', // 실제 환경 기본값

    // 실제 네트워크 환경 설정
    ignoreHTTPSErrors: testEnvironment === 'development',
    acceptDownloads: true,

    // 실제 사용자 에이전트
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36 TruthLens-E2E-Test',

    // 표준 뷰포트
    viewport: { width: 1280, height: 720 },

    // 실제 API 통신을 위한 헤더
    extraHTTPHeaders: {
      'Accept-Language': 'ko-KR,ko;q=0.9,en;q=0.8',
      'X-Test-Environment': testEnvironment
    }
  },

  // 실제 사용 시나리오별 프로젝트 설정
  projects: [
    // 1. 실제 백엔드 통합 테스트 (주요 브라우저)
    {
      name: 'real-backend-chrome',
      use: {
        ...devices['Desktop Chrome'],
        channel: isCI ? undefined : 'chrome'
      },
      testMatch: ['**/01-real-backend-integration.spec.ts']
    },

    {
      name: 'real-backend-firefox',
      use: devices['Desktop Firefox'],
      testMatch: ['**/01-real-backend-integration.spec.ts']
    },

    {
      name: 'real-backend-safari',
      use: devices['Desktop Safari'],
      testMatch: ['**/01-real-backend-integration.spec.ts']
    },

    // 2. 크로스 브라우저 실제 시나리오
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        channel: isCI ? undefined : 'chrome'
      },
      testMatch: ['**/02-cross-browser-real-scenarios.spec.ts']
    },

    {
      name: 'firefox',
      use: devices['Desktop Firefox'],
      testMatch: ['**/02-cross-browser-real-scenarios.spec.ts']
    },

    {
      name: 'webkit',
      use: devices['Desktop Safari'],
      testMatch: ['**/02-cross-browser-real-scenarios.spec.ts']
    },

    // 3. 실제 네트워크 조건 테스트
    {
      name: 'network-conditions',
      use: {
        ...devices['Desktop Chrome'],
        // 네트워크 조건은 테스트 내에서 동적으로 설정
      },
      testMatch: ['**/03-real-network-conditions.spec.ts']
    },

    // 4. 실제 접근성 준수 검증
    {
      name: 'accessibility',
      use: {
        ...devices['Desktop Chrome'],
        // 접근성 테스트 최적화
        reducedMotion: 'reduce',
        forcedColors: 'none', // 실제 환경에서 동적 전환 테스트
        colorScheme: 'light' // 기본값에서 시작
      },
      testMatch: ['**/04-real-accessibility-compliance.spec.ts']
    },

    // 5. 실제 환경 성능 측정
    {
      name: 'performance',
      use: {
        ...devices['Desktop Chrome'],
        // 성능 측정 최적화 설정
        launchOptions: {
          args: [
            '--enable-precise-memory-info',
            '--enable-automation',
            '--disable-background-networking',
            '--disable-background-timer-throttling',
            '--disable-backgrounding-occluded-windows',
            '--disable-renderer-backgrounding',
            '--disable-features=TranslateUI,BlinkGenPropertyTrees',
            '--disable-default-apps',
            '--disable-extensions',
            '--disable-sync',
            '--metrics-recording-only',
            '--no-first-run'
          ]
        }
      },
      testMatch: ['**/05-performance-real-world.spec.ts']
    },

    // 6. CI/CD 안정성 테스트
    {
      name: 'ci-integration',
      use: {
        ...devices['Desktop Chrome'],
        // CI 환경 최적화
        actionTimeout: 15 * 1000,
        navigationTimeout: 30 * 1000
      },
      testMatch: ['**/06-ci-cd-integration.spec.ts']
    },

    // 모바일 실제 시나리오 테스트
    {
      name: 'mobile-chrome',
      use: {
        ...devices['Pixel 5'],
        locale: 'ko-KR',
        timezoneId: 'Asia/Seoul'
      },
      testMatch: [
        '**/01-real-backend-integration.spec.ts',
        '**/02-cross-browser-real-scenarios.spec.ts'
      ]
    },

    {
      name: 'mobile-safari',
      use: {
        ...devices['iPhone 13'],
        locale: 'ko-KR',
        timezoneId: 'Asia/Seoul'
      },
      testMatch: [
        '**/01-real-backend-integration.spec.ts',
        '**/02-cross-browser-real-scenarios.spec.ts'
      ]
    },

    // 태블릿 테스트
    {
      name: 'tablet',
      use: {
        ...devices['iPad Pro'],
        locale: 'ko-KR',
        timezoneId: 'Asia/Seoul'
      },
      testMatch: ['**/02-cross-browser-real-scenarios.spec.ts']
    }
  ],

  // 실제 서버 환경 설정
  webServer: testEnvironment === 'development' ? [
    {
      // 프론트엔드 개발 서버
      command: 'pnpm run dev',
      port: 3010,
      reuseExistingServer: !isCI,
      timeout: 120 * 1000,
      env: {
        NODE_ENV: 'test',
        VITE_API_URL: 'http://localhost:8000'
      }
    }
    // 주의: 백엔드는 실제 서버를 사용 (Mock 없음)
    // 백엔드 서버가 별도로 실행되어야 함
  ] : [],

  // 아티팩트 출력 설정
  outputDir: 'test-results/playwright-artifacts',

  // 환경별 추가 설정
  ...(isCI && {
    // CI 환경 최적화
    use: {
      trace: 'retain-on-failure',
      screenshot: 'only-on-failure',
      video: 'retain-on-failure'
    },
    timeout: 90 * 1000, // CI에서 더 긴 타임아웃
    expect: {
      timeout: 20 * 1000 // CI에서 API 응답 더 길게 대기
    }
  }),

  ...(testEnvironment === 'development' && !isCI && {
    // 로컬 개발 환경 디버깅 최적화
    use: {
      headless: false,
      devtools: true,
      slowMo: 500
    },
    workers: 1,
    timeout: 0 // 디버깅 시 타임아웃 없음
  })
});

// 환경별 설정 로깅
console.log(`🔧 E2E 테스트 설정:`);
console.log(`  - 환경: ${testEnvironment}`);
console.log(`  - CI: ${isCI}`);
console.log(`  - 프론트엔드: ${currentEndpoint.frontend}`);
console.log(`  - 백엔드: ${currentEndpoint.backend}`);
console.log(`  - 재시도: ${isCI ? 3 : 1}회`);
console.log(`  - 워커: ${isCI ? 2 : 4}개`);

if (testEnvironment === 'development') {
  console.log(`⚠️  개발 환경: 백엔드 서버가 ${currentEndpoint.backend}에서 실행되어야 합니다.`);
}