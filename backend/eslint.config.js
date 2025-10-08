import js from '@eslint/js';
import typescript from '@typescript-eslint/eslint-plugin';
import typescriptParser from '@typescript-eslint/parser';
import prettier from 'eslint-plugin-prettier';
import prettierConfig from 'eslint-config-prettier';

/**
 * ESLint 설정 - TruthLens 백엔드
 * TypeScript + Express.js 환경에 최적화
 * 보안, 성능, 가독성을 고려한 엄격한 규칙 적용
 */
export default [
  // JavaScript 기본 권장 규칙
  js.configs.recommended,

  // 기본 설정
  {
    files: ['**/*.{js,ts}'],
    languageOptions: {
      parser: typescriptParser,
      parserOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        project: './tsconfig.json',
      },
      globals: {
        // Node.js core globals
        console: 'readonly',
        process: 'readonly',
        Buffer: 'readonly',
        __dirname: 'readonly',
        __filename: 'readonly',
        global: 'readonly',
        NodeJS: 'readonly',

        // Node.js timer functions
        setTimeout: 'readonly',
        setInterval: 'readonly',
        clearTimeout: 'readonly',
        clearInterval: 'readonly',
        setImmediate: 'readonly',
        clearImmediate: 'readonly',

        // Node.js performance API
        performance: 'readonly',

        // CommonJS globals (for legacy compatibility)
        require: 'readonly',
        module: 'readonly',
        exports: 'readonly',

        // Vitest globals for testing
        vi: 'readonly',
        describe: 'readonly',
        it: 'readonly',
        test: 'readonly',
        expect: 'readonly',
        beforeEach: 'readonly',
        afterEach: 'readonly',
        beforeAll: 'readonly',
        afterAll: 'readonly',
      },
    },
    plugins: {
      '@typescript-eslint': typescript,
      prettier,
    },
    rules: {
      // TypeScript 권장 규칙
      ...typescript.configs.recommended.rules,
      // ...typescript.configs['recommended-requiring-type-checking'].rules, // project 설정 비활성화로 임시 비활성화

      // Unused variables 설정 (underscore prefix 허용)
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],

      // Prettier 통합
      'prettier/prettier': 'error',

      // 보안 관련 규칙 (Express.js 환경)
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-script-url': 'error',
      'no-proto': 'error',
      'no-iterator': 'error',

      // 성능 최적화 규칙
      'no-await-in-loop': 'warn',
      'prefer-const': 'error',
      'no-var': 'error',
      'object-shorthand': 'error',
      'prefer-arrow-callback': 'error',
      'prefer-template': 'error',

      // 타입 안전성 강화
      '@typescript-eslint/no-explicit-any': 'error',
      // '@typescript-eslint/no-unsafe-assignment': 'error',  // type checking 필요
      // '@typescript-eslint/no-unsafe-call': 'error',        // type checking 필요
      // '@typescript-eslint/no-unsafe-member-access': 'error', // type checking 필요
      // '@typescript-eslint/no-unsafe-return': 'error',      // type checking 필요
      '@typescript-eslint/prefer-nullish-coalescing': 'error',
      '@typescript-eslint/prefer-optional-chain': 'error',
      '@typescript-eslint/strict-boolean-expressions': 'error',

      // 코드 품질 향상 (완화된 설정)
      '@typescript-eslint/prefer-readonly': 'off',
      '@typescript-eslint/prefer-readonly-parameter-types': 'off',
      '@typescript-eslint/explicit-function-return-type': 'error',
      '@typescript-eslint/explicit-module-boundary-types': 'error',
      '@typescript-eslint/no-inferrable-types': 'off',
      '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
      '@typescript-eslint/consistent-type-imports': 'error',

      // 네이밍 컨벤션 (릴리즈를 위해 완화)
      '@typescript-eslint/naming-convention': [
        'warn',
        {
          selector: 'default',
          format: ['camelCase', 'PascalCase', 'snake_case'],
          leadingUnderscore: 'allow',
        },
        {
          selector: 'variable',
          format: ['camelCase', 'UPPER_CASE', 'PascalCase', 'snake_case'],
        },
        {
          selector: 'parameter',
          format: ['camelCase', 'snake_case'],
          leadingUnderscore: 'allow',
        },
        {
          selector: 'memberLike',
          format: ['camelCase', 'snake_case', 'UPPER_CASE'],
          leadingUnderscore: 'allow',
        },
        {
          selector: 'objectLiteralProperty',
          format: null,
          custom: {
            regex: '^[a-zA-Z가-힣][a-zA-Z0-9가-힣]*(-[a-zA-Z0-9가-힣]+)*$|^[a-zA-Z가-힣][a-zA-Z0-9가-힣]*(_[a-zA-Z0-9가-힣]+)*$|^[A-Z가-힣][a-zA-Z0-9가-힣]*$|^[A-Z가-힣][A-Z0-9가-힣]*(_[A-Z0-9가-힣]+)*$',
            match: true,
          },
          leadingUnderscore: 'allow',
        },
        {
          selector: 'method',
          format: ['camelCase'],
          leadingUnderscore: 'allow',
        },
        {
          selector: 'method',
          format: null,
          filter: {
            regex: '.*:.*',
            match: true,
          },
        },
        {
          selector: 'typeLike',
          format: ['PascalCase'],
        },
        {
          selector: 'interface',
          format: ['PascalCase'],
        },
        {
          selector: 'typeAlias',
          format: ['PascalCase'],
        },
        {
          selector: 'enum',
          format: ['PascalCase'],
        },
      ],

      // 에러 처리 개선
      // '@typescript-eslint/no-floating-promises': 'error',  // type checking 필요
      // '@typescript-eslint/await-thenable': 'error',        // type checking 필요
      // '@typescript-eslint/no-misused-promises': 'error',   // type checking 필요
      'prefer-promise-reject-errors': 'error',

      // 코드 복잡도 관리 (완화된 설정)
      'complexity': ['warn', { max: 25 }],
      'max-depth': ['warn', { max: 6 }],
      'max-lines-per-function': ['warn', { max: 150, skipComments: true }],
      'max-params': ['warn', { max: 6 }],

      // 주석 및 문서화
      'spaced-comment': ['error', 'always', { markers: ['/'] }],
      'valid-jsdoc': 'off', // TypeScript 환경에서는 불필요

      // 한글 주석 허용
      'no-irregular-whitespace': 'off',
    },
  },

  // 테스트 파일 전용 규칙
  {
    files: [
      '**/*.{test,spec}.{js,ts}',
      'tests/**/*.{js,ts}',
      'src/algorithms/__tests__/**/*.{js,ts}',
    ],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
      '@typescript-eslint/naming-convention': 'off',
      '@typescript-eslint/prefer-readonly-parameter-types': 'off',
      '@typescript-eslint/strict-boolean-expressions': 'off',
      '@typescript-eslint/prefer-nullish-coalescing': 'off',
      '@typescript-eslint/no-floating-promises': 'off',
      '@typescript-eslint/require-await': 'off',
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/explicit-module-boundary-types': 'off',
      'no-await-in-loop': 'off',
      'max-lines-per-function': 'off',
      'complexity': 'off',
    },
  },

  // Demo 파일 전용 규칙 (CommonJS 호환성)
  {
    files: ['**/*.demo.{js,ts}', '**/demo/**/*.{js,ts}'],
    rules: {
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/explicit-module-boundary-types': 'off',
      'max-lines-per-function': 'off',
      '@typescript-eslint/no-unused-vars': 'warn',
    },
  },

  // Prettier와 충돌하는 규칙 비활성화
  prettierConfig,

  // 제외할 파일들
  {
    ignores: [
      'node_modules/**',
      'dist/**',
      'coverage/**',
      '*.config.js',
      '.eslintrc.*',
      'src/utils/config.ts', // 임시로 config 파일 제외
      'src/types/express.d.ts', // TypeScript 선언 파일 제외
      'src/utils/config.original.ts', // 원본 config 파일 제외
    ],
  },
];