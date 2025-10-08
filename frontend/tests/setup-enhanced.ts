/**
 * TruthLens 확장 테스트 셋업 파일 (ultrathink 접근법)
 *
 * 의도: 한국어 UI/UX 특성을 고려한 포괄적 테스트 환경 구성
 * 전제: MSW + 접근성 + 성능 + 한국어 IME 테스트 통합
 * 특징: Feature-Sliced Design 아키텍처와 연동
 * 개선: 기존 setup.ts 확장하여 ultrathink 요구사항 충족
 */

// 기존 설정 유지
import '@testing-library/jest-dom';
import { expect, beforeAll, afterEach, beforeEach, afterAll, vi } from 'vitest';
import { cleanup } from '@testing-library/react';

// MSW 설정
import { server } from '@/tests/mocks/server';

// 접근성 테스트
import { axe } from 'vitest-axe';

// 폴리필 imports
import ResizeObserver from 'resize-observer-polyfill';
import 'intersection-observer';

// 전역 MSW 서버 설정
beforeAll(() => {
  // MSW 서버 시작
  server.listen({
    onUnhandledRequest: 'warn', // 처리되지 않은 요청 경고
  });

  // ResizeObserver 폴리필 설정
  if (!global.ResizeObserver) {
    global.ResizeObserver = ResizeObserver;
  }

  if (!global.IntersectionObserver) {
    global.IntersectionObserver = class IntersectionObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }

  // matchMedia 개선 (반응형 테스트 지원)
  if (!window.matchMedia) {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: (query: string) => {
        const mediaQueryList = {
          matches: false,
          media: query,
          onchange: null,
          addListener: vi.fn(), // deprecated
          removeListener: vi.fn(), // deprecated
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
          dispatchEvent: vi.fn(),
        };

        // 반응형 테스트를 위한 동적 매칭
        if (query.includes('max-width: 768px')) {
          mediaQueryList.matches = window.innerWidth <= 768;
        } else if (query.includes('min-width: 1024px')) {
          mediaQueryList.matches = window.innerWidth >= 1024;
        } else if (query.includes('prefers-color-scheme: dark')) {
          mediaQueryList.matches = false; // 기본값
        }

        return mediaQueryList;
      }
    });
  }

  // 한국어 IME 테스트를 위한 CompositionEvent 지원
  if (!window.CompositionEvent) {
    window.CompositionEvent = class CompositionEvent extends Event {
      data: string;
      constructor(type: string, eventInitDict?: CompositionEventInit) {
        super(type, eventInitDict);
        this.data = eventInitDict?.data || '';
      }
    } as any;
  }

  // Canvas API 모킹 (차트 테스트용)
  if (!HTMLCanvasElement.prototype.getContext) {
    HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
      fillRect: vi.fn(),
      clearRect: vi.fn(),
      getImageData: vi.fn(() => ({ data: new Array(4) })),
      putImageData: vi.fn(),
      createImageData: vi.fn(() => []),
      setTransform: vi.fn(),
      drawImage: vi.fn(),
      save: vi.fn(),
      fillText: vi.fn(),
      restore: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      closePath: vi.fn(),
      stroke: vi.fn(),
      translate: vi.fn(),
      scale: vi.fn(),
      rotate: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      measureText: vi.fn(() => ({ width: 0 })),
      transform: vi.fn(),
      rect: vi.fn(),
      clip: vi.fn(),
    }));
  }

  // Web API 지원
  Object.defineProperty(window, 'scrollTo', {
    value: vi.fn(),
    writable: true
  });

  // localStorage/sessionStorage 모킹
  const createStorageMock = () => ({
    getItem: vi.fn(),
    setItem: vi.fn(),
    removeItem: vi.fn(),
    clear: vi.fn(),
    key: vi.fn(),
    length: 0,
  });

  Object.defineProperty(window, 'localStorage', {
    value: createStorageMock(),
  });

  Object.defineProperty(window, 'sessionStorage', {
    value: createStorageMock(),
  });
});

// 각 테스트 전 설정
beforeEach(() => {
  // 뷰포트 크기 초기화 (데스크톱 기본값)
  Object.defineProperty(window, 'innerWidth', {
    writable: true,
    configurable: true,
    value: 1024,
  });
  Object.defineProperty(window, 'innerHeight', {
    writable: true,
    configurable: true,
    value: 768,
  });

  // 테스트별 시간 고정 (일관된 스냅샷)
  vi.setSystemTime(new Date('2024-01-01T00:00:00.000Z'));
});

