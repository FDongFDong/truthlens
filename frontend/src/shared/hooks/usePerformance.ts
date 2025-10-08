/**
 * 성능 측정과 모니터링을 위한 커스텀 훅들
 *
 * 의도: Core Web Vitals과 렌더링 성능을 측정하여 사용자 경험 최적화
 * 전제: modern browser support for PerformanceObserver API
 */

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';

// 기본 성능 예산 값들
export const DEFAULT_BUDGET = {
  LCP: 2500, // Largest Contentful Paint (ms)
  FID: 100,  // First Input Delay (ms)
  CLS: 0.1,  // Cumulative Layout Shift
  FCP: 1800, // First Contentful Paint (ms)
  TTI: 3800, // Time to Interactive (ms)
  TBT: 200,  // Total Blocking Time (ms)
};

export interface PerformanceBudget {
  LCP?: number;
  FID?: number;
  CLS?: number;
  FCP?: number;
  TTI?: number;
  TBT?: number;
}

export interface PerformanceMetrics {
  coreWebVitals: {
    LCP: number | null;
    FID: number | null;
    CLS: number | null;
    FCP: number | null;
    TTI: number | null;
    TBT: number | null;
  };
  networkInfo?: {
    type?: string;
    effectiveType?: string;
    downlink?: number;
    rtt?: number;
  };
  memoryInfo?: {
    usedJSHeapSize?: number;
    totalJSHeapSize?: number;
    jsHeapSizeLimit?: number;
  };
  lastUpdated: number;
}

