/**
 * TruthLens 프론트엔드 테스트 섴업 파일
 *
 * 의도: 모든 테스트 수행 전 글로벌 설정 수행
 * 전제: jsdom 환경에서 React 컴포넌트 테스트 - 실제 백엔드 연동
 * 특징: Mock 완전 제거, 실제 API 서버 연동 테스트만 지원
 * 대안: E2E 테스트는 Playwright 사용
 */

// Testing Library 전역 설정
import '@testing-library/jest-dom';

// Vitest 글로벌 설정
import { expect, beforeAll, afterEach } from 'vitest';

// React Testing Library 전역 설정
import { cleanup } from '@testing-library/react';

// 각 테스트 종료 후 DOM 정리
afterEach(() => {
  cleanup();
});

// 필수 브라우저 API 폴리필 (Mock 아닌 실제 구현)
beforeAll(() => {
  // ResizeObserver 폴리필 (차트 라이브러리용)
  if (!global.ResizeObserver) {
    global.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }

  // IntersectionObserver 폴리필 (지연 로딩용)
  if (!global.IntersectionObserver) {
    global.IntersectionObserver = class IntersectionObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }

  // matchMedia 폴리필 (반응형 디자인용)
  if (!window.matchMedia) {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {}, // deprecated
        removeListener: () => {}, // deprecated
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => {}
      })
    });
  }
});

// 한국어 에러 메시지 테스트 도우미
export const expectKoreanError = (error: Error, expectedMessage: string) => {
  expect(error.message).toContain(expectedMessage);
};

// 비동기 업데이트 대기 도우미 (실제 타이밍 기반)
export const waitForAsync = async (timeout = 100) => {
  return new Promise(resolve => setTimeout(resolve, timeout));
};

// 실제 API 응답 검증 도우미
export const expectValidApiResponse = (response: any) => {
  expect(response).toBeDefined();
  expect(response.success).toBeDefined();
  expect(typeof response.success).toBe('boolean');
  if (!response.success) {
    expect(response.error).toBeDefined();
  }
};

// 테스트 사용자 에이전트 사용자를 위한 전역 expect 확장
expect.extend({
  // 한글 텍스트 유효성 검증
  toBeValidKoreanText(received: string) {
    const koreanRegex = /[\u3131-\u3163\uac00-\ud7a3]/;
    const isValid = koreanRegex.test(received) && received.length >= 1;
    
    return {
      message: () => `Expected ${received} to be valid Korean text`,
      pass: isValid
    };
  },
  
  // AI 확률 범위 검증
  toBeValidAIProbability(received: number) {
    const isValid = typeof received === 'number' && 
                   received >= 0 && 
                   received <= 100;
    
    return {
      message: () => `Expected ${received} to be a valid AI probability (0-100)`,
      pass: isValid
    };
  }
});

// TypeScript 타입 확장
declare module 'vitest' {
  interface Assertion<T = any> {
    toBeValidKoreanText(): T;
    toBeValidAIProbability(): T;
  }
}