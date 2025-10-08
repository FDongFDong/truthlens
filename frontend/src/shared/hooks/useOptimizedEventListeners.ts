/**
 * 이벤트 리스너 최적화 훅들
 *
 * 의도: 성능 최적화된 이벤트 리스너를 제공하여 불필요한 렌더링 방지
 * 전제: 쓰로틀링, 디바운싱, passive 모드 등을 활용
 * 한계: 복잡한 사용자 정의 이벤트는 별도 구현 필요
 */

import { useEffect, useRef, useCallback, useMemo } from 'react';

// 성능 모니터링을 위한 간단한 카운터
const EventListenerPerformanceMonitor = {
  events: new Map<string, number>(),

  trackEvent: (eventType: string) => {
    const count = EventListenerPerformanceMonitor.events.get(eventType) || 0;
    EventListenerPerformanceMonitor.events.set(eventType, count + 1);
  },

  getStats: () => EventListenerPerformanceMonitor.events,

  reset: () => EventListenerPerformanceMonitor.events.clear(),
};

// 스크롤 최적화를 위한 설정
interface OptimizedScrollOptions {
  throttle?: number;
  passive?: boolean;
  capture?: boolean;
}

// 리사이즈 최적화를 위한 설정
interface OptimizedResizeOptions {
  debounce?: number;
  immediate?: boolean;
}

/**
 * 성능 최적화된 스크롤 이벤트 훅
 */
export function useOptimizedScroll(
  ref: React.RefObject<Element>,
  callback: (event: Event) => void,
  options: OptimizedScrollOptions = {}
) {
  const { throttle = 16, passive = true, capture = false } = options;

  const callbackRef = useRef(callback);
  const lastCallTime = useRef(0);

  callbackRef.current = callback;

  const throttledCallback = useCallback((event: Event) => {
    const now = Date.now();
    if (now - lastCallTime.current >= throttle) {
      lastCallTime.current = now;
      callbackRef.current(event);
    }
  }, [throttle]);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    if (process.env.NODE_ENV === 'development') {
      EventListenerPerformanceMonitor.trackEvent('scroll');
    }

    element.addEventListener('scroll', throttledCallback, { passive, capture });

    return () => {
      element.removeEventListener('scroll', throttledCallback, { capture });
    };
  }, [throttledCallback, passive, capture, ref]);
}

/**
 * 성능 최적화된 리사이즈 이벤트 훅
 */
export function useOptimizedResize(
  callback: (event: Event) => void,
  options: OptimizedResizeOptions = {}
) {
  const { debounce = 150, immediate = false } = options;

  const callbackRef = useRef(callback);
  const timeoutRef = useRef<NodeJS.Timeout>();

  callbackRef.current = callback;

  const debouncedCallback = useCallback((event: Event) => {
    if (immediate) {
      callbackRef.current(event);
    }

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      if (!immediate) {
        callbackRef.current(event);
      }
    }, debounce);
  }, [debounce, immediate]);

  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      EventListenerPerformanceMonitor.trackEvent('resize');
    }

    window.addEventListener('resize', debouncedCallback, { passive: true });

    return () => {
      window.removeEventListener('resize', debouncedCallback);
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [debouncedCallback]);
}

/**
 * 키보드 이벤트 최적화 훅
 */
export function useOptimizedKeyboard(
  ref: React.RefObject<Element>,
  handlers: {
    onKeyDown?: (event: KeyboardEvent) => void;
    onKeyUp?: (event: KeyboardEvent) => void;
    onKeyPress?: (event: KeyboardEvent) => void;
  },
  options: {
    preventDefault?: boolean;
    stopPropagation?: boolean;
    capture?: boolean;
  } = {}
) {
  const { preventDefault = false, stopPropagation = false, capture = false } = options;

  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  const handleKeyEvent = useCallback((type: keyof typeof handlers) =>
    (event: KeyboardEvent) => {
      if (preventDefault) event.preventDefault();
      if (stopPropagation) event.stopPropagation();

      if (process.env.NODE_ENV === 'development') {
        EventListenerPerformanceMonitor.trackEvent(`keyboard-${type}`);
      }

      handlersRef.current[type]?.(event);
    }, [preventDefault, stopPropagation]);

  const keyDownHandler = handleKeyEvent('onKeyDown');
  const keyUpHandler = handleKeyEvent('onKeyUp');
  const keyPressHandler = handleKeyEvent('onKeyPress');

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    if (handlers.onKeyDown) {
      element.addEventListener('keydown', keyDownHandler as EventListener, { capture });
    }
    if (handlers.onKeyUp) {
      element.addEventListener('keyup', keyUpHandler as EventListener, { capture });
    }
    if (handlers.onKeyPress) {
      element.addEventListener('keypress', keyPressHandler as EventListener, { capture });
    }

    return () => {
      if (handlers.onKeyDown) {
        element.removeEventListener('keydown', keyDownHandler as EventListener, { capture });
      }
      if (handlers.onKeyUp) {
        element.removeEventListener('keyup', keyUpHandler as EventListener, { capture });
      }
      if (handlers.onKeyPress) {
        element.removeEventListener('keypress', keyPressHandler as EventListener, { capture });
      }
    };
  }, [keyDownHandler, keyUpHandler, keyPressHandler, handlers.onKeyDown, handlers.onKeyUp, handlers.onKeyPress, capture, ref]);
}

