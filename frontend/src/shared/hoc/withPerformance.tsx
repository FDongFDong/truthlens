/**
 * 성능 최적화를 위한 고차 컴포넌트들
 * 메모이제이션, 가상화, 디바운싱 등을 통한 렌더링 최적화
 */

import React, {
  memo,
  useMemo,
  useCallback,
  useRef,
  useEffect,
  useState,
  type ComponentType,
  type ReactNode
} from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRenderPerformance, useMemoryLeakDetection } from '../hooks/usePerformance';
import { useOptimizedScroll } from '../hooks/useOptimizedEventListeners';
import { PerformanceWrapper } from './performance-components';

// 성능 모니터링과 함께 메모이제이션하는 HOC
export function withMemoization<P extends object>(
  Component: ComponentType<P>,
  options: {
    displayName?: string;
    isEqual?: (prevProps: P, nextProps: P) => boolean;
    enableLogging?: boolean;
  } = {}
) {
  const { displayName = Component.displayName || Component.name, isEqual, enableLogging = false } = options;

  const MemoizedComponent = memo(Component, isEqual);
  MemoizedComponent.displayName = `withMemoization(${displayName})`;

  if (enableLogging && process.env.NODE_ENV === 'development') {
    return function PerformanceLoggedComponent(props: P) {
      const { renderTime, renderCount } = useRenderPerformance(displayName);

      useEffect(() => {
        if (renderCount > 1) {
          console.log(`🔄 ${displayName}: ${renderTime.toFixed(2)}ms (render #${renderCount})`);
        }
      }, [renderTime, renderCount]);

      return <MemoizedComponent {...(props as any)} />;
    };
  }

  return MemoizedComponent;
}

// 디바운스된 업데이트를 위한 HOC
export function withDebounce<P extends object>(
  Component: ComponentType<P>,
  delay: number = 300,
  options: {
    immediate?: boolean;
    maxWait?: number;
  } = {}
) {
  const { immediate = false, maxWait } = options;

  return function DebouncedComponent(props: P) {
    const [debouncedProps, setDebouncedProps] = useState(props);
    const timeoutRef = useRef<NodeJS.Timeout>();
    const maxWaitRef = useRef<NodeJS.Timeout>();
    const lastCallRef = useRef<number>(0);

    useEffect(() => {
      const now = Date.now();

      // 즉시 실행이 필요한 경우 (첫 번째 호출)
      if (immediate && now - lastCallRef.current > delay) {
        setDebouncedProps(props);
        lastCallRef.current = now;
        return;
      }

      // 기존 타이머 클리어
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      // maxWait 설정이 있는 경우
      if (maxWait && !maxWaitRef.current) {
        maxWaitRef.current = setTimeout(() => {
          setDebouncedProps(props);
          lastCallRef.current = Date.now();
          maxWaitRef.current = undefined;
        }, maxWait);
      }

      // 디바운스 타이머 설정
      timeoutRef.current = setTimeout(() => {
        setDebouncedProps(props);
        lastCallRef.current = Date.now();

        if (maxWaitRef.current) {
          clearTimeout(maxWaitRef.current);
          maxWaitRef.current = undefined;
        }
      }, delay);

      return () => {
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }
        if (maxWaitRef.current) {
          clearTimeout(maxWaitRef.current);
          maxWaitRef.current = undefined;
        }
      };
    }, [props]); // Remove unnecessary dependencies: delay, immediate, maxWait

    return <Component {...debouncedProps} />;
  };
}

// 가상화를 위한 HOC (큰 리스트 최적화)
interface VirtualizedListProps {
  items: any[];
  itemHeight: number;
  containerHeight: number;
  renderItem: (item: any, index: number) => ReactNode;
  overscan?: number;
}

