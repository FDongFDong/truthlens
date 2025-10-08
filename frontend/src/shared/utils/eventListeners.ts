/**
 * Event listener utilities for better performance
 * Provides optimized event handling with passive listeners and throttling
 */

/**
 * Throttle function for performance-critical event handlers
 */
export function throttle<T extends (...args: any[]) => void>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout;
  let lastExecTime = 0;

  return (...args: Parameters<T>) => {
    const currentTime = Date.now();

    if (currentTime - lastExecTime > delay) {
      func(...args);
      lastExecTime = currentTime;
    } else {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        func(...args);
        lastExecTime = Date.now();
      }, delay - (currentTime - lastExecTime));
    }
  };
}

/**
 * Debounce function for reducing event frequency
 */
export function debounce<T extends (...args: any[]) => void>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout;

  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
}

/**
 * Safe event listener addition with passive option for scroll-blocking events
 */
export function addPassiveEventListener<K extends keyof WindowEventMap>(
  target: Window | Document | Element,
  type: K,
  listener: (this: Window, ev: WindowEventMap[K]) => any,
  options?: boolean | AddEventListenerOptions
): () => void {
  const eventOptions: AddEventListenerOptions = {
    passive: true,
    ...(typeof options === 'object' ? options : { capture: options })
  };

  target.addEventListener(type, listener as EventListener, eventOptions);

  return () => {
    target.removeEventListener(type, listener as EventListener);
  };
}

/**
 * Performance-optimized scroll event listener
 */
export function addOptimizedScrollListener(
  target: Element | Window,
  handler: (event: Event) => void,
  options: {
    throttleMs?: number;
    useRAF?: boolean;
    passive?: boolean;
  } = {}
): () => void {
  const { throttleMs = 16, useRAF = true, passive = true } = options;

  let rafId: number;

  const optimizedHandler = (event: Event) => {
    if (useRAF) {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => handler(event));
    } else {
      handler(event);
    }
  };

  const throttledHandler = throttleMs > 0
    ? throttle(optimizedHandler, throttleMs)
    : optimizedHandler;

  const eventOptions: AddEventListenerOptions = { passive };
  target.addEventListener('scroll', throttledHandler, eventOptions);

  return () => {
    cancelAnimationFrame(rafId);
    target.removeEventListener('scroll', throttledHandler);
  };
}

/**
 * Performance-optimized resize event listener
 */
export function addOptimizedResizeListener(
  handler: (event: Event) => void,
  options: {
    throttleMs?: number;
    useRAF?: boolean;
  } = {}
): () => void {
  const { throttleMs = 100, useRAF = false } = options;

  let rafId: number;

  const optimizedHandler = (event: Event) => {
    if (useRAF) {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => handler(event));
    } else {
      handler(event);
    }
  };

  const throttledHandler = throttle(optimizedHandler, throttleMs);

  const eventOptions: AddEventListenerOptions = { passive: true };
  window.addEventListener('resize', throttledHandler, eventOptions);

  return () => {
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', throttledHandler);
  };
}

/**
 * Touch event listeners with passive option for better scroll performance
 */
export function addOptimizedTouchListeners(
  target: Element,
  handlers: {
    onTouchStart?: (event: TouchEvent) => void;
    onTouchMove?: (event: TouchEvent) => void;
    onTouchEnd?: (event: TouchEvent) => void;
  },
  options: {
    passive?: boolean;
    preventDefault?: boolean;
  } = {}
): () => void {
  const { passive = true, preventDefault = false } = options;
  const cleanupFunctions: (() => void)[] = [];

  const eventOptions: AddEventListenerOptions = {
    passive: passive && !preventDefault
  };

  const wrapHandler = (handler: (event: TouchEvent) => void) => (event: Event) => {
    const touchEvent = event as TouchEvent;
    if (preventDefault && !passive) {
      touchEvent.preventDefault();
    }
    handler(touchEvent);
  };

  if (handlers.onTouchStart) {
    const wrappedHandler = wrapHandler(handlers.onTouchStart);
    target.addEventListener('touchstart', wrappedHandler, eventOptions);
    cleanupFunctions.push(() =>
      target.removeEventListener('touchstart', wrappedHandler)
    );
  }

  if (handlers.onTouchMove) {
    const wrappedHandler = wrapHandler(handlers.onTouchMove);
    target.addEventListener('touchmove', wrappedHandler, eventOptions);
    cleanupFunctions.push(() =>
      target.removeEventListener('touchmove', wrappedHandler)
    );
  }

  if (handlers.onTouchEnd) {
    const wrappedHandler = wrapHandler(handlers.onTouchEnd);
    target.addEventListener('touchend', wrappedHandler, eventOptions);
    cleanupFunctions.push(() =>
      target.removeEventListener('touchend', wrappedHandler)
    );
  }

  return () => {
    cleanupFunctions.forEach(cleanup => cleanup());
  };
}

