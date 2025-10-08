/**
 * TruthLens E2E 테스트 글로벌 설정
 *
 * 의도: 모든 E2E 테스트 실행 전 공통 환경 설정 수행
 * 전제: Playwright 테스트 실행 환경
 * 한계: 환경별 차이는 별도 설정 파일에서 관리 필요
 * 대안: 환경 변수를 통한 동적 설정 지원
 */

import { FullConfig, chromium, firefox, webkit } from '@playwright/test';
import path from 'path';

async function globalSetup(config: FullConfig) {
  console.log('🚀 TruthLens E2E 테스트 환경 설정 시작...');

  // 환경 변수 검증
  validateEnvironment();

  // 테스트 데이터 디렉터리 생성
  await createTestDirectories();

  // 브라우저별 기본 설정 검증
  await validateBrowsers();

  // Mock 서버 기본 상태 확인
  await setupMockDataFiles();

  // 성능 기준선 설정
  await setupPerformanceBaselines();

  console.log('✅ TruthLens E2E 테스트 환경 설정 완료');
}

function validateEnvironment() {
  console.log('🔍 환경 변수 검증 중...');

  const requiredEnvVars = [
    'NODE_ENV',
  ];

  const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);

  if (missingVars.length > 0) {
    console.warn(`⚠️  누락된 환경 변수: ${missingVars.join(', ')}`);
    console.log('기본값으로 설정합니다.');

    // 기본값 설정
    process.env.NODE_ENV = process.env.NODE_ENV || 'test';
    process.env.FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';
    process.env.API_URL = process.env.API_URL || 'http://localhost:8000';
  }

  // 테스트 환경별 설정
  const testEnv = process.env.TEST_ENV || 'local';
  console.log(`📋 테스트 환경: ${testEnv}`);

  switch (testEnv) {
    case 'ci':
      process.env.HEADLESS = 'true';
      process.env.WORKERS = '1';
      break;
    case 'staging':
      process.env.FRONTEND_URL = 'https://staging.truthlens.app';
      process.env.API_URL = 'https://api-staging.truthlens.app';
      break;
    case 'production':
      console.warn('⚠️  프로덕션 환경에서 테스트 실행 중!');
      process.env.FRONTEND_URL = 'https://truthlens.app';
      process.env.API_URL = 'https://api.truthlens.app';
      break;
  }

  console.log(`🌐 Frontend URL: ${process.env.FRONTEND_URL}`);
  console.log(`🔧 API URL: ${process.env.API_URL}`);
}

async function createTestDirectories() {
  console.log('📁 테스트 디렉터리 생성 중...');

  const fs = await import('fs');
  const directories = [
    'test-results',
    'test-results/screenshots',
    'test-results/videos',
    'test-results/traces',
    'test-results/reports',
    'test-results/performance',
    'test-data',
    'test-data/fixtures',
    'test-data/mocks'
  ];

  for (const dir of directories) {
    const fullPath = path.join(process.cwd(), dir);
    if (!fs.existsSync(fullPath)) {
      fs.mkdirSync(fullPath, { recursive: true });
      console.log(`  ✓ 생성됨: ${dir}`);
    }
  }
}

async function validateBrowsers() {
  console.log('🌐 브라우저 유효성 검사 중...');

  const browsers = [
    { name: 'Chromium', launcher: chromium },
    { name: 'Firefox', launcher: firefox },
    { name: 'WebKit', launcher: webkit }
  ];

  for (const { name, launcher } of browsers) {
    try {
      const browser = await launcher.launch({ headless: true });
      await browser.close();
      console.log(`  ✓ ${name} 사용 가능`);
    } catch (error) {
      console.warn(`  ⚠️ ${name} 설정 오류: ${error}`);
    }
  }
}

