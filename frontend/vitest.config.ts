/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'path';

/**
 * TruthLens 프론트엔드 Vitest 설정 (통합 테스트 포함)
 *
 * 의도: React+TypeScript 프로젝트의 단위/통합 테스트 환경 구성
 * 전제: jsdom 환경에서 DOM 조작 및 실제 API 통합 테스트 수행
 * 한계: E2E 테스트는 별도 Playwright로 처리
 * 특징: Mock 금지, 실제 백엔드 통합 테스트, 성능 검증
 */
export default defineConfig({
  plugins: [react(), tailwindcss()],

  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      '@/components': resolve(__dirname, './src/components'),
      '@/lib': resolve(__dirname, './src/shared/lib'),
      '@/utils': resolve(__dirname, './src/shared/utils'),
      '@/api': resolve(__dirname, './src/shared/api'),
      '@/types': resolve(__dirname, './src/shared/types'),
      '@/stores': resolve(__dirname, './src/app/stores'),
      '@/mcp': resolve(__dirname, './src/mcp'),
      '@/pages': resolve(__dirname, './src/pages'),
      '@/widgets': resolve(__dirname, './src/widgets'),
      '@/shared': resolve(__dirname, './src/shared')
    }
  },

  test: {
    // 글로벌 설정
    globals: true,
    environment: 'jsdom',
    setupFiles: [
      './tests/setup.ts', // 기존 설정 유지 (실제 API 통합 테스트용)
      './tests/setup-enhanced.ts', // 새로운 확장 설정 (MSW + 접근성 + 한국어 UI)
    ],

    // 테스트 수행 설정 (통합 테스트를 위해 연장)
    testTimeout: 60000, // 60초 (실제 API 호출 고려)
    hookTimeout: 10000, // 10초
    teardownTimeout: 5000, // 5초

    // 파일 인식 패턴 (통합 테스트 포함)
    include: [
      'src/**/*.{test,spec}.{js,ts,jsx,tsx}',
      'tests/**/*.{test,spec}.{js,ts,jsx,tsx}',
      'src/tests/**/*.{test,spec}.{js,ts,jsx,tsx}'
    ],
    exclude: [
      'node_modules',
      'dist',
      'build',
      'coverage',
      'tests/e2e/**'
    ],

    // 환경 변수 설정
    env: {
      VITE_API_BASE_URL: 'http://localhost:8000',
      VITE_TEST_API_URL: 'http://localhost:8000',
      VITE_API_TIMEOUT: '30000',
      VITE_RETRY_ATTEMPTS: '2',
      NODE_ENV: 'test'
    },

    // 커버리지 리포트 (통합 테스트 포함)
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      reportsDirectory: './coverage',
      exclude: [
        'node_modules/',
        'tests/setup.ts',
        'tests/helpers/**',
        '**/*.d.ts',
        '**/*.config.{js,ts}',
        'src/main.tsx',
        'src/**/*.stories.{js,ts,jsx,tsx}',
        'src/tests/**/*.test.{ts,tsx}', // 테스트 파일 자체 제외
        'src/**/*.mock.{ts,tsx}' // Mock 파일 제외
      ],
      // 커버리지 임계치 (통합 테스트 포함하여 강화)
      thresholds: {
        global: {
          branches: 85, // 85% (통합 테스트로 향상)
          functions: 85,
          lines: 85,
          statements: 85
        },
        // 핵심 API 경로: 95% (실제 통합 테스트로 검증)
        './src/shared/api/**': {
          branches: 95,
          functions: 95,
          lines: 95,
          statements: 95
        },
        // 차트 컴포넌트: 90% (성능 테스트 포함)
        './src/shared/ui/charts/**': {
          branches: 90,
          functions: 90,
          lines: 90,
          statements: 90
        },
        // MCP 모듈: 100%
        './src/mcp/**': {
          branches: 100,
          functions: 100,
          lines: 100,
          statements: 100
        }
      }
    },

    // 실행 최적화 (통합 테스트 고려)
    pool: 'threads',
    poolOptions: {
      threads: {
        singleThread: false,
        minThreads: 2,
        maxThreads: 6 // 통합 테스트를 위해 증가
      }
    },

    // 에러 처리
    passWithNoTests: false,
    allowOnly: process.env.NODE_ENV !== 'production',

    // 리포터 설정 (통합 테스트 결과 포함)
    reporter: ['default', 'json', 'html', 'junit'],
    outputFile: {
      json: './test-results/vitest-results.json',
      html: './test-results/vitest-report.html',
      junit: './test-results/junit.xml'
    },

    // 병렬 실행 설정
    sequence: {
      concurrent: true,
      shuffle: false // 통합 테스트의 일관성을 위해 순서 유지
    },

    // 재시도 설정 (네트워크 불안정성 고려)
    retry: 2,

    // 워치 모드 설정
    watch: {
      include: [
        'src/**/*.{ts,tsx}',
        'tests/**/*.{ts,tsx}'
      ],
      exclude: [
        'node_modules/**',
        'dist/**',
        'coverage/**'
      ]
    }
  },

  // 빌드 최적화 (통합 테스트 종속성 포함)
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      '@testing-library/react',
      '@testing-library/jest-dom',
      '@testing-library/user-event',
      '@tanstack/react-query',
      'react-hot-toast',
      'chart.js',
      'react-chartjs-2',
      'zod'
    ]
  },

  // 개발 모드 설정
  define: {
    __DEV__: JSON.stringify(process.env.NODE_ENV === 'development'),
    __TEST__: JSON.stringify(process.env.NODE_ENV === 'test'),
    __INTEGRATION_TEST__: JSON.stringify(true),
    'process.env.VITE_API_BASE_URL': JSON.stringify('http://localhost:8000'),
    'process.env.VITE_TEST_API_URL': JSON.stringify('http://localhost:8000')
  },

  // 서버 설정 (통합 테스트용)
  server: {
    host: true,
    port: 5173,
    strictPort: false
  }
});