export function withVirtualization<P extends VirtualizedListProps>(
  Component: ComponentType<P>
) {
  return function VirtualizedComponent(props: P) {
    const { items, itemHeight, containerHeight, renderItem, overscan = 5, ...restProps } = props;
    const [scrollTop, setScrollTop] = useState(0);
    const containerRef = useRef<HTMLDivElement>(null);

    const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
    const endIndex = Math.min(
      items.length - 1,
      Math.floor((scrollTop + containerHeight) / itemHeight) + overscan
    );

    const visibleItems = useMemo(() => {
      return items.slice(startIndex, endIndex + 1).map((item, index) => ({
        item,
        index: startIndex + index,
      }));
    }, [items, startIndex, endIndex]);

    // Use optimized scroll hook for better performance
    useOptimizedScroll(
      containerRef,
      useCallback((event) => {
        const target = event.target as HTMLElement;
        if (target && 'scrollTop' in target) {
          setScrollTop(target.scrollTop);
        }
      }, []),
      { passive: true, throttle: 16 }
    );

    const totalHeight = items.length * itemHeight;

    return (
      <div
        ref={containerRef}
        style={{
          height: containerHeight,
          overflow: 'auto',
          position: 'relative',
        }}
      >
        <div style={{ height: totalHeight, position: 'relative' }}>
          <div
            style={{
              transform: `translateY(${startIndex * itemHeight}px)`,
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
            }}
          >
            {visibleItems.map(({ item, index }) => (
              <div
                key={index}
                style={{ height: itemHeight }}
              >
                {renderItem(item, index)}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };
}

// 에러 경계 HOC
interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

export function withErrorBoundary<P extends object>(
  Component: ComponentType<P>,
  FallbackComponent?: ComponentType<{ error: Error; resetError: () => void }>
) {
  return class ErrorBoundaryWrapper extends React.Component<P, ErrorBoundaryState> {
    constructor(props: P) {
      super(props);
      this.state = { hasError: false };
    }

    static getDerivedStateFromError(error: Error): ErrorBoundaryState {
      return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
      console.error('Performance HOC Error:', error, errorInfo);
    }

    resetError = () => {
      this.setState({ hasError: false, error: undefined });
    };

    render() {
      if (this.state.hasError && this.state.error) {
        if (FallbackComponent) {
          return <FallbackComponent error={this.state.error} resetError={this.resetError} />;
        }

        return (
          <div className="p-4 border border-red-300 rounded bg-red-50">
            <h2 className="text-red-800 font-semibold">컴포넌트 오류 발생</h2>
            <p className="text-red-600 text-sm mt-1">{this.state.error.message}</p>
            <button
              onClick={this.resetError}
              className="mt-2 px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700"
            >
              다시 시도
            </button>
          </div>
        );
      }

      return <Component {...this.props} />;
    }
  };
}

// 조건부 렌더링 HOC
export function withConditionalRender<P extends object>(
  Component: ComponentType<P>,
  condition: (props: P) => boolean,
  fallback: ReactNode = null
) {
  return function ConditionalComponent(props: P) {
    return condition(props) ? <Component {...props} /> : <>{fallback}</>;
  };
}

// 성능 모니터링 HOC
export function withPerformanceMonitoring<P extends object>(
  Component: ComponentType<P>,
  enablePerformanceMonitoring: boolean = process.env.NODE_ENV === 'development'
) {
  return class PerformanceMonitorWrapper extends React.Component<P> {
    render() {
      if (enablePerformanceMonitoring) {
        return <PerformanceWrapper Component={Component} {...this.props} />;
      }

      return <Component {...this.props} />;
    }
  };
}

// 지연 렌더링을 위한 HOC
export function withLazyRender<P extends object>(
  Component: ComponentType<P>,
  options: {
    delay?: number;
    placeholder?: ReactNode;
    threshold?: number;
  } = {}
) {
  const { delay = 0, placeholder, threshold = 0.1 } = options;

  return function LazyRenderComponent(props: P) {
    const [shouldRender, setShouldRender] = useState(delay === 0);
    const [isVisible, setIsVisible] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    // 지연 렌더링
    useEffect(() => {
      if (delay > 0) {
        const timer = setTimeout(() => setShouldRender(true), delay);
        return () => clearTimeout(timer);
      }
    }, []); // Remove unnecessary dependency: delay

    // Intersection Observer를 사용한 가시성 감지
    useEffect(() => {
      if (!ref.current) return;

      const observer = new IntersectionObserver(
        ([entry]) => {
          setIsVisible(entry.isIntersecting);
        },
        { threshold }
      );

      observer.observe(ref.current);
      return () => observer.disconnect();
    }, []); // Remove unnecessary dependency: threshold

    if (!shouldRender) {
      return (
        <div ref={ref} className="animate-pulse bg-gray-200 rounded">
          {placeholder}
        </div>
      );
    }

    return (
      <AnimatePresence>
        {isVisible && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            <Component {...props} />
          </motion.div>
        )}
      </AnimatePresence>
    );
  };
}

// 캐시된 컴포넌트 HOC
export function withCache<P extends object>(
  Component: ComponentType<P>,
  getCacheKey: (props: P) => string,
  ttl: number = 5 * 60 * 1000 // 5분 기본값
) {
  const cache = new Map<string, { component: ReactNode; timestamp: number }>();

  return function CachedComponent(props: P) {
    const cacheKey = getCacheKey(props);
    const cached = cache.get(cacheKey);
    const now = Date.now();

    if (cached && now - cached.timestamp < ttl) {
      return <>{cached.component}</>;
    }

    const component = <Component {...props} />;
    cache.set(cacheKey, { component, timestamp: now });

    // 캐시 크기 제한 (100개 초과 시 오래된 항목 제거)
    if (cache.size > 100) {
      const oldestKey = Array.from(cache.keys())[0];
      cache.delete(oldestKey);
    }

    return component;
  };
}