async function setupMockDataFiles() {
  console.log('📦 Mock 데이터 파일 설정 중...');

  const fs = await import('fs');

  // 기본 사용자 설정 Mock 데이터
  const defaultUserSettings = {
    theme: 'light',
    language: 'ko',
    preferredMode: 'lite',
    notifications: true,
    historyEnabled: true,
    maxHistoryItems: 50
  };

  const userSettingsPath = path.join(process.cwd(), 'test-data/fixtures/user-settings.json');
  if (!fs.existsSync(userSettingsPath)) {
    fs.writeFileSync(userSettingsPath, JSON.stringify(defaultUserSettings, null, 2));
    console.log('  ✓ 사용자 설정 Mock 데이터 생성');
  }

  // 분석 결과 샘플 데이터
  const sampleAnalysisResults = [
    {
      id: 'sample-1',
      text: '한국어 샘플 텍스트입니다.',
      mode: 'lite',
      result: {
        aiProbability: 25,
        confidence: 0.85,
        textMetrics: {
          wordCount: 4,
          sentenceCount: 1,
          avgWordsPerSentence: 4
        }
      },
      timestamp: Date.now() - 3600000,
      language: 'ko'
    },
    {
      id: 'sample-2',
      text: 'English sample text for testing purposes.',
      mode: 'pro',
      result: {
        aiProbability: 75,
        confidence: 0.92,
        textMetrics: {
          wordCount: 6,
          sentenceCount: 1,
          avgWordsPerSentence: 6
        },
        segments: [
          {
            text: 'English sample text for testing purposes.',
            aiProbability: 75,
            start: 0,
            end: 41
          }
        ],
        suggestions: [
          {
            type: 'naturalness',
            text: 'Consider using more conversational language',
            severity: 'low'
          }
        ]
      },
      timestamp: Date.now() - 1800000,
      language: 'en'
    }
  ];

  const analysisDataPath = path.join(process.cwd(), 'test-data/fixtures/analysis-results.json');
  if (!fs.existsSync(analysisDataPath)) {
    fs.writeFileSync(analysisDataPath, JSON.stringify(sampleAnalysisResults, null, 2));
    console.log('  ✓ 분석 결과 샘플 데이터 생성');
  }

  // API 응답 템플릿
  const apiTemplates = {
    analyzeSuccess: {
      id: '{{id}}',
      textHash: '{{textHash}}',
      aiProbability: '{{aiProbability}}',
      confidence: '{{confidence}}',
      processingTimeMs: '{{processingTimeMs}}',
      language: '{{language}}',
      textMetrics: {
        wordCount: '{{wordCount}}',
        sentenceCount: '{{sentenceCount}}',
        avgWordsPerSentence: '{{avgWordsPerSentence}}'
      }
    },
    analyzeError: {
      error: '{{errorType}}',
      message: '{{errorMessage}}',
      timestamp: '{{timestamp}}',
      path: '/api/analyze'
    },
    modelsResponse: {
      models: [
        {
          id: 'truthlens-ko-lite',
          name: 'TruthLens Korean Lite',
          version: '1.2.0',
          language: 'ko',
          mode: 'lite',
          accuracy: 0.85
        },
        {
          id: 'truthlens-ko-pro',
          name: 'TruthLens Korean Pro',
          version: '1.2.0',
          language: 'ko',
          mode: 'pro',
          accuracy: 0.92
        }
      ],
      status: 'healthy'
    }
  };

  const templatesPath = path.join(process.cwd(), 'test-data/mocks/api-templates.json');
  if (!fs.existsSync(templatesPath)) {
    fs.writeFileSync(templatesPath, JSON.stringify(apiTemplates, null, 2));
    console.log('  ✓ API 응답 템플릿 생성');
  }
}

