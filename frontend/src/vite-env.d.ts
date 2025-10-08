/// <reference types="vite/client" />
/// <reference types="vitest/globals" />

/**
 * Vite 환경변수 타입 선언
 */
interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string;
  readonly VITE_MCP_ENABLED: string;
  readonly VITE_APP_VERSION: string;
  readonly VITE_BUILD_TIME: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/**
 * 전역 상수 선언
 */
declare const __DEV__: boolean;
declare const __TEST__: boolean;

/**
 * Vitest 전역 설정
 */
declare module 'vitest' {
  interface Assertion<T = any> {
    toBeValidKoreanText(): T;
    toBeValidAIProbability(): T;
  }
}