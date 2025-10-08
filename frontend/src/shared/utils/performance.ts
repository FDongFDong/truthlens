/**
 * TruthLens 성능 모니터링 및 최적화 유틸리티
 *
 * 의도: 실시간 성능 모니터링, 메트릭 수집, 최적화 제안
 * 범위: API 성능, 렌더링 성능, 메모리 사용량, 사용자 경험 메트릭
 * 환경: 프로덕션 및 개발 환경 모두 지원
 */

/**
 * 성능 메트릭 타입
 */
export interface PerformanceMetric {
  name: string;
  value: number;
  unit: string;
  timestamp: number;
  category: 'api' | 'rendering' | 'memory' | 'user' | 'network';
  severity: 'info' | 'warning' | 'critical';
  metadata?: Record<string, any>;
}

/**
 * Core Web Vitals 메트릭
 */
export interface CoreWebVitals {
  lcp: number; // Largest Contentful Paint
  fid: number; // First Input Delay
  cls: number; // Cumulative Layout Shift
  fcp: number; // First Contentful Paint
  ttfb: number; // Time to First Byte
}

/**
 * 사용자 경험 메트릭
 */
export interface UserExperienceMetrics {
  pageLoadTime: number;
  timeToInteractive: number;
  firstMeaningfulPaint: number;
  totalBlockingTime: number;
  speedIndex: number;
}

/**
 * API 성능 메트릭
 */
export interface APIPerformanceMetrics {
  requestDuration: number;
  responseSize: number;
  errorRate: number;
  throughput: number; // requests per second
  cacheHitRate: number;
  retryCount: number;
}

/**
 * 메모리 사용량 메트릭
 */
export interface MemoryMetrics {
  usedJSHeapSize: number;
  totalJSHeapSize: number;
  jsHeapSizeLimit: number;
  usagePercentage: number;
}

/**
 * 성능 모니터링 클래스
 */
export class PerformanceMonitor {
  private metrics: PerformanceMetric[] = [];
  private observers: PerformanceObserver[] = [];
  private readonly MAX_METRICS = 1000;

  constructor() {
    this.initializeObservers();
    this.startPeriodicCollection();
  }

