/**
 * TruthLens 실제 성능 모니터링 유틸리티
 *
 * 목적: 실제 사용자 환경에서의 성능 메트릭 수집 및 분석
 * 특징: Core Web Vitals, 실제 사용자 시나리오 성능 측정
 */

import { Page } from '@playwright/test';

// 성능 임계값 정의
export const PERFORMANCE_THRESHOLDS = {
  // Core Web Vitals
  LCP: 2500,        // Largest Contentful Paint (ms)
  FID: 100,         // First Input Delay (ms)
  CLS: 0.1,         // Cumulative Layout Shift

  // Loading Performance
  FCP: 1800,        // First Contentful Paint (ms)
  TTI: 3800,        // Time to Interactive (ms)
  TBT: 300,         // Total Blocking Time (ms)

  // Application Specific
  pageLoad: 2000,   // Initial page load (ms)
  analysisLite: 3000, // Lite mode analysis (ms)
  analysisPro: 8000,  // Pro mode analysis (ms)

  // Memory
  memoryLimit: 100 * 1024 * 1024, // 100MB

  // Network
  apiResponse: 5000 // API response time (ms)
};

// 성능 등급 정의
export enum PerformanceGrade {
  EXCELLENT = 'excellent',
  GOOD = 'good',
  NEEDS_IMPROVEMENT = 'needs_improvement',
  POOR = 'poor'
}

// 성능 메트릭 인터페이스
export interface PerformanceMetrics {
  // Core Web Vitals
  lcp?: number;
  fid?: number;
  cls?: number;

  // Loading Metrics
  fcp?: number;
  tti?: number;
  tbt?: number;

  // Custom Metrics
  pageLoadTime: number;
  analysisTime?: number;

  // Resource Metrics
  resourceCount?: number;
  totalResourceSize?: number;

  // Memory Metrics
  memoryUsage?: {
    used: number;
    total: number;
    limit: number;
  };

  // Timestamp
  timestamp: string;
  userAgent: string;
}

// 성능 리포트 인터페이스
export interface PerformanceReport {
  metrics: PerformanceMetrics;
  grades: Record<string, PerformanceGrade>;
  recommendations: string[];
  overallGrade: PerformanceGrade;
}

// Core Web Vitals 측정
export async function measureCoreWebVitals(page: Page): Promise<{
  lcp: number;
  fid: number;
  cls: number;
}> {
  return await page.evaluate(() => {
    return new Promise((resolve) => {
      const metrics = {
        lcp: 0,
        fid: 0,
        cls: 0
      };

      // LCP 측정
      const lcpObserver = new PerformanceObserver((entryList) => {
        const entries = entryList.getEntries();
        const lastEntry = entries[entries.length - 1];
        if (lastEntry) {
          metrics.lcp = lastEntry.startTime;
        }
      });
      lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });

      // FID 측정
      const fidObserver = new PerformanceObserver((entryList) => {
        const entries = entryList.getEntries();
        entries.forEach(entry => {
          metrics.fid = (entry as any).processingStart - entry.startTime;
        });
      });
      fidObserver.observe({ type: 'first-input', buffered: true });

      // CLS 측정
      let clsValue = 0;
      const clsObserver = new PerformanceObserver((entryList) => {
        const entries = entryList.getEntries();
        entries.forEach(entry => {
          if (!(entry as any).hadRecentInput) {
            clsValue += (entry as any).value;
          }
        });
        metrics.cls = clsValue;
      });
      clsObserver.observe({ type: 'layout-shift', buffered: true });

      // 3초 후 결과 반환
      setTimeout(() => {
        lcpObserver.disconnect();
        fidObserver.disconnect();
        clsObserver.disconnect();
        resolve(metrics);
      }, 3000);
    });
  });
}

// 페이지 로드 성능 측정
export async function measurePageLoadPerformance(page: Page): Promise<{
  navigationTiming: any;
  resourceTiming: any[];
  paintTiming: any[];
}> {
  return await page.evaluate(() => {
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    const resources = performance.getEntriesByType('resource');
    const paints = performance.getEntriesByType('paint');

    return {
      navigationTiming: {
        domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
        loadComplete: navigation.loadEventEnd - navigation.loadEventStart,
        dnsLookup: navigation.domainLookupEnd - navigation.domainLookupStart,
        tcpConnection: navigation.connectEnd - navigation.connectStart,
        serverResponse: navigation.responseEnd - navigation.responseStart,
        firstByte: navigation.responseStart - navigation.requestStart
      },
      resourceTiming: resources.map(resource => ({
        name: resource.name,
        type: (resource as any).initiatorType,
        size: (resource as any).transferSize || 0,
        duration: resource.duration,
        startTime: resource.startTime
      })),
      paintTiming: paints.map(paint => ({
        name: paint.name,
        startTime: paint.startTime
      }))
    };
  });
}