// Core Web Vitals와 성능 예산 모니터링 훅
export function usePerformanceMonitoring(budget: PerformanceBudget = {}) {
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    coreWebVitals: {
      LCP: null,
      FID: null,
      CLS: null,
      FCP: null,
      TTI: null,
      TBT: null,
    },
    lastUpdated: Date.now(),
  });

  const [budgetViolations, setBudgetViolations] = useState<string[]>([]);

  // Memoize performanceBudget to prevent unnecessary re-renders
  const performanceBudget = useMemo(() => ({ ...DEFAULT_BUDGET, ...budget }), [budget]);

  // Core Web Vitals 측정
  useEffect(() => {
    if (typeof window === 'undefined' || !('PerformanceObserver' in window)) {
      return;
    }

    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        switch (entry.entryType) {
          case 'largest-contentful-paint':
            setMetrics(prev => ({
              ...prev,
              coreWebVitals: {
                ...prev.coreWebVitals,
                LCP: entry.startTime,
              },
              lastUpdated: Date.now(),
            }));
            break;

          case 'first-input':
            setMetrics(prev => ({
              ...prev,
              coreWebVitals: {
                ...prev.coreWebVitals,
                FID: (entry as any).processingStart - entry.startTime,
              },
              lastUpdated: Date.now(),
            }));
            break;

          case 'layout-shift':
            if (!(entry as any).hadRecentInput) {
              setMetrics(prev => ({
                ...prev,
                coreWebVitals: {
                  ...prev.coreWebVitals,
                  CLS: (prev.coreWebVitals.CLS || 0) + (entry as any).value,
                },
                lastUpdated: Date.now(),
              }));
            }
            break;

          case 'paint':
            if (entry.name === 'first-contentful-paint') {
              setMetrics(prev => ({
                ...prev,
                coreWebVitals: {
                  ...prev.coreWebVitals,
                  FCP: entry.startTime,
                },
                lastUpdated: Date.now(),
              }));
            }
            break;

          case 'navigation':
            const navEntry = entry as PerformanceNavigationTiming;
            // Use startTime for navigation entries as navigationStart is not available
            const startTime = navEntry.startTime || 0;
            setMetrics(prev => ({
              ...prev,
              coreWebVitals: {
                ...prev.coreWebVitals,
                TTI: navEntry.domInteractive - startTime,
              },
              lastUpdated: Date.now(),
            }));
            break;

          case 'long-task':
            setMetrics(prev => ({
              ...prev,
              coreWebVitals: {
                ...prev.coreWebVitals,
                TBT: (prev.coreWebVitals.TBT || 0) + Math.max(0, entry.duration - 50),
              },
              lastUpdated: Date.now(),
            }));
            break;
        }
      }
    });

    try {
      observer.observe({ type: 'largest-contentful-paint', buffered: true });
      observer.observe({ type: 'first-input', buffered: true });
      observer.observe({ type: 'layout-shift', buffered: true });
      observer.observe({ type: 'paint', buffered: true });
      observer.observe({ type: 'navigation', buffered: true });
      observer.observe({ type: 'longtask', buffered: true });
    } catch (error) {
      console.warn('Performance Observer 설정 오류:', error);
    }

    return () => observer.disconnect();
  }, []);

  // 네트워크 정보 수집
  useEffect(() => {
    if (typeof window === 'undefined' || !('navigator' in window) || !('connection' in navigator)) {
      return;
    }

    const connection = (navigator as any).connection;
    setMetrics(prev => ({
      ...prev,
      networkInfo: {
        type: connection?.type,
        effectiveType: connection?.effectiveType,
        downlink: connection?.downlink,
        rtt: connection?.rtt,
      },
    }));

    const handleNetworkChange = () => {
      setMetrics(prev => ({
        ...prev,
        networkInfo: {
          type: connection?.type,
          effectiveType: connection?.effectiveType,
          downlink: connection?.downlink,
          rtt: connection?.rtt,
        },
        lastUpdated: Date.now(),
      }));
    };

    connection?.addEventListener('change', handleNetworkChange);
    return () => connection?.removeEventListener('change', handleNetworkChange);
  }, []);

  // 메모리 정보 수집
  useEffect(() => {
    if (typeof window === 'undefined' || !('performance' in window) || !('memory' in (window as any).performance)) {
      return;
    }

    const updateMemoryInfo = () => {
      const memory = (window as any).performance.memory;
      setMetrics(prev => ({
        ...prev,
        memoryInfo: {
          usedJSHeapSize: memory?.usedJSHeapSize,
          totalJSHeapSize: memory?.totalJSHeapSize,
          jsHeapSizeLimit: memory?.jsHeapSizeLimit,
        },
        lastUpdated: Date.now(),
      }));
    };

    updateMemoryInfo();
    const interval = setInterval(updateMemoryInfo, 5000);
    return () => clearInterval(interval);
  }, []);

  // 성능 예산 위반 검사
  useEffect(() => {
    const violations: string[] = [];

    if (metrics.coreWebVitals.LCP && metrics.coreWebVitals.LCP > performanceBudget.LCP) {
      violations.push(`LCP: ${metrics.coreWebVitals.LCP.toFixed(0)}ms (예산: ${performanceBudget.LCP}ms)`);
    }

    if (metrics.coreWebVitals.FID && metrics.coreWebVitals.FID > performanceBudget.FID) {
      violations.push(`FID: ${metrics.coreWebVitals.FID.toFixed(0)}ms (예산: ${performanceBudget.FID}ms)`);
    }

    if (metrics.coreWebVitals.CLS && metrics.coreWebVitals.CLS > performanceBudget.CLS) {
      violations.push(`CLS: ${metrics.coreWebVitals.CLS.toFixed(3)} (예산: ${performanceBudget.CLS})`);
    }

    if (metrics.coreWebVitals.FCP && metrics.coreWebVitals.FCP > performanceBudget.FCP) {
      violations.push(`FCP: ${metrics.coreWebVitals.FCP.toFixed(0)}ms (예산: ${performanceBudget.FCP}ms)`);
    }

    setBudgetViolations(violations);
  }, [metrics, performanceBudget]);

  // 성능 등급 계산
  const getPerformanceGrade = useCallback(() => {
    const { LCP, FID, CLS, FCP } = metrics.coreWebVitals;
    let score = 0;
    let maxScore = 0;

    if (LCP !== null) {
      maxScore += 25;
      if (LCP <= 2500) score += 25;
      else if (LCP <= 4000) score += 15;
      else score += 5;
    }

    if (FID !== null) {
      maxScore += 25;
      if (FID <= 100) score += 25;
      else if (FID <= 300) score += 15;
      else score += 5;
    }

    if (CLS !== null) {
      maxScore += 25;
      if (CLS <= 0.1) score += 25;
      else if (CLS <= 0.25) score += 15;
      else score += 5;
    }

    if (FCP !== null) {
      maxScore += 25;
      if (FCP <= 1800) score += 25;
      else if (FCP <= 3000) score += 15;
      else score += 5;
    }

    const percentage = maxScore > 0 ? (score / maxScore) * 100 : 0;

    if (percentage >= 90) return 'A';
    if (percentage >= 80) return 'B';
    if (percentage >= 70) return 'C';
    if (percentage >= 60) return 'D';
    return 'F';
  }, [metrics.coreWebVitals]);

  return {
    metrics,
    budgetViolations,
    performanceGrade: getPerformanceGrade(),
    hasViolations: budgetViolations.length > 0,
  };
}

// 렌더링 성능 측정 훅
export function useRenderPerformance(componentName: string = 'Unknown') {
  const renderStartTime = useRef<number>(0);
  const [renderTime, setRenderTime] = useState<number>(0);
  const [renderCount, setRenderCount] = useState<number>(0);

  useEffect(() => {
    renderStartTime.current = performance.now();
  });

  useEffect(() => {
    const endTime = performance.now();
    const duration = endTime - renderStartTime.current;
    setRenderTime(duration);
    setRenderCount(prev => prev + 1);

    // 개발 모드에서 성능 경고
    if (process.env.NODE_ENV === 'development' && duration > 16) {
      console.warn(`⚠️ ${componentName}: 렌더링 시간 ${duration.toFixed(2)}ms (목표: <16ms)`);
    }
  }, [componentName]); // Add componentName as dependency

  return { renderTime, renderCount };
}

