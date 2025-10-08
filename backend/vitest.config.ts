import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

/**
 * Vitest 테스트 프레임워크 설정
 * TruthLens 백엔드 - TDD 및 고품질 테스트 환경 구성
 *
 * 기능:
 * - TypeScript 지원 및 경로 매핑
 * - 커버리지 측정 (목표: 전체 80%, 핵심 100%)
 * - 병렬 테스트 실행
 * - 테스트 환경 분리
 */
export default defineConfig({
  test: {
    // 테스트 실행 환경
    environment: 'node',

    // 병렬 실행 설정
    pool: 'threads',
    poolOptions: {
      threads: {
        singleThread: false,
        maxThreads: 4,
        minThreads: 1,
      },
    },

    // 글로벌 설정
    globals: true,
    clearMocks: true,
    restoreMocks: true,

    // 테스트 파일 패턴
    include: [
      'tests/**/*.{test,spec}.{js,ts}',
      'src/**/*.{test,spec}.{js,ts}',
    ],
    exclude: [
      'node_modules/**',
      'dist/**',
      'coverage/**',
    ],

    // 테스트 타임아웃
    testTimeout: 15000, // 15초
    hookTimeout: 15000, // 15초

    // 커버리지 설정 - 품질 목표 달성
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov', 'json-summary'],
      reportsDirectory: './coverage',

      // 커버리지 포함/제외 파일
      include: ['src/**/*.ts'],
      exclude: [
        'src/**/*.{test,spec}.ts',
        'src/**/*.d.ts',
        'src/types/**',
        'node_modules/**',
        'dist/**',
      ],

      // 커버리지 임계값 (헌법 요구사항)
      thresholds: {
        global: {
          branches: 80,
          functions: 80,
          lines: 80,
          statements: 80,
        },
        // 핵심 모듈은 100% 커버리지
        'src/services/**': {
          branches: 100,
          functions: 100,
          lines: 100,
          statements: 100,
        },
        'src/middleware/security.ts': {
          branches: 100,
          functions: 100,
          lines: 100,
          statements: 100,
        },
        'src/middleware/validation.ts': {
          branches: 100,
          functions: 100,
          lines: 100,
          statements: 100,
        },
      },

      // 커버리지 체크 실패 시 빌드 실패
      skipFull: false,
      all: true,
    },

    // 리포터 설정
    reporter: [
      'default',
      'verbose',
      'json',
      'html',
    ],
    outputFile: {
      json: './coverage/vitest-report.json',
      html: './coverage/vitest-report.html',
    },

    // 성능 모니터링
    logHeapUsage: true,
    isolate: true,

    // 테스트 설정 파일 (삭제된 파일 제거)
    // setupFiles: ['./tests/helpers/setup.ts'],

    // 환경 변수
    env: {
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
    },

    // 워치 모드 설정
    watch: false,
    watchExclude: [
      'node_modules/**',
      'dist/**',
      'coverage/**',
    ],
  },

  // 경로 해석 설정 (tsconfig와 동일)
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      '@/models': resolve(__dirname, './src/models'),
      '@/services': resolve(__dirname, './src/services'),
      '@/routes': resolve(__dirname, './src/routes'),
      '@/middleware': resolve(__dirname, './src/middleware'),
      '@/utils': resolve(__dirname, './src/utils'),
      '@/types': resolve(__dirname, './src/types'),
    },
  },

  // esbuild 설정 (빠른 TypeScript 컴파일)
  esbuild: {
    target: 'node20',
    format: 'esm',
  },
});