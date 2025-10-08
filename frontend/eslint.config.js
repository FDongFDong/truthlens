import js from '@eslint/js';
import tseslint from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';

/**
 * TruthLens 프론트엔드 ESLint 설정
 *
 * 의도: 한국어 프로젝트에 최적화된 React+TypeScript 린팅 규칙
 * 전제: ESLint 9.x flat config 형식 사용, 개발 편의성 중심
 * 한계: 일부 플러그인의 flat config 호환성 제한
 * 대안: 단계적으로 엄격함 증가 가능
 */
const config = [
  {
    ignores: [
      'dist/**',
      'dist-node/**',
      'build/**',
      'node_modules/**',
      'coverage/**',
      '*.config.js',
      '*.config.ts',
      'test-results/**',
      'playwright-report/**',
      'tests/e2e/**/*',
      '**/*.test.*',
      '**/*.spec.*'
    ]
  },

  // JavaScript 기본 규칙
  js.configs.recommended,

  // Node.js 설정 파일들 (CommonJS 환경)
  {
    files: ['**/*.config.js', '**/*.config.ts', 'vite.config.*', 'playwright.config.*', 'tailwind.config.*'],
    languageOptions: {
      globals: {
        process: 'readonly',
        require: 'readonly',
        __dirname: 'readonly',
        __filename: 'readonly',
        module: 'writable',
        exports: 'writable',
        console: 'readonly',
        Buffer: 'readonly',
        global: 'readonly'
      },
      ecmaVersion: 'latest',
      sourceType: 'module'
    },
    rules: {
      'no-console': 'off',
      'no-undef': 'off'  // 설정 파일에서는 undef 검사 완전 해제
    }
  },

  // TypeScript 파일 설정
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
        ecmaFeatures: {
          jsx: true
        }
        // project 옵션 제거하여 type-aware 규칙 비활성화
      },
      globals: {
        // 브라우저 환경
        console: 'readonly',
        window: 'readonly',
        document: 'readonly',
        navigator: 'readonly',
        Window: 'readonly',
        Document: 'readonly',
        WindowEventMap: 'readonly',
        AddEventListenerOptions: 'readonly',
        localStorage: 'readonly',
        sessionStorage: 'readonly',
        fetch: 'readonly',
        // 브라우저 타이머/이벤트 API
        setTimeout: 'readonly',
        setInterval: 'readonly',
        clearTimeout: 'readonly',
        clearInterval: 'readonly',
        // 브라우저 타입들
        URLSearchParams: 'readonly',
        KeyboardEvent: 'readonly',
        MouseEvent: 'readonly',
        TouchEvent: 'readonly',
        Event: 'readonly',
        EventListener: 'readonly',
        HTMLElement: 'readonly',
        HTMLInputElement: 'readonly',
        HTMLButtonElement: 'readonly',
        HTMLCanvasElement: 'readonly',
        HTMLDivElement: 'readonly',
        HTMLTextAreaElement: 'readonly',
        HTMLAnchorElement: 'readonly',
        HTMLFormElement: 'readonly',
        Element: 'readonly',
        File: 'readonly',
        FileList: 'readonly',
        FormData: 'readonly',
        Image: 'readonly',
        MediaQueryList: 'readonly',
        MediaQueryListEvent: 'readonly',
        Performance: 'readonly',
        CompositionEvent: 'readonly',
        CompositionEventInit: 'readonly',
        // 브라우저 Fetch API 타입들
        RequestInit: 'readonly',
        Response: 'readonly',
        Request: 'readonly',
        Headers: 'readonly',
        AbortController: 'readonly',
        AbortSignal: 'readonly',
        DOMException: 'readonly',
        // 브라우저 Canvas API
        CanvasRenderingContext2D: 'readonly',
        CanvasGradient: 'readonly',
        // 브라우저 Observer API
        IntersectionObserver: 'readonly',
        IntersectionObserverCallback: 'readonly',
        IntersectionObserverInit: 'readonly',
        ResizeObserver: 'readonly',
        PerformanceObserver: 'readonly',
        PerformanceNavigationTiming: 'readonly',
        PerformanceResourceTiming: 'readonly',
        // 브라우저 이벤트/타이머 API
        CustomEvent: 'readonly',
        requestAnimationFrame: 'readonly',
        cancelAnimationFrame: 'readonly',
        alert: 'readonly',
        // 브라우저 인코딩/크립토 API
        XMLSerializer: 'readonly',
        TextEncoder: 'readonly',
        btoa: 'readonly',
        atob: 'readonly',
        crypto: 'readonly',
        performance: 'readonly',
        // 브라우저 파일/URL API
        Blob: 'readonly',
        URL: 'readonly',
        // React 환경
        React: 'readonly',
        JSX: 'readonly',
        // Node.js 환경 (일부 파일에서 필요)
        process: 'readonly',
        NodeJS: 'readonly',
        // 개발 환경 변수
        __DEV__: 'readonly',
        // Vite 환경 변수
        import: 'readonly'
      }
    },
    plugins: {
      '@typescript-eslint': tseslint,
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh
    },
    rules: {
      // TypeScript 기본 규칙만 사용 (type-aware 규칙 제외)
      ...tseslint.configs.recommended.rules,

      // React Hooks 규칙을 완화
      'react-hooks/rules-of-hooks': 'error',  // 필수 규칙만 유지
      'react-hooks/exhaustive-deps': 'warn',  // 의존성 배열 규칙 완화

      // React Refresh 규칙
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true }
      ],

      // TypeScript 규칙 대폭 완화
      '@typescript-eslint/no-unused-vars': 'off',  // 완전히 끔
      '@typescript-eslint/prefer-nullish-coalescing': 'off',
      '@typescript-eslint/prefer-optional-chain': 'off',
      '@typescript-eslint/no-unnecessary-type-assertion': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/explicit-module-boundary-types': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',

      // 타입 관련 규칙 완전히 끔
      '@typescript-eslint/no-empty-object-type': 'off',
      '@typescript-eslint/no-empty-interface': 'off',

      // 패턴 관련 규칙 완화
      'no-empty-pattern': 'off',

      // 프로토타입 관련 규칙 완화
      'no-prototype-builtins': 'off',

      // switch/case 관련 규칙 완화
      'no-case-declarations': 'off',

      // 일반 JavaScript/코딩 규칙 - 필수만 유지
      'no-console': 'off',  // 콘솔 사용 허용
      'no-debugger': 'warn',
      'no-alert': 'warn',
      'prefer-const': 'warn',
      'no-var': 'error',  // var 사용 금지만 유지
      'object-shorthand': 'off',
      'prefer-template': 'off',
      'prefer-arrow-callback': 'off',
      'arrow-parens': 'off',
      'arrow-spacing': 'off',

      // Import/Export 규칙 완전히 끔
      'no-duplicate-imports': 'off',
      'sort-imports': 'off',

      // 한국어 주석 허용
      'spaced-comment': 'off'  // 주석 스타일 강제 안함
    },

    settings: {
      react: {
        version: 'detect'
      }
    }
  },

  // 테스트 파일 설정 - 모든 규칙 끔
  {
    files: ['**/*.{test,spec}.{ts,tsx}', '**/tests/**/*.{ts,tsx}'],
    languageOptions: {
      globals: {
        describe: 'readonly',
        it: 'readonly',
        test: 'readonly',
        expect: 'readonly',
        vi: 'readonly',
        beforeEach: 'readonly',
        afterEach: 'readonly',
        beforeAll: 'readonly',
        afterAll: 'readonly',
        global: 'writable',
        require: 'readonly'
      }
    },
    rules: {
      // 테스트 파일에서는 모든 규칙 해제
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
      'no-console': 'off',
      'no-empty-pattern': 'off',
      'react-hooks/exhaustive-deps': 'off',
      'no-prototype-builtins': 'off',
      'no-case-declarations': 'off'
    }
  }
];

export default config;