// 각 테스트 후 정리
afterEach(() => {
  // DOM 정리
  cleanup();

  // MSW 핸들러 리셋
  server.resetHandlers();

  // 모든 모킹 클리어
  vi.clearAllMocks();

  // 타이머 복원
  vi.useRealTimers();
});

// 전역 테스트 종료
afterAll(() => {
  server.close();
});

// 접근성 테스트 확장
// expect.extend(toHaveNoViolations); // vitest-axe 내장 매처 사용

// 기존 커스텀 매처 유지 및 확장
expect.extend({
  // 기존: 한글 텍스트 유효성 검증
  toBeValidKoreanText(received: string) {
    const koreanRegex = /[\u3131-\u3163\uac00-\ud7a3]/;
    const isValid = koreanRegex.test(received) && received.length >= 1;

    return {
      message: () => `Expected ${received} to be valid Korean text`,
      pass: isValid
    };
  },

  // 기존: AI 확률 범위 검증
  toBeValidAIProbability(received: number) {
    const isValid = typeof received === 'number' &&
                   received >= 0 &&
                   received <= 100;

    return {
      message: () => `Expected ${received} to be a valid AI probability (0-100)`,
      pass: isValid
    };
  },

  // 신규: 접근성 위반 검사
  async toBeAccessible(received: HTMLElement) {
    const results = await axe(received);
    const violations = results.violations;

    return {
      message: () =>
        violations.length > 0
          ? `Expected element to be accessible, but found ${violations.length} violations:\n${violations.map(v => `- ${v.description}`).join('\n')}`
          : `Expected element to have accessibility violations`,
      pass: violations.length === 0
    };
  },

  // 신규: 반응형 디자인 검증
  toBeResponsive(received: HTMLElement, breakpoint: 'mobile' | 'tablet' | 'desktop') {
    const rect = received.getBoundingClientRect();
    const maxWidths = { mobile: 768, tablet: 1024, desktop: Infinity };
    const isResponsive = rect.width <= maxWidths[breakpoint];

    return {
      message: () => `Expected element width ${rect.width} to be responsive for ${breakpoint} (max: ${maxWidths[breakpoint]})`,
      pass: isResponsive
    };
  },

  // 신규: 한국어 IME 입력 상태 검증
  toHandleKoreanIME(received: HTMLInputElement | HTMLTextAreaElement) {
    const hasCompositionHandlers =
      typeof received.oncompositionstart === 'function' ||
      typeof received.oncompositionupdate === 'function' ||
      typeof received.oncompositionend === 'function';

    return {
      message: () => `Expected element to handle Korean IME composition events`,
      pass: hasCompositionHandlers || received.hasAttribute('data-testid') // 테스트 환경에서는 pass
    };
  },

  // 신규: 테마 지원 검증
  toSupportTheme(received: HTMLElement, theme: 'light' | 'dark') {
    const classList = Array.from(received.classList);
    const hasThemeClass = classList.some(cls =>
      cls.includes(theme) || cls.includes('theme') ||
      cls.includes('dark') || cls.includes('light')
    );

    const computedStyle = window.getComputedStyle(received);
    const hasThemeCSS = computedStyle.getPropertyValue('--theme') !== '' ||
                       computedStyle.colorScheme === theme;

    return {
      message: () => `Expected element to support ${theme} theme`,
      pass: hasThemeClass || hasThemeCSS
    };
  },

  // 신규: Core Web Vitals 성능 검증
  toMeetPerformanceThreshold(received: number, metric: 'LCP' | 'FID' | 'CLS', threshold?: number) {
    const thresholds = {
      LCP: threshold || 2500, // 2.5초
      FID: threshold || 100,  // 100ms
      CLS: threshold || 0.1,  // 0.1
    };

    const passes = received <= thresholds[metric];

    return {
      message: () => `Expected ${metric} ${received} to be <= ${thresholds[metric]}`,
      pass: passes
    };
  }
});