// 메모리 사용량 측정
export async function measureMemoryUsage(page: Page): Promise<{
  used: number;
  total: number;
  limit: number;
} | null> {
  return await page.evaluate(() => {
    if ((performance as any).memory) {
      return {
        used: (performance as any).memory.usedJSHeapSize,
        total: (performance as any).memory.totalJSHeapSize,
        limit: (performance as any).memory.jsHeapSizeLimit
      };
    }
    return null;
  });
}

// Long Task 측정 (메인 스레드 블로킹)
export async function measureLongTasks(page: Page, durationMs: number = 5000): Promise<number[]> {
  return await page.evaluate((duration) => {
    return new Promise<number[]>((resolve) => {
      const longTasks: number[] = [];

      const observer = new PerformanceObserver((entryList) => {
        const entries = entryList.getEntries();
        entries.forEach(entry => {
          longTasks.push(entry.duration);
        });
      });

      observer.observe({ type: 'longtask', buffered: true });

      setTimeout(() => {
        observer.disconnect();
        resolve(longTasks);
      }, duration);
    });
  }, durationMs);
}

// 네트워크 성능 분석
export async function analyzeNetworkPerformance(
  resourceTiming: any[]
): Promise<{
  totalSize: number;
  averageResponseTime: number;
  slowestResources: any[];
  resourcesByType: Record<string, any[]>;
}> {
  const totalSize = resourceTiming.reduce((sum, resource) => sum + (resource.size || 0), 0);
  const averageResponseTime = resourceTiming.reduce((sum, resource) => sum + resource.duration, 0) / resourceTiming.length;

  // 가장 느린 리소스들 (상위 5개)
  const slowestResources = resourceTiming
    .sort((a, b) => b.duration - a.duration)
    .slice(0, 5);

  // 타입별 리소스 분류
  const resourcesByType = resourceTiming.reduce((acc, resource) => {
    const type = resource.type || 'other';
    if (!acc[type]) acc[type] = [];
    acc[type].push(resource);
    return acc;
  }, {} as Record<string, any[]>);

  return {
    totalSize,
    averageResponseTime,
    slowestResources,
    resourcesByType
  };
}

// 분석 성능 측정
export async function measureAnalysisPerformance(
  page: Page,
  text: string,
  mode: 'lite' | 'pro' = 'lite'
): Promise<{
  processingTime: number;
  uiResponseTime: number;
  memoryDelta: number;
  networkRequests: any[];
}> {
  // 초기 메모리 상태 기록
  const initialMemory = await measureMemoryUsage(page);

  // 네트워크 요청 모니터링 시작
  const networkRequests: any[] = [];
  const requestHandler = (request: any) => {
    if (request.url().includes('/api/')) {
      networkRequests.push({
        url: request.url(),
        method: request.method(),
        startTime: Date.now()
      });
    }
  };

  const responseHandler = (response: any) => {
    const request = networkRequests.find(req => req.url === response.url());
    if (request) {
      request.endTime = Date.now();
      request.responseTime = request.endTime - request.startTime;
      request.status = response.status();
    }
  };

  page.on('request', requestHandler);
  page.on('response', responseHandler);

  try {
    // UI 응답 시간 측정
    await page.locator('[data-testid="text-input"]').fill(text);
    await page.locator(`[data-testid="mode-${mode}"]`).click();

    const uiStartTime = Date.now();
    await page.locator('[data-testid="analyze-button"]').click();

    // 로딩 상태 확인으로 UI 응답 시간 측정
    await page.locator('[data-testid="loading-spinner"]').waitFor({ state: 'visible' });
    const uiResponseTime = Date.now() - uiStartTime;

    // 전체 처리 시간 측정
    const processingStartTime = Date.now();
    await page.locator('[data-testid="analysis-result"]').waitFor({ state: 'visible', timeout: 15000 });
    const processingTime = Date.now() - processingStartTime;

    // 최종 메모리 상태 확인
    const finalMemory = await measureMemoryUsage(page);
    const memoryDelta = finalMemory && initialMemory ? finalMemory.used - initialMemory.used : 0;

    return {
      processingTime,
      uiResponseTime,
      memoryDelta,
      networkRequests: networkRequests.filter(req => req.endTime) // 완료된 요청만
    };
  } finally {
    page.off('request', requestHandler);
    page.off('response', responseHandler);
  }
}