/**
 * 마우스 이벤트 최적화 훅
 */
export function useOptimizedMouse(
  ref: React.RefObject<Element>,
  handlers: {
    onMouseMove?: (event: MouseEvent) => void;
    onMouseEnter?: (event: MouseEvent) => void;
    onMouseLeave?: (event: MouseEvent) => void;
    onClick?: (event: MouseEvent) => void;
  },
  options: {
    throttle?: number;
    passive?: boolean;
    capture?: boolean;
  } = {}
) {
  const { throttle = 16, passive = true, capture = false } = options;

  const handlersRef = useRef(handlers);
  const lastMoveTime = useRef(0);

  handlersRef.current = handlers;

  const throttledMouseMove = useCallback((event: MouseEvent) => {
    const now = Date.now();
    if (now - lastMoveTime.current >= throttle) {
      lastMoveTime.current = now;
      if (process.env.NODE_ENV === 'development') {
        EventListenerPerformanceMonitor.trackEvent('mouse-move');
      }
      handlersRef.current.onMouseMove?.(event);
    }
  }, [throttle]);

  const mouseEnterHandler = useCallback((event: MouseEvent) => {
    if (process.env.NODE_ENV === 'development') {
      EventListenerPerformanceMonitor.trackEvent('mouse-enter');
    }
    handlersRef.current.onMouseEnter?.(event);
  }, []);

  const mouseLeaveHandler = useCallback((event: MouseEvent) => {
    if (process.env.NODE_ENV === 'development') {
      EventListenerPerformanceMonitor.trackEvent('mouse-leave');
    }
    handlersRef.current.onMouseLeave?.(event);
  }, []);

  const clickHandler = useCallback((event: MouseEvent) => {
    if (process.env.NODE_ENV === 'development') {
      EventListenerPerformanceMonitor.trackEvent('mouse-click');
    }
    handlersRef.current.onClick?.(event);
  }, []);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    if (handlers.onMouseMove) {
      element.addEventListener('mousemove', throttledMouseMove as EventListener, { passive, capture });
    }
    if (handlers.onMouseEnter) {
      element.addEventListener('mouseenter', mouseEnterHandler as EventListener, { passive, capture });
    }
    if (handlers.onMouseLeave) {
      element.addEventListener('mouseleave', mouseLeaveHandler as EventListener, { passive, capture });
    }
    if (handlers.onClick) {
      element.addEventListener('click', clickHandler as EventListener, { passive, capture });
    }

    return () => {
      if (handlers.onMouseMove) {
        element.removeEventListener('mousemove', throttledMouseMove as EventListener, { capture });
      }
      if (handlers.onMouseEnter) {
        element.removeEventListener('mouseenter', mouseEnterHandler as EventListener, { capture });
      }
      if (handlers.onMouseLeave) {
        element.removeEventListener('mouseleave', mouseLeaveHandler as EventListener, { capture });
      }
      if (handlers.onClick) {
        element.removeEventListener('click', clickHandler as EventListener, { capture });
      }
    };
  }, [
    throttledMouseMove, mouseEnterHandler, mouseLeaveHandler, clickHandler,
    handlers.onMouseMove, handlers.onMouseEnter, handlers.onMouseLeave, handlers.onClick,
    passive, capture, ref
  ]);
}

/**
 * 최적화된 Intersection Observer 생성
 */
function createOptimizedIntersectionObserver(
  callback: IntersectionObserverCallback,
  options: IntersectionObserverInit
): IntersectionObserver {
  return new IntersectionObserver(callback, {
    root: options.root || null,
    rootMargin: options.rootMargin || '0px',
    threshold: options.threshold || 0,
  });
}

/**
 * Hook for optimized intersection observer
 */