// 메모리 누수 감지 훅
export function useMemoryLeakDetection() {
  const [isMemoryLeaking, setIsMemoryLeaking] = useState(false);
  const memoryHistory = useRef<number[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('performance' in window) || !('memory' in (window as any).performance)) {
      return;
    }

    const checkMemoryUsage = () => {
      const memory = (window as any).performance.memory;
      const currentUsage = memory?.usedJSHeapSize || 0;

      memoryHistory.current.push(currentUsage);

      // 최근 10개 측정값만 유지
      if (memoryHistory.current.length > 10) {
        memoryHistory.current = memoryHistory.current.slice(-10);
      }

      // 메모리 사용량이 지속적으로 증가하는지 확인
      if (memoryHistory.current.length >= 5) {
        const recentValues = memoryHistory.current.slice(-5);
        const isIncreasing = recentValues.every((value, index) => {
          return index === 0 || value > recentValues[index - 1];
        });

        // 최근 값이 첫 번째 값의 150% 이상이면 누수 가능성
        const increaseRatio = recentValues[4] / recentValues[0];
        setIsMemoryLeaking(isIncreasing && increaseRatio > 1.5);
      }
    };

    checkMemoryUsage();
    const interval = setInterval(checkMemoryUsage, 3000);
    return () => clearInterval(interval);
  }, []);

  return { isMemoryLeaking, memoryHistory: memoryHistory.current };
}

// 리소스 로딩 성능 측정 훅
export function useResourcePerformance() {
  const [resources, setResources] = useState<PerformanceResourceTiming[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('PerformanceObserver' in window)) {
      return;
    }

    const observer = new PerformanceObserver((list) => {
      const newResources = list.getEntries() as PerformanceResourceTiming[];
      setResources(prev => [...prev, ...newResources]);
    });

    try {
      observer.observe({ type: 'resource', buffered: true });
    } catch (error) {
      console.warn('Resource Performance Observer 설정 오류:', error);
    }

    return () => observer.disconnect();
  }, []);

  const getResourceStats = useCallback(() => {
    const stats = {
      totalRequests: resources.length,
      totalTransferSize: 0,
      totalDuration: 0,
      slowestResource: null as PerformanceResourceTiming | null,
      largestResource: null as PerformanceResourceTiming | null,
      byType: {} as Record<string, { count: number; size: number; duration: number }>,
    };

    resources.forEach(resource => {
      const duration = resource.responseEnd - resource.requestStart;
      const transferSize = resource.transferSize || 0;

      stats.totalTransferSize += transferSize;
      stats.totalDuration += duration;

      if (!stats.slowestResource || duration > (stats.slowestResource.responseEnd - stats.slowestResource.requestStart)) {
        stats.slowestResource = resource;
      }

      if (!stats.largestResource || transferSize > (stats.largestResource.transferSize || 0)) {
        stats.largestResource = resource;
      }

      // 리소스 타입별 분류
      const type = getResourceType(resource.name);
      if (!stats.byType[type]) {
        stats.byType[type] = { count: 0, size: 0, duration: 0 };
      }
      stats.byType[type].count++;
      stats.byType[type].size += transferSize;
      stats.byType[type].duration += duration;
    });

    return stats;
  }, [resources]);

  return { resources, getResourceStats };
}

// 리소스 타입 분류 함수
function getResourceType(url: string): string {
  if (url.includes('.js')) return 'javascript';
  if (url.includes('.css')) return 'stylesheet';
  if (url.match(/\.(jpg|jpeg|png|gif|webp|svg)$/i)) return 'image';
  if (url.match(/\.(woff|woff2|ttf|eot)$/i)) return 'font';
  if (url.includes('api/') || url.includes('.json')) return 'api';
  return 'other';
}

// FPS 측정 훅
export function useFPSMonitoring() {
  const [fps, setFps] = useState<number>(60);
  const frameCount = useRef<number>(0);
  const lastTime = useRef<number>(performance.now());

  useEffect(() => {
    let animationId: number;

    const measureFPS = () => {
      frameCount.current++;
      const currentTime = performance.now();

      if (currentTime - lastTime.current >= 1000) {
        setFps(Math.round((frameCount.current * 1000) / (currentTime - lastTime.current)));
        frameCount.current = 0;
        lastTime.current = currentTime;
      }

      animationId = requestAnimationFrame(measureFPS);
    };

    animationId = requestAnimationFrame(measureFPS);
    return () => cancelAnimationFrame(animationId);
  }, []);

  return { fps, isSmooth: fps >= 55 };
}