// 성능 등급 계산
export function calculatePerformanceGrade(value: number, thresholds: {
  excellent: number;
  good: number;
  needsImprovement: number;
}): PerformanceGrade {
  if (value <= thresholds.excellent) return PerformanceGrade.EXCELLENT;
  if (value <= thresholds.good) return PerformanceGrade.GOOD;
  if (value <= thresholds.needsImprovement) return PerformanceGrade.NEEDS_IMPROVEMENT;
  return PerformanceGrade.POOR;
}

// 종합 성능 리포트 생성
export async function generatePerformanceReport(page: Page): Promise<PerformanceReport> {
  console.log('📊 성능 리포트 생성 중...');

  // 기본 메트릭 수집
  const webVitals = await measureCoreWebVitals(page);
  const pagePerf = await measurePageLoadPerformance(page);
  const memoryUsage = await measureMemoryUsage(page);
  const longTasks = await measureLongTasks(page);

  // 메트릭 구성
  const metrics: PerformanceMetrics = {
    ...webVitals,
    fcp: pagePerf.paintTiming.find(p => p.name === 'first-contentful-paint')?.startTime || 0,
    tti: calculateTTI(pagePerf.navigationTiming),
    tbt: calculateTBT(longTasks),
    pageLoadTime: pagePerf.navigationTiming.loadComplete,
    resourceCount: pagePerf.resourceTiming.length,
    totalResourceSize: pagePerf.resourceTiming.reduce((sum, r) => sum + r.size, 0),
    ...(memoryUsage && { memoryUsage }),
    timestamp: new Date().toISOString(),
    userAgent: await page.evaluate(() => navigator.userAgent)
  };

  // 성능 등급 계산
  const grades = {
    lcp: calculatePerformanceGrade(metrics.lcp || 0, { excellent: 1200, good: 2500, needsImprovement: 4000 }),
    fid: calculatePerformanceGrade(metrics.fid || 0, { excellent: 50, good: 100, needsImprovement: 300 }),
    cls: calculatePerformanceGrade(metrics.cls || 0, { excellent: 0.05, good: 0.1, needsImprovement: 0.25 }),
    fcp: calculatePerformanceGrade(metrics.fcp || 0, { excellent: 1000, good: 1800, needsImprovement: 3000 }),
    tti: calculatePerformanceGrade(metrics.tti || 0, { excellent: 2000, good: 3800, needsImprovement: 7300 }),
    pageLoad: calculatePerformanceGrade(metrics.pageLoadTime, { excellent: 1000, good: 2000, needsImprovement: 4000 })
  };

  // 전체 등급 계산 (가중 평균)
  const gradeValues = {
    [PerformanceGrade.EXCELLENT]: 4,
    [PerformanceGrade.GOOD]: 3,
    [PerformanceGrade.NEEDS_IMPROVEMENT]: 2,
    [PerformanceGrade.POOR]: 1
  };

  const weightedScore = (
    gradeValues[grades.lcp] * 0.25 +
    gradeValues[grades.fid] * 0.25 +
    gradeValues[grades.cls] * 0.25 +
    gradeValues[grades.pageLoad] * 0.25
  );

  const overallGrade = weightedScore >= 3.5 ? PerformanceGrade.EXCELLENT :
                     weightedScore >= 2.5 ? PerformanceGrade.GOOD :
                     weightedScore >= 1.5 ? PerformanceGrade.NEEDS_IMPROVEMENT :
                     PerformanceGrade.POOR;

  // 개선 권고사항 생성
  const recommendations = generateRecommendations(metrics, grades);

  const report: PerformanceReport = {
    metrics,
    grades,
    recommendations,
    overallGrade
  };

  console.log('📊 성능 리포트 완료:', {
    overallGrade,
    lcp: `${metrics.lcp?.toFixed(0)}ms (${grades.lcp})`,
    fid: `${metrics.fid?.toFixed(0)}ms (${grades.fid})`,
    cls: `${metrics.cls?.toFixed(3)} (${grades.cls})`,
    pageLoad: `${metrics.pageLoadTime.toFixed(0)}ms (${grades.pageLoad})`
  });

  return report;
}

// TTI 계산 (간단한 근사치)
function calculateTTI(navigationTiming: any): number {
  return navigationTiming.domContentLoaded + 1000; // 간단한 근사치
}