  /**
   * Performance Observer 초기화
   */
  private initializeObservers(): void {
    try {
      // Navigation Timing
      if ('PerformanceObserver' in window) {
        const navObserver = new PerformanceObserver((list) => {
          list.getEntries().forEach((entry) => {
            if (entry.entryType === 'navigation') {
              this.collectNavigationMetrics(entry as PerformanceNavigationTiming);
            }
          });
        });

        navObserver.observe({ entryTypes: ['navigation'] });
        this.observers.push(navObserver);

        // Largest Contentful Paint
        const lcpObserver = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const lastEntry = entries[entries.length - 1];
          this.addMetric({
            name: 'lcp',
            value: lastEntry.startTime,
            unit: 'ms',
            timestamp: Date.now(),
            category: 'user',
            severity: lastEntry.startTime > 2500 ? 'critical' : lastEntry.startTime > 1200 ? 'warning' : 'info'
          });
        });

        lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });
        this.observers.push(lcpObserver);

        // First Input Delay
        const fidObserver = new PerformanceObserver((list) => {
          list.getEntries().forEach((entry) => {
            this.addMetric({
              name: 'fid',
              value: (entry as any).processingStart - entry.startTime,
              unit: 'ms',
              timestamp: Date.now(),
              category: 'user',
              severity: entry.duration > 100 ? 'critical' : entry.duration > 50 ? 'warning' : 'info'
            });
          });
        });

        fidObserver.observe({ entryTypes: ['first-input'] });
        this.observers.push(fidObserver);

        // Cumulative Layout Shift
        const clsObserver = new PerformanceObserver((list) => {
          let clsValue = 0;
          list.getEntries().forEach((entry) => {
            if (!(entry as any).hadRecentInput) {
              clsValue += (entry as any).value;
            }
          });

          this.addMetric({
            name: 'cls',
            value: clsValue,
            unit: 'score',
            timestamp: Date.now(),
            category: 'user',
            severity: clsValue > 0.25 ? 'critical' : clsValue > 0.1 ? 'warning' : 'info'
          });
        });

        clsObserver.observe({ entryTypes: ['layout-shift'] });
        this.observers.push(clsObserver);

        // Resource Timing
        const resourceObserver = new PerformanceObserver((list) => {
          list.getEntries().forEach((entry) => {
            this.collectResourceMetrics(entry as PerformanceResourceTiming);
          });
        });

        resourceObserver.observe({ entryTypes: ['resource'] });
        this.observers.push(resourceObserver);
      }
    } catch (error) {
      console.warn('Performance Observer 초기화 실패:', error);
    }
  }

  /**
   * 주기적 메트릭 수집 시작
   */
  private startPeriodicCollection(): void {
    // 매 5초마다 메모리 메트릭 수집
    setInterval(() => {
      this.collectMemoryMetrics();
    }, 5000);

    // 매 30초마다 종합 성능 체크
    setInterval(() => {
      this.performHealthCheck();
    }, 30000);
  }

  /**
   * Navigation 메트릭 수집
   */
  private collectNavigationMetrics(entry: PerformanceNavigationTiming): void {
    const metrics = [
      {
        name: 'dns_lookup',
        value: entry.domainLookupEnd - entry.domainLookupStart,
        unit: 'ms',
        category: 'network' as const
      },
      {
        name: 'tcp_connection',
        value: entry.connectEnd - entry.connectStart,
        unit: 'ms',
        category: 'network' as const
      },
      {
        name: 'server_response',
        value: entry.responseEnd - entry.requestStart,
        unit: 'ms',
        category: 'network' as const
      },
      {
        name: 'dom_processing',
        value: entry.domComplete - entry.domContentLoadedEventStart,
        unit: 'ms',
        category: 'rendering' as const
      },
      {
        name: 'page_load_complete',
        value: entry.loadEventEnd - entry.fetchStart,
        unit: 'ms',
        category: 'user' as const
      }
    ];

    metrics.forEach(metric => {
      this.addMetric({
        ...metric,
        timestamp: Date.now(),
        severity: this.getSeverityForMetric(metric.name, metric.value)
      });
    });
  }

  /**
   * Resource 메트릭 수집
   */
  private collectResourceMetrics(entry: PerformanceResourceTiming): void {
    // API 호출만 필터링
    if (entry.name.includes('/api/')) {
      this.addMetric({
        name: 'api_request_duration',
        value: entry.responseEnd - entry.requestStart,
        unit: 'ms',
        timestamp: Date.now(),
        category: 'api',
        severity: this.getSeverityForMetric('api_request_duration', entry.responseEnd - entry.requestStart),
        metadata: {
          url: entry.name,
          size: entry.transferSize,
          cached: entry.transferSize === 0
        }
      });

      this.addMetric({
        name: 'api_response_size',
        value: entry.transferSize,
        unit: 'bytes',
        timestamp: Date.now(),
        category: 'api',
        severity: entry.transferSize > 1024 * 1024 ? 'warning' : 'info', // 1MB 임계값
        metadata: {
          url: entry.name,
          cached: entry.transferSize === 0
        }
      });
    }
  }

  /**
   * 메모리 메트릭 수집
   */
  private collectMemoryMetrics(): void {
    if ('memory' in performance) {
      const memory = (performance as any).memory;
      const usagePercentage = (memory.usedJSHeapSize / memory.jsHeapSizeLimit) * 100;

      this.addMetric({
        name: 'memory_usage',
        value: memory.usedJSHeapSize,
        unit: 'bytes',
        timestamp: Date.now(),
        category: 'memory',
        severity: usagePercentage > 90 ? 'critical' : usagePercentage > 70 ? 'warning' : 'info',
        metadata: {
          totalHeapSize: memory.totalJSHeapSize,
          heapSizeLimit: memory.jsHeapSizeLimit,
          usagePercentage
        }
      });
    }
  }

  /**
   * 건강성 체크 수행
   */
  private performHealthCheck(): void {
    const recentMetrics = this.getRecentMetrics(30000); // 최근 30초
    const criticalMetrics = recentMetrics.filter(m => m.severity === 'critical');
    const warningMetrics = recentMetrics.filter(m => m.severity === 'warning');

    if (criticalMetrics.length > 0) {
      console.warn('🚨 Critical performance issues detected:', criticalMetrics);
      this.triggerPerformanceAlert('critical', criticalMetrics);
    } else if (warningMetrics.length > 3) {
      console.warn('⚠️ Multiple performance warnings:', warningMetrics);
      this.triggerPerformanceAlert('warning', warningMetrics);
    }
  }

  /**
   * 메트릭 심각도 결정
   */
  private getSeverityForMetric(name: string, value: number): 'info' | 'warning' | 'critical' {
    const thresholds: Record<string, { warning: number; critical: number }> = {
      'api_request_duration': { warning: 1000, critical: 3000 },
      'dns_lookup': { warning: 100, critical: 500 },
      'tcp_connection': { warning: 100, critical: 1000 },
      'server_response': { warning: 500, critical: 2000 },
      'dom_processing': { warning: 1000, critical: 3000 },
      'page_load_complete': { warning: 3000, critical: 5000 }
    };

    const threshold = thresholds[name];
    if (!threshold) return 'info';

    if (value >= threshold.critical) return 'critical';
    if (value >= threshold.warning) return 'warning';
    return 'info';
  }

  /**
   * 성능 알림 트리거
   */
  private triggerPerformanceAlert(level: 'warning' | 'critical', metrics: PerformanceMetric[]): void {
    // 실제 환경에서는 알림 서비스로 전송
    const event = new CustomEvent('performance-alert', {
      detail: { level, metrics, timestamp: Date.now() }
    });
    window.dispatchEvent(event);

    // 개발 환경에서는 콘솔에 출력
    if (process.env.NODE_ENV === 'development') {
      console.group(`🎯 Performance Alert (${level})`);
      metrics.forEach(metric => {
        console.log(`${metric.name}: ${metric.value}${metric.unit}`);
      });
      console.groupEnd();
    }
  }

  /**
   * 메트릭 추가
   */
  public addMetric(metric: PerformanceMetric): void {
    this.metrics.unshift(metric);

    // 최대 메트릭 수 제한
    if (this.metrics.length > this.MAX_METRICS) {
      this.metrics.splice(this.MAX_METRICS);
    }

    // 실시간 모니터링 이벤트 발송
    const event = new CustomEvent('performance-metric', { detail: metric });
    window.dispatchEvent(event);
  }

  /**
   * 최근 메트릭 조회
   */
  public getRecentMetrics(timeWindow: number = 60000): PerformanceMetric[] {
    const cutoff = Date.now() - timeWindow;
    return this.metrics.filter(metric => metric.timestamp >= cutoff);
  }

  /**
   * 카테고리별 메트릭 조회
   */
  public getMetricsByCategory(category: PerformanceMetric['category']): PerformanceMetric[] {
    return this.metrics.filter(metric => metric.category === category);
  }

  /**
   * Core Web Vitals 요약
   */
  public getCoreWebVitals(): Partial<CoreWebVitals> {
    const recentMetrics = this.getRecentMetrics(10000); // 최근 10초

    const getLatestMetric = (name: string) => {
      const metric = recentMetrics.find(m => m.name === name);
      return metric ? metric.value : 0;
    };

    return {
      lcp: getLatestMetric('lcp'),
      fid: getLatestMetric('fid'),
      cls: getLatestMetric('cls'),
      fcp: getLatestMetric('fcp'),
      ttfb: getLatestMetric('server_response')
    };
  }

  /**
   * 성능 요약 리포트
   */
  public getPerformanceSummary(): {
    overall: 'good' | 'needs-improvement' | 'poor';
    coreWebVitals: Partial<CoreWebVitals>;
    recommendations: string[];
    criticalIssues: PerformanceMetric[];
  } {
    const recentMetrics = this.getRecentMetrics(60000); // 최근 1분
    const criticalIssues = recentMetrics.filter(m => m.severity === 'critical');
    const warningIssues = recentMetrics.filter(m => m.severity === 'warning');

    const coreWebVitals = this.getCoreWebVitals();
    const recommendations: string[] = [];

    // 전체 성능 평가
    let overall: 'good' | 'needs-improvement' | 'poor' = 'good';

    if (criticalIssues.length > 0) {
      overall = 'poor';
    } else if (warningIssues.length > 2) {
      overall = 'needs-improvement';
    }

    // 권장사항 생성
    if (coreWebVitals.lcp && coreWebVitals.lcp > 2500) {
      recommendations.push('Largest Contentful Paint 개선 필요 - 이미지 최적화 고려');
    }

    if (coreWebVitals.fid && coreWebVitals.fid > 100) {
      recommendations.push('First Input Delay 개선 필요 - JavaScript 실행 최적화 고려');
    }

    if (coreWebVitals.cls && coreWebVitals.cls > 0.1) {
      recommendations.push('Cumulative Layout Shift 개선 필요 - 레이아웃 안정성 향상');
    }

    const apiMetrics = this.getMetricsByCategory('api');
    const slowApiCalls = apiMetrics.filter(m => m.value > 1000);
    if (slowApiCalls.length > 0) {
      recommendations.push('API 응답 시간 최적화 필요 - 캐싱 또는 압축 고려');
    }

    const memoryMetrics = this.getMetricsByCategory('memory');
    const highMemoryUsage = memoryMetrics.find(m => m.metadata?.usagePercentage > 70);
    if (highMemoryUsage) {
      recommendations.push('메모리 사용량 최적화 필요 - 메모리 누수 확인');
    }

    return {
      overall,
      coreWebVitals,
      recommendations,
      criticalIssues
    };
  }

  /**
   * 메트릭 내보내기
   */
  public exportMetrics(format: 'json' | 'csv' = 'json'): string {
    if (format === 'csv') {
      const headers = ['timestamp', 'name', 'value', 'unit', 'category', 'severity'];
      const rows = this.metrics.map(metric => [
        new Date(metric.timestamp).toISOString(),
        metric.name,
        metric.value.toString(),
        metric.unit,
        metric.category,
        metric.severity
      ]);

      return [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    }

    return JSON.stringify(this.metrics, null, 2);
  }

  /**
   * 정리
   */
  public destroy(): void {
    this.observers.forEach(observer => observer.disconnect());
    this.observers = [];
    this.metrics = [];
  }
}