/**
 * Media query change listener with passive option
 */
export function addMediaQueryListener(
  mediaQuery: string,
  handler: (matches: boolean, event: MediaQueryListEvent) => void
): () => void {
  const mq = window.matchMedia(mediaQuery);

  const mqHandler = (event: MediaQueryListEvent) => {
    handler(event.matches, event);
  };

  // Use the newer addEventListener method with passive option
  const options: AddEventListenerOptions = { passive: true };
  mq.addEventListener('change', mqHandler, options);

  // Call handler immediately with current state
  handler(mq.matches, { matches: mq.matches } as MediaQueryListEvent);

  return () => {
    mq.removeEventListener('change', mqHandler);
  };
}

/**
 * Keyboard event listener with proper passive handling
 * Note: Cannot be passive if preventDefault is needed
 */
export function addKeyboardListener(
  target: Document | Element,
  handler: (event: KeyboardEvent) => void,
  options: {
    keys?: string[];
    modifiers?: ('ctrl' | 'alt' | 'shift' | 'meta')[];
    preventDefault?: boolean;
    stopPropagation?: boolean;
  } = {}
): () => void {
  const { keys, modifiers, preventDefault = false, stopPropagation = false } = options;

  const keyHandler = (event: Event) => {
    const keyboardEvent = event as KeyboardEvent;

    // Check if specific keys are required
    if (keys && !keys.includes(keyboardEvent.key)) return;

    // Check modifier keys
    if (modifiers?.length) {
      const hasRequiredModifiers = modifiers.every(mod => {
        switch (mod) {
          case 'ctrl': return keyboardEvent.ctrlKey;
          case 'alt': return keyboardEvent.altKey;
          case 'shift': return keyboardEvent.shiftKey;
          case 'meta': return keyboardEvent.metaKey;
          default: return false;
        }
      });

      if (!hasRequiredModifiers) return;
    }

    if (preventDefault) keyboardEvent.preventDefault();
    if (stopPropagation) keyboardEvent.stopPropagation();

    handler(keyboardEvent);
  };

  // Cannot use passive if we need preventDefault
  const eventOptions: AddEventListenerOptions = {
    passive: !preventDefault && !stopPropagation
  };

  target.addEventListener('keydown', keyHandler, eventOptions);

  return () => {
    target.removeEventListener('keydown', keyHandler);
  };
}

/**
 * Intersection Observer with performance optimizations
 */
export function createOptimizedIntersectionObserver(
  callback: IntersectionObserverCallback,
  options: IntersectionObserverInit & {
    throttleMs?: number;
  } = {}
): IntersectionObserver {
  const { throttleMs = 100, ...observerOptions } = options;

  const throttledCallback = throttleMs > 0
    ? throttle(callback, throttleMs)
    : callback;

  return new IntersectionObserver(throttledCallback, observerOptions);
}

/**
 * Performance monitoring for event listeners
 */
export class EventListenerPerformanceMonitor {
  private static eventCounts = new Map<string, number>();
  private static eventTimes = new Map<string, number[]>();

  static trackEvent(eventType: string) {
    const count = this.eventCounts.get(eventType) || 0;
    this.eventCounts.set(eventType, count + 1);

    const now = performance.now();
    const times = this.eventTimes.get(eventType) || [];
    times.push(now);

    // Keep only last 100 events for memory efficiency
    if (times.length > 100) {
      times.shift();
    }

    this.eventTimes.set(eventType, times);
  }

  static getEventStats(eventType: string) {
    const count = this.eventCounts.get(eventType) || 0;
    const times = this.eventTimes.get(eventType) || [];

    if (times.length < 2) {
      return { count, averageInterval: 0, frequency: 0 };
    }

    const intervals = times.slice(1).map((time, i) => time - times[i]);
    const averageInterval = intervals.reduce((sum, interval) => sum + interval, 0) / intervals.length;
    const frequency = 1000 / averageInterval; // events per second

    return { count, averageInterval, frequency };
  }

  static getAllStats() {
    const stats: Record<string, ReturnType<typeof this.getEventStats>> = {};
    for (const eventType of this.eventCounts.keys()) {
      stats[eventType] = this.getEventStats(eventType);
    }
    return stats;
  }

  static reset() {
    this.eventCounts.clear();
    this.eventTimes.clear();
  }
}