export function useOptimizedIntersectionObserver(
  callback: IntersectionObserverCallback,
  options: IntersectionObserverInit & {
    throttleMs?: number;
    enabled?: boolean;
  } = {}
) {
  const { enabled = true, ...observerOptions } = options;
  const callbackRef = useRef(callback);
  const observerRef = useRef<IntersectionObserver | null>(null);

  // Memoize observerOptions to prevent unnecessary re-renders
  const memoizedOptions = useMemo(() => ({
    root: observerOptions.root,
    rootMargin: observerOptions.rootMargin,
    threshold: observerOptions.threshold
  }), [
    observerOptions.root,
    observerOptions.rootMargin,
    observerOptions.threshold
  ]);

  callbackRef.current = callback;

  useEffect(() => {
    if (!enabled) return;

    const actualCallback: IntersectionObserverCallback = (entries, observer) => {
      if (process.env.NODE_ENV === 'development') {
        EventListenerPerformanceMonitor.trackEvent('intersection');
      }
      callbackRef.current(entries, observer);
    };

    observerRef.current = createOptimizedIntersectionObserver(actualCallback, memoizedOptions);

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
        observerRef.current = null;
      }
    };
  }, [enabled, memoizedOptions]);

  const observe = useCallback((element: Element) => {
    if (observerRef.current && element) {
      observerRef.current.observe(element);
    }
  }, []);

  const unobserve = useCallback((element: Element) => {
    if (observerRef.current && element) {
      observerRef.current.unobserve(element);
    }
  }, []);

  const disconnect = useCallback(() => {
    if (observerRef.current) {
      observerRef.current.disconnect();
    }
  }, []);

  return { observe, unobserve, disconnect };
}

/**
 * 포커스 이벤트 최적화 훅
 */
export function useOptimizedFocus(
  ref: React.RefObject<Element>,
  handlers: {
    onFocus?: (event: Event) => void;
    onBlur?: (event: Event) => void;
    onFocusIn?: (event: Event) => void;
    onFocusOut?: (event: Event) => void;
  },
  options: {
    capture?: boolean;
  } = {}
) {
  const { capture = false } = options;

  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  const focusHandler = useCallback((event: Event) => {
    if (process.env.NODE_ENV === 'development') {
      EventListenerPerformanceMonitor.trackEvent('focus');
    }
    handlersRef.current.onFocus?.(event);
  }, []);

  const blurHandler = useCallback((event: Event) => {
    if (process.env.NODE_ENV === 'development') {
      EventListenerPerformanceMonitor.trackEvent('blur');
    }
    handlersRef.current.onBlur?.(event);
  }, []);

  const focusInHandler = useCallback((event: Event) => {
    if (process.env.NODE_ENV === 'development') {
      EventListenerPerformanceMonitor.trackEvent('focusin');
    }
    handlersRef.current.onFocusIn?.(event);
  }, []);

  const focusOutHandler = useCallback((event: Event) => {
    if (process.env.NODE_ENV === 'development') {
      EventListenerPerformanceMonitor.trackEvent('focusout');
    }
    handlersRef.current.onFocusOut?.(event);
  }, []);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    if (handlers.onFocus) {
      element.addEventListener('focus', focusHandler as EventListener, { capture });
    }
    if (handlers.onBlur) {
      element.addEventListener('blur', blurHandler as EventListener, { capture });
    }
    if (handlers.onFocusIn) {
      element.addEventListener('focusin', focusInHandler as EventListener, { capture });
    }
    if (handlers.onFocusOut) {
      element.addEventListener('focusout', focusOutHandler as EventListener, { capture });
    }

    return () => {
      if (handlers.onFocus) {
        element.removeEventListener('focus', focusHandler as EventListener, { capture });
      }
      if (handlers.onBlur) {
        element.removeEventListener('blur', blurHandler as EventListener, { capture });
      }
      if (handlers.onFocusIn) {
        element.removeEventListener('focusin', focusInHandler as EventListener, { capture });
      }
      if (handlers.onFocusOut) {
        element.removeEventListener('focusout', focusOutHandler as EventListener, { capture });
      }
    };
  }, [
    focusHandler, blurHandler, focusInHandler, focusOutHandler,
    handlers.onFocus, handlers.onBlur, handlers.onFocusIn, handlers.onFocusOut,
    capture, ref
  ]);
}

/**
 * 성능 통계 조회 함수
 */
export function getEventListenerStats() {
  return EventListenerPerformanceMonitor.getStats();
}

/**
 * 성능 통계 초기화 함수
 */
export function resetEventListenerStats() {
  return EventListenerPerformanceMonitor.reset();
}