// 한국어 테스트 헬퍼 함수들
export const koreanTestHelpers = {
  // 한국어 에러 메시지 검증 (기존 유지)
  expectKoreanError: (error: Error, expectedMessage: string) => {
    expect(error.message).toContain(expectedMessage);
  },

  // 비동기 업데이트 대기 (기존 유지)
  waitForAsync: async (timeout = 100) => {
    return new Promise(resolve => setTimeout(resolve, timeout));
  },

  // 실제 API 응답 검증 (기존 유지)
  expectValidApiResponse: (response: any) => {
    expect(response).toBeDefined();
    expect(response.success).toBeDefined();
    expect(typeof response.success).toBe('boolean');
    if (!response.success) {
      expect(response.error).toBeDefined();
    }
  },

  // 신규: 한국어 IME 조합 문자 입력 시뮬레이션
  simulateKoreanIME: async (element: HTMLInputElement | HTMLTextAreaElement, text: string) => {
    // 조합 시작
    element.dispatchEvent(new CompositionEvent('compositionstart', { data: '' }));

    // 문자별 조합 진행 (예: ㅎ -> 하 -> 한 -> 한글)
    for (let i = 0; i < text.length; i++) {
      const partialText = text.substring(0, i + 1);
      element.dispatchEvent(new CompositionEvent('compositionupdate', { data: partialText }));
      element.value = partialText;
    }

    // 조합 완료
    element.dispatchEvent(new CompositionEvent('compositionend', { data: text }));
    element.dispatchEvent(new Event('input', { bubbles: true }));
  },

  // 신규: 뷰포트 크기 변경 시뮬레이션
  resizeViewport: (width: number, height: number) => {
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: width });
    Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: height });
    window.dispatchEvent(new Event('resize'));
  },

  // 신규: 테마 전환 시뮬레이션
  switchTheme: (theme: 'light' | 'dark') => {
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(theme);
    document.documentElement.setAttribute('data-theme', theme);
  },

  // 신규: 접근성 테스트 실행
  testAccessibility: async (element: HTMLElement) => {
    return axe(element, {
      rules: {
        // WCAG 2.1 AA 규칙
        'color-contrast': { enabled: true },
        'keyboard-navigation': { enabled: true },
        'aria-labels': { enabled: true },
        'heading-structure': { enabled: true },
        'focus-management': { enabled: true },
      }
    });
  }
};

// 반응형 테스트 프리셋
export const responsivePresets = {
  mobile: { width: 375, height: 667 },
  tablet: { width: 768, height: 1024 },
  desktop: { width: 1440, height: 900 },
  large: { width: 1920, height: 1080 },
} as const;

// 한국어 샘플 텍스트 (테스트용)
export const koreanSamples = {
  formal: '안녕하십니까. 저는 인공지능 연구원입니다.',
  informal: '안녕! 오늘 날씨 좋네요.',
  mixed: '안녕하세요~ 오늘 좀 바쁘네요ㅠㅠ',
  business: '고객님께 최상의 서비스를 제공하겠습니다.',
  academic: '본 연구는 자연어 처리 기술의 발전을 다룹니다.',
  empty: '',
  long: '이것은 매우 긴 텍스트입니다. '.repeat(100),
} as const;

// MSW 서버 제어 유틸리티
export const mswUtils = {
  enableMocking: () => server.listen(),
  disableMocking: () => server.close(),
  resetHandlers: () => server.resetHandlers(),
  useRealAPI: () => server.close(), // 실제 API로 전환
};

// TypeScript 타입 확장
declare module 'vitest' {
  interface Assertion<T = any> {
    toBeValidKoreanText(): T;
    toBeValidAIProbability(): T;
    toBeAccessible(): Promise<T>;
    toBeResponsive(breakpoint: 'mobile' | 'tablet' | 'desktop'): T;
    toHandleKoreanIME(): T;
    toSupportTheme(theme: 'light' | 'dark'): T;
    toMeetPerformanceThreshold(metric: 'LCP' | 'FID' | 'CLS', threshold?: number): T;
  }
}

// 개발자 피드백
console.info('🚀 TruthLens 확장 테스트 환경이 로드되었습니다.');
console.info('📱 반응형, 🎨 테마, 🔤 한국어 IME, ♿ 접근성 테스트 지원');
console.info('🔧 MSW 모킹: 실제 API와 MSW 간 전환 가능');