// TBT 계산
function calculateTBT(longTasks: number[]): number {
  return longTasks.reduce((total, taskDuration) => {
    return total + Math.max(0, taskDuration - 50); // 50ms 이상의 작업만 블로킹으로 간주
  }, 0);
}

// 개선 권고사항 생성
function generateRecommendations(metrics: PerformanceMetrics, grades: Record<string, PerformanceGrade>): string[] {
  const recommendations: string[] = [];

  if (grades.lcp === PerformanceGrade.POOR || grades.lcp === PerformanceGrade.NEEDS_IMPROVEMENT) {
    recommendations.push('LCP 개선: 이미지 최적화, 폰트 로딩 최적화, 서버 응답 시간 단축 필요');
  }

  if (grades.fid === PerformanceGrade.POOR || grades.fid === PerformanceGrade.NEEDS_IMPROVEMENT) {
    recommendations.push('FID 개선: JavaScript 번들 크기 축소, 메인 스레드 작업 최적화 필요');
  }

  if (grades.cls === PerformanceGrade.POOR || grades.cls === PerformanceGrade.NEEDS_IMPROVEMENT) {
    recommendations.push('CLS 개선: 이미지 및 광고 영역 크기 예약, 동적 콘텐츠 삽입 최적화 필요');
  }

  if (metrics.memoryUsage && metrics.memoryUsage.used > PERFORMANCE_THRESHOLDS.memoryLimit) {
    recommendations.push('메모리 사용량 개선: 메모리 누수 점검, 큰 객체 정리 필요');
  }

  if (metrics.totalResourceSize && metrics.totalResourceSize > 2 * 1024 * 1024) { // 2MB
    recommendations.push('리소스 크기 개선: 이미지 압축, CSS/JS 번들 최적화 필요');
  }

  if (recommendations.length === 0) {
    recommendations.push('전반적으로 우수한 성능을 보이고 있습니다.');
  }

  return recommendations;
}

// 성능 모니터링 세션 시작
export async function startPerformanceMonitoring(page: Page): Promise<() => Promise<PerformanceReport>> {
  // 초기 상태 기록
  const sessionStart = Date.now();

  // 성능 관련 이벤트 리스너 설정
  await page.addInitScript(() => {
    // 콘솔 에러 수집
    const originalError = console.error;
    (window as any).__consoleErrors = [];
    console.error = (...args) => {
      (window as any).__consoleErrors.push(args.join(' '));
      originalError.apply(console, args);
    };

    // 네트워크 에러 수집
    (window as any).__networkErrors = [];
    const originalFetch = window.fetch;
    window.fetch = async (...args) => {
      try {
        const response = await originalFetch(...args);
        if (!response.ok) {
          (window as any).__networkErrors.push({
            url: args[0],
            status: response.status,
            statusText: response.statusText
          });
        }
        return response;
      } catch (error) {
        (window as any).__networkErrors.push({
          url: args[0],
          error: error instanceof Error ? error.message : String(error)
        });
        throw error;
      }
    };
  });

  // 세션 종료 시 리포트 생성 함수 반환
  return async () => {
    const report = await generatePerformanceReport(page);

    // 세션 시간 추가
    const sessionDuration = Date.now() - sessionStart;
    (report.metrics as any).sessionDuration = sessionDuration;

    return report;
  };
}

// 성능 비교 유틸리티
export function comparePerformanceReports(
  baseline: PerformanceReport,
  current: PerformanceReport
): {
  improvements: string[];
  regressions: string[];
  summary: string;
} {
  const improvements: string[] = [];
  const regressions: string[] = [];

  // 주요 메트릭 비교
  const metrics = ['lcp', 'fid', 'cls', 'pageLoadTime'] as const;

  metrics.forEach(metric => {
    const baseValue = baseline.metrics[metric] || 0;
    const currentValue = current.metrics[metric] || 0;
    const change = currentValue - baseValue;
    const percentChange = baseValue > 0 ? (change / baseValue) * 100 : 0;

    if (Math.abs(percentChange) > 5) { // 5% 이상 변화만 기록
      const changeText = `${metric.toUpperCase()}: ${baseValue.toFixed(1)} → ${currentValue.toFixed(1)} (${percentChange > 0 ? '+' : ''}${percentChange.toFixed(1)}%)`;

      if (change < 0) { // 값이 작아지면 개선 (시간 메트릭의 경우)
        improvements.push(changeText);
      } else {
        regressions.push(changeText);
      }
    }
  });

  const summary = `개선: ${improvements.length}개, 저하: ${regressions.length}개`;

  return {
    improvements,
    regressions,
    summary
  };
}