/**
 * 성능 최적화 도우미
 */
export class PerformanceOptimizer {
  /**
   * 디바운스 함수
   */
  static debounce<T extends (...args: any[]) => any>(
    func: T,
    wait: number
  ): (...args: Parameters<T>) => void {
    let timeout: NodeJS.Timeout;
    return (...args: Parameters<T>) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => func(...args), wait);
    };
  }

  /**
   * 스로틀 함수
   */
  static throttle<T extends (...args: any[]) => any>(
    func: T,
    limit: number
  ): (...args: Parameters<T>) => void {
    let inThrottle: boolean;
    return (...args: Parameters<T>) => {
      if (!inThrottle) {
        func(...args);
        inThrottle = true;
        setTimeout(() => (inThrottle = false), limit);
      }
    };
  }

  /**
   * 지연 로딩 구현
   */
  static createLazyLoader<T>(
    loader: () => Promise<T>,
    placeholder?: T
  ): {
    load: () => Promise<T>;
    isLoaded: () => boolean;
    getValue: () => T | undefined;
  } {
    let loaded = false;
    let value: T | undefined = placeholder;
    let loadPromise: Promise<T> | null = null;

    return {
      load: () => {
        if (!loadPromise) {
          loadPromise = loader().then(result => {
            value = result;
            loaded = true;
            return result;
          });
        }
        return loadPromise;
      },
      isLoaded: () => loaded,
      getValue: () => value
    };
  }

  /**
   * 메모화 구현
   */
  static memoize<T extends (...args: any[]) => any>(
    func: T,
    keyGenerator?: (...args: Parameters<T>) => string
  ): T {
    const cache = new Map<string, ReturnType<T>>();

    return ((...args: Parameters<T>) => {
      const key = keyGenerator ? keyGenerator(...args) : JSON.stringify(args);

      if (cache.has(key)) {
        return cache.get(key);
      }

      const result = func(...args);
      cache.set(key, result);
      return result;
    }) as T;
  }

  /**
   * 배치 처리
   */
  static createBatcher<T, R>(
    batchProcessor: (items: T[]) => Promise<R[]>,
    batchSize: number = 10,
    delay: number = 100
  ): (item: T) => Promise<R> {
    let batch: Array<{ item: T; resolve: (value: R) => void; reject: (error: any) => void }> = [];
    let timer: NodeJS.Timeout | null = null;

    const processBatch = async () => {
      const currentBatch = batch;
      batch = [];
      timer = null;

      try {
        const results = await batchProcessor(currentBatch.map(b => b.item));
        currentBatch.forEach((batchItem, index) => {
          batchItem.resolve(results[index]);
        });
      } catch (error) {
        currentBatch.forEach(batchItem => {
          batchItem.reject(error);
        });
      }
    };

    return (item: T): Promise<R> => {
      return new Promise((resolve, reject) => {
        batch.push({ item, resolve, reject });

        if (batch.length >= batchSize) {
          if (timer) {
            clearTimeout(timer);
            timer = null;
          }
          processBatch();
        } else if (timer === null) {
          timer = setTimeout(processBatch, delay);
        }
      });
    };
  }
}

// 전역 성능 모니터 인스턴스
export const globalPerformanceMonitor = new PerformanceMonitor();

// 개발 환경에서 전역 접근 허용
if (process.env.NODE_ENV === 'development') {
  (window as any).__performanceMonitor = globalPerformanceMonitor;
}