async function setupPerformanceBaselines() {
  console.log('📊 성능 기준선 설정 중...');

  const fs = await import('fs');

  const performanceBaselines = {
    pageLoad: {
      target: 3000,
      warning: 2500,
      critical: 4000
    },
    liteAnalysis: {
      target: 2000,
      warning: 1500,
      critical: 3000
    },
    proAnalysis: {
      target: 5000,
      warning: 4000,
      critical: 7000
    },
    memoryUsage: {
      target: 50 * 1024 * 1024, // 50MB
      warning: 40 * 1024 * 1024,
      critical: 80 * 1024 * 1024
    },
    bundleSize: {
      js: {
        target: 500 * 1024, // 500KB
        warning: 400 * 1024,
        critical: 800 * 1024
      },
      css: {
        target: 100 * 1024, // 100KB
        warning: 80 * 1024,
        critical: 150 * 1024
      }
    },
    coreWebVitals: {
      lcp: { target: 2500, warning: 2000, critical: 4000 },
      fid: { target: 100, warning: 75, critical: 300 },
      cls: { target: 0.1, warning: 0.05, critical: 0.25 }
    }
  };

  const baselinesPath = path.join(process.cwd(), 'test-data/performance-baselines.json');
  if (!fs.existsSync(baselinesPath)) {
    fs.writeFileSync(baselinesPath, JSON.stringify(performanceBaselines, null, 2));
    console.log('  ✓ 성능 기준선 파일 생성');
  }

  // CI 환경에서는 이전 성능 데이터 로드 시도
  if (process.env.CI) {
    try {
      const historyPath = path.join(process.cwd(), 'test-results/performance/history.json');
      if (fs.existsSync(historyPath)) {
        const history = JSON.parse(fs.readFileSync(historyPath, 'utf-8'));
        console.log(`  📈 이전 성능 데이터 로드됨 (${history.length}개 기록)`);
      }
    } catch (error) {
      console.log('  ℹ️  이전 성능 데이터 없음 (첫 번째 실행)');
    }
  }
}

// 환경별 브라우저 설정 조정
function adjustBrowserSettings() {
  const testEnv = process.env.TEST_ENV || 'local';

  const browserSettings = {
    local: {
      headless: false,
      devtools: true,
      slowMo: 0
    },
    ci: {
      headless: true,
      devtools: false,
      slowMo: 0
    },
    debug: {
      headless: false,
      devtools: true,
      slowMo: 500
    }
  };

  return browserSettings[testEnv] || browserSettings.local;
}

// 테스트 데이터 정리 (선택적)
async function cleanupTestData() {
  if (process.env.CLEANUP_TEST_DATA === 'true') {
    console.log('🧹 이전 테스트 데이터 정리 중...');

    const fs = await import('fs');
    const directories = [
      'test-results/screenshots',
      'test-results/videos',
      'test-results/traces'
    ];

    for (const dir of directories) {
      const fullPath = path.join(process.cwd(), dir);
      if (fs.existsSync(fullPath)) {
        const files = fs.readdirSync(fullPath);
        for (const file of files) {
          fs.unlinkSync(path.join(fullPath, file));
        }
        console.log(`  🗑️  ${dir} 정리 완료 (${files.length}개 파일)`);
      }
    }
  }
}

// 헬스체크 수행
async function performHealthCheck() {
  console.log('🏥 서비스 헬스체크 수행 중...');

  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
  const apiUrl = process.env.API_URL || 'http://localhost:8000';

  // Frontend 헬스체크는 실제 테스트에서 수행
  console.log(`  📍 Frontend: ${frontendUrl} (테스트에서 검증)`);

  // API 헬스체크 (실제 서버가 있는 경우만)
  if (process.env.TEST_ENV !== 'local') {
    try {
      const { default: fetch } = await import('node-fetch');
      const response = await fetch(`${apiUrl}/health`);

      if (response.ok) {
        console.log('  ✅ API 서버 응답 정상');
      } else {
        console.warn(`  ⚠️  API 서버 응답 이상: ${response.status}`);
      }
    } catch (error) {
      console.log('  ℹ️  API 서버 연결 불가 (Mock 서버 사용 예정)');
    }
  }
}

// 테스트 실행 통계 초기화
function initializeTestStats() {
  const stats = {
    startTime: new Date().toISOString(),
    environment: process.env.TEST_ENV || 'local',
    browsers: [],
    totalTests: 0,
    passedTests: 0,
    failedTests: 0,
    skippedTests: 0
  };

  const fs = require('fs');
  const statsPath = path.join(process.cwd(), 'test-results/stats.json');
  fs.writeFileSync(statsPath, JSON.stringify(stats, null, 2));

  console.log('📊 테스트 통계 추적 초기화');
}

export default globalSetup;