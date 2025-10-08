/**
 * TruthLens 차트 성능 통합 테스트
 *
 * 의도: 차트 컴포넌트의 실제 렌더링 성능 및 사용자 상호작용 테스트
 * 범위: Chart.js, 애니메이션, 반응형, 메모리 사용량, 대용량 데이터 처리
 * 환경: 실제 DOM 렌더링, 실제 데이터 기반 테스트
 */

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

// Chart 컴포넌트들
import { AIProbabilityGauge } from '@/shared/ui/charts/AIProbabilityGauge';
import { TextSegmentChart } from '@/shared/ui/charts/TextSegmentChart';
import { ChartContainer } from '@/shared/ui/charts/ChartContainer';

// 테스트 데이터 및 타입
import { TextSegmentAnalysis, ChartDataPoint } from '@/shared/types/analysis';

// 성능 측정 유틸리티
interface PerformanceMetric {
  renderTime: number;
  animationTime: number;
  memoryUsage: number;
  interactionTime: number;
}

class ChartPerformanceMeasurer {
  private startTime = 0;
  private endTime = 0;
  private initialMemory = 0;
  private finalMemory = 0;

  startMeasurement(): void {
    this.startTime = performance.now();
    this.initialMemory = performance.memory?.usedJSHeapSize || 0;
  }

  endMeasurement(): PerformanceMetric {
    this.endTime = performance.now();
    this.finalMemory = performance.memory?.usedJSHeapSize || 0;

    return {
      renderTime: this.endTime - this.startTime,
      animationTime: 0, // 별도 측정 필요
      memoryUsage: this.finalMemory - this.initialMemory,
      interactionTime: 0 // 별도 측정 필요
    };
  }

  async measureAnimation(element: HTMLElement, expectedDuration: number): Promise<number> {
    return new Promise((resolve) => {
      const startTime = performance.now();

      const observer = new MutationObserver(() => {
        const animationDuration = performance.now() - startTime;
        if (animationDuration >= expectedDuration * 0.8) { // 80% 완료로 간주
          observer.disconnect();
          resolve(animationDuration);
        }
      });

      observer.observe(element, {
        attributes: true,
        childList: true,
        subtree: true
      });

      // 안전장치: 최대 대기 시간
      setTimeout(() => {
        observer.disconnect();
        resolve(performance.now() - startTime);
      }, expectedDuration * 2);
    });
  }

  async measureInteraction(interaction: () => Promise<void>): Promise<number> {
    const startTime = performance.now();
    await interaction();
    return performance.now() - startTime;
  }
}

// 테스트 데이터 생성기
const generateTestData = {
  smallSegments: (count: number = 5): TextSegmentAnalysis[] =>
    Array.from({ length: count }, (_, i) => ({
      id: `segment-${i}`,
      text: `테스트 세그먼트 ${i + 1}`,
      startIndex: i * 10,
      endIndex: (i + 1) * 10,
      aiProbability: Math.random() * 100,
      confidence: ['low', 'medium', 'high'][Math.floor(Math.random() * 3)] as any,
      riskLevel: ['safe', 'caution', 'high'][Math.floor(Math.random() * 3)] as any,
      features: {
        syntaxScore: Math.random() * 100,
        semanticScore: Math.random() * 100,
        styleScore: Math.random() * 100,
        contextScore: Math.random() * 100,
      },
      suggestions: [`제안 ${i + 1}`]
    })),

  largeSegments: (count: number = 1000): TextSegmentAnalysis[] =>
    Array.from({ length: count }, (_, i) => ({
      id: `large-segment-${i}`,
      text: `대용량 테스트 세그먼트 ${i + 1} - 이것은 긴 텍스트 내용입니다.`.repeat(3),
      startIndex: i * 50,
      endIndex: (i + 1) * 50,
      aiProbability: Math.random() * 100,
      confidence: ['low', 'medium', 'high'][Math.floor(Math.random() * 3)] as any,
      riskLevel: ['safe', 'caution', 'high', 'critical'][Math.floor(Math.random() * 4)] as any,
      features: {
        syntaxScore: Math.random() * 100,
        semanticScore: Math.random() * 100,
        styleScore: Math.random() * 100,
        contextScore: Math.random() * 100,
      },
      suggestions: [`제안 ${i + 1}`, `추가 제안 ${i + 1}`]
    })),

  chartDataPoints: (count: number = 100): ChartDataPoint[] =>
    Array.from({ length: count }, (_, i) => ({
      label: `데이터 ${i + 1}`,
      value: Math.random() * 100,
      color: `hsl(${Math.random() * 360}, 70%, 50%)`,
      metadata: { index: i, category: `cat-${i % 5}` }
    }))
};

// 성능 임계값
const PERFORMANCE_THRESHOLDS = {
  SMALL_CHART_RENDER: 100, // 100ms
  LARGE_CHART_RENDER: 1000, // 1초
  ANIMATION_COMPLETION: 2000, // 2초
  INTERACTION_RESPONSE: 50, // 50ms
  MEMORY_INCREASE: 10 * 1024 * 1024, // 10MB
  RESIZE_RESPONSE: 100, // 100ms
} as const;

describe('차트 성능 통합 테스트', () => {
  let performanceMeasurer: ChartPerformanceMeasurer;

  beforeEach(() => {
    performanceMeasurer = new ChartPerformanceMeasurer();

    // 강제 가비지 컬렉션 (가능한 경우)
    if (global.gc) {
      global.gc();
    }
  });

  afterEach(() => {
    // 테스트 후 정리
    vi.clearAllMocks();
  });

  describe('AIProbabilityGauge 성능 테스트', () => {
    it('기본 렌더링 성능이 임계값 이하여야 함', async () => {
      performanceMeasurer.startMeasurement();

      const { container } = render(
        <AIProbabilityGauge
          probability={75}
          confidence="high"
          animated={false}
        />
      );

      await waitFor(() => {
        expect(screen.getByTestId('ai-probability-gauge')).toBeInTheDocument();
      });

      const metrics = performanceMeasurer.endMeasurement();

      expect(metrics.renderTime).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.SMALL_CHART_RENDER);
      expect(metrics.memoryUsage).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.MEMORY_INCREASE);

      console.log(`📊 AIProbabilityGauge 렌더링: ${metrics.renderTime.toFixed(2)}ms`);
      console.log(`📊 메모리 사용량: ${(metrics.memoryUsage / 1024 / 1024).toFixed(2)}MB`);
    });

    it('애니메이션 성능이 적절해야 함', async () => {
      const { container } = render(
        <AIProbabilityGauge
          probability={85}
          confidence="high"
          animated={true}
        />
      );

      const chartElement = await waitFor(() => {
        return screen.getByTestId('ai-probability-gauge');
      });

      const animationTime = await performanceMeasurer.measureAnimation(
        chartElement,
        1500 // 예상 애니메이션 시간
      );

      expect(animationTime).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.ANIMATION_COMPLETION);

      console.log(`📊 애니메이션 완료 시간: ${animationTime.toFixed(2)}ms`);
    });

    it('확률 값 변경 시 업데이트 성능이 적절해야 함', async () => {
      const { rerender } = render(
        <AIProbabilityGauge
          probability={50}
          confidence="medium"
          animated={true}
        />
      );

      await waitFor(() => {
        expect(screen.getByTestId('ai-probability-gauge')).toBeInTheDocument();
      });

      const interactionTime = await performanceMeasurer.measureInteraction(async () => {
        rerender(
          <AIProbabilityGauge
            probability={90}
            confidence="high"
            animated={true}
          />
        );

        await waitFor(() => {
          expect(screen.getByText('90%')).toBeInTheDocument();
        });
      });

      expect(interactionTime).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.INTERACTION_RESPONSE);

      console.log(`📊 확률 값 업데이트: ${interactionTime.toFixed(2)}ms`);
    });

    it('반응형 리사이즈 성능이 적절해야 함', async () => {
      const { container } = render(
        <div style={{ width: 300, height: 300 }}>
          <AIProbabilityGauge
            probability={75}
            confidence="high"
            responsive={true}
          />
        </div>
      );

      await waitFor(() => {
        expect(screen.getByTestId('ai-probability-gauge')).toBeInTheDocument();
      });

      const resizeTime = await performanceMeasurer.measureInteraction(async () => {
        // 컨테이너 크기 변경 시뮬레이션
        const containerElement = container.firstChild as HTMLElement;
        Object.assign(containerElement.style, {
          width: '600px',
          height: '400px'
        });

        // 리사이즈 이벤트 발생
        fireEvent(window, new Event('resize'));

        // 차트 업데이트 대기
        await new Promise(resolve => setTimeout(resolve, 100));
      });

      expect(resizeTime).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.RESIZE_RESPONSE);

      console.log(`📊 리사이즈 응답 시간: ${resizeTime.toFixed(2)}ms`);
    });
  });

  describe('TextSegmentChart 성능 테스트', () => {
    it('소량 데이터 렌더링 성능이 적절해야 함', async () => {
      const smallData = generateTestData.smallSegments(10);

      performanceMeasurer.startMeasurement();

      render(
        <TextSegmentChart
          segments={smallData}
          interactive={true}
        />
      );

      await waitFor(() => {
        expect(screen.getByTestId('text-segment-chart')).toBeInTheDocument();
      });

      const metrics = performanceMeasurer.endMeasurement();

      expect(metrics.renderTime).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.SMALL_CHART_RENDER);

      console.log(`📊 TextSegmentChart 소량 데이터: ${metrics.renderTime.toFixed(2)}ms`);
    });

    it('대용량 데이터 렌더링 성능이 적절해야 함', async () => {
      const largeData = generateTestData.largeSegments(500);

      performanceMeasurer.startMeasurement();

      render(
        <TextSegmentChart
          segments={largeData}
          interactive={false} // 대용량 데이터는 상호작용 비활성화
          virtualizing={true}
        />
      );

      await waitFor(() => {
        expect(screen.getByTestId('text-segment-chart')).toBeInTheDocument();
      }, { timeout: 5000 });

      const metrics = performanceMeasurer.endMeasurement();

      expect(metrics.renderTime).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.LARGE_CHART_RENDER);

      console.log(`📊 TextSegmentChart 대용량 데이터: ${metrics.renderTime.toFixed(2)}ms`);
      console.log(`📊 메모리 사용량: ${(metrics.memoryUsage / 1024 / 1024).toFixed(2)}MB`);
    }, 10000);

    it('세그먼트 클릭 상호작용 성능이 적절해야 함', async () => {
      const testData = generateTestData.smallSegments(20);
      const onSegmentClick = vi.fn();

      render(
        <TextSegmentChart
          segments={testData}
          interactive={true}
          onSegmentClick={onSegmentClick}
        />
      );

      await waitFor(() => {
        expect(screen.getByTestId('text-segment-chart')).toBeInTheDocument();
      });

      const segmentElements = screen.getAllByTestId(/segment-\d+/);
      const firstSegment = segmentElements[0];

      const interactionTime = await performanceMeasurer.measureInteraction(async () => {
        await userEvent.click(firstSegment);
      });

      expect(interactionTime).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.INTERACTION_RESPONSE);
      expect(onSegmentClick).toHaveBeenCalledTimes(1);

      console.log(`📊 세그먼트 클릭 응답: ${interactionTime.toFixed(2)}ms`);
    });

    it('세그먼트 호버 성능이 적절해야 함', async () => {
      const testData = generateTestData.smallSegments(15);
      const onSegmentHover = vi.fn();

      render(
        <TextSegmentChart
          segments={testData}
          interactive={true}
          onSegmentHover={onSegmentHover}
        />
      );

      await waitFor(() => {
        expect(screen.getByTestId('text-segment-chart')).toBeInTheDocument();
      });

      const segmentElements = screen.getAllByTestId(/segment-\d+/);
      const firstSegment = segmentElements[0];

      const hoverTime = await performanceMeasurer.measureInteraction(async () => {
        fireEvent.mouseEnter(firstSegment);
        await new Promise(resolve => setTimeout(resolve, 10)); // 호버 이벤트 처리 대기
        fireEvent.mouseLeave(firstSegment);
      });

      expect(hoverTime).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.INTERACTION_RESPONSE);

      console.log(`📊 세그먼트 호버 응답: ${hoverTime.toFixed(2)}ms`);
    });
  });

  describe('ChartContainer 성능 테스트', () => {
    it('컨테이너 초기화 성능이 적절해야 함', async () => {
      performanceMeasurer.startMeasurement();

      render(
        <ChartContainer
          title="성능 테스트 차트"
          responsive={true}
          loading={false}
        >
          <div data-testid="chart-content">차트 내용</div>
        </ChartContainer>
      );

      await waitFor(() => {
        expect(screen.getByTestId('chart-container')).toBeInTheDocument();
      });

      const metrics = performanceMeasurer.endMeasurement();

      expect(metrics.renderTime).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.SMALL_CHART_RENDER);

      console.log(`📊 ChartContainer 초기화: ${metrics.renderTime.toFixed(2)}ms`);
    });

    it('로딩 상태 전환 성능이 적절해야 함', async () => {
      const { rerender } = render(
        <ChartContainer
          title="성능 테스트 차트"
          loading={true}
        >
          <div data-testid="chart-content">차트 내용</div>
        </ChartContainer>
      );

      await waitFor(() => {
        expect(screen.getByTestId('loading-spinner')).toBeInTheDocument();
      });

      const transitionTime = await performanceMeasurer.measureInteraction(async () => {
        rerender(
          <ChartContainer
            title="성능 테스트 차트"
            loading={false}
          >
            <div data-testid="chart-content">차트 내용</div>
          </ChartContainer>
        );

        await waitFor(() => {
          expect(screen.getByTestId('chart-content')).toBeInTheDocument();
        });
      });

      expect(transitionTime).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.INTERACTION_RESPONSE);

      console.log(`📊 로딩 상태 전환: ${transitionTime.toFixed(2)}ms`);
    });
  });

  describe('메모리 누수 및 정리 테스트', () => {
    it('차트 언마운트 시 메모리가 적절히 정리되어야 함', async () => {
      const initialMemory = performance.memory?.usedJSHeapSize || 0;

      // 여러 차트 컴포넌트 마운트
      const charts = Array.from({ length: 10 }, (_, i) => (
        <div key={i}>
          <AIProbabilityGauge
            probability={Math.random() * 100}
            confidence="high"
            animated={true}
          />
          <TextSegmentChart
            segments={generateTestData.smallSegments(20)}
            interactive={true}
          />
        </div>
      ));

      const { unmount } = render(<div>{charts}</div>);

      await waitFor(() => {
        expect(screen.getAllByTestId('ai-probability-gauge')).toHaveLength(10);
      });

      const afterMountMemory = performance.memory?.usedJSHeapSize || 0;

      // 모든 차트 언마운트
      unmount();

      // 가비지 컬렉션 대기
      await new Promise(resolve => setTimeout(resolve, 100));

      if (global.gc) {
        global.gc();
      }

      await new Promise(resolve => setTimeout(resolve, 100));

      const afterUnmountMemory = performance.memory?.usedJSHeapSize || 0;

      const memoryIncrease = afterMountMemory - initialMemory;
      const memoryRecovered = afterMountMemory - afterUnmountMemory;
      const recoveryRate = memoryRecovered / memoryIncrease;

      // 메모리 회수율이 50% 이상이어야 함
      expect(recoveryRate).toBeGreaterThan(0.5);

      console.log(`📊 메모리 증가: ${(memoryIncrease / 1024 / 1024).toFixed(2)}MB`);
      console.log(`📊 메모리 회수: ${(memoryRecovered / 1024 / 1024).toFixed(2)}MB`);
      console.log(`📊 회수율: ${(recoveryRate * 100).toFixed(1)}%`);
    });

    it('이벤트 리스너가 적절히 정리되어야 함', async () => {
      const eventListenerSpy = vi.spyOn(window, 'addEventListener');
      const removeEventListenerSpy = vi.spyOn(window, 'removeEventListener');

      const { unmount } = render(
        <AIProbabilityGauge
          probability={75}
          confidence="high"
          responsive={true}
        />
      );

      await waitFor(() => {
        expect(screen.getByTestId('ai-probability-gauge')).toBeInTheDocument();
      });

      const addedListenersCount = eventListenerSpy.mock.calls.length;

      unmount();

      const removedListenersCount = removeEventListenerSpy.mock.calls.length;

      // 추가된 이벤트 리스너의 수와 제거된 수가 같아야 함
      expect(removedListenersCount).toBeGreaterThanOrEqual(addedListenersCount);

      console.log(`📊 추가된 이벤트 리스너: ${addedListenersCount}`);
      console.log(`📊 제거된 이벤트 리스너: ${removedListenersCount}`);

      eventListenerSpy.mockRestore();
      removeEventListenerSpy.mockRestore();
    });
  });

  describe('반응형 성능 테스트', () => {
    it('다양한 화면 크기에서 성능이 일관되어야 함', async () => {
      const screenSizes = [
        { width: 320, height: 568, name: 'Mobile' },
        { width: 768, height: 1024, name: 'Tablet' },
        { width: 1920, height: 1080, name: 'Desktop' }
      ];

      const performanceResults: Array<{ size: string; renderTime: number }> = [];

      for (const size of screenSizes) {
        // 화면 크기 설정
        Object.assign(window, {
          innerWidth: size.width,
          innerHeight: size.height
        });

        performanceMeasurer.startMeasurement();

        const { unmount } = render(
          <div style={{ width: size.width * 0.8, height: size.height * 0.6 }}>
            <AIProbabilityGauge
              probability={75}
              confidence="high"
              responsive={true}
            />
            <TextSegmentChart
              segments={generateTestData.smallSegments(50)}
              interactive={true}
            />
          </div>
        );

        await waitFor(() => {
          expect(screen.getByTestId('ai-probability-gauge')).toBeInTheDocument();
          expect(screen.getByTestId('text-segment-chart')).toBeInTheDocument();
        });

        const metrics = performanceMeasurer.endMeasurement();
        performanceResults.push({
          size: size.name,
          renderTime: metrics.renderTime
        });

        console.log(`📊 ${size.name} (${size.width}x${size.height}): ${metrics.renderTime.toFixed(2)}ms`);

        unmount();

        // 모든 화면 크기에서 렌더링 시간이 임계값 이하여야 함
        expect(metrics.renderTime).toBeLessThanOrEqual(PERFORMANCE_THRESHOLDS.SMALL_CHART_RENDER * 2);
      }

      // 성능 편차가 크지 않아야 함 (최대 렌더링 시간이 최소의 3배를 넘지 않아야 함)
      const renderTimes = performanceResults.map(r => r.renderTime);
      const maxTime = Math.max(...renderTimes);
      const minTime = Math.min(...renderTimes);
      const variance = maxTime / minTime;

      expect(variance).toBeLessThanOrEqual(3);

      console.log(`📊 성능 편차: ${variance.toFixed(2)}x`);
    });
  });

  describe('접근성 성능 테스트', () => {
    it('스크린 리더 지원이 성능에 미치는 영향이 적어야 함', async () => {
      // 접근성 기능 없이 렌더링
      performanceMeasurer.startMeasurement();

      const { unmount: unmount1 } = render(
        <AIProbabilityGauge
          probability={75}
          confidence="high"
          accessibility={{ enabled: false, description: '' }}
        />
      );

      await waitFor(() => {
        expect(screen.getByTestId('ai-probability-gauge')).toBeInTheDocument();
      });

      const metricsWithoutA11y = performanceMeasurer.endMeasurement();
      unmount1();

      // 접근성 기능과 함께 렌더링
      performanceMeasurer.startMeasurement();

      const { unmount: unmount2 } = render(
        <AIProbabilityGauge
          probability={75}
          confidence="high"
          accessibility={{
            enabled: true,
            description: 'AI 확률 게이지 차트입니다. 현재 75%의 AI 확률을 보여줍니다.'
          }}
        />
      );

      await waitFor(() => {
        expect(screen.getByTestId('ai-probability-gauge')).toBeInTheDocument();
      });

      const metricsWithA11y = performanceMeasurer.endMeasurement();
      unmount2();

      const performanceImpact = metricsWithA11y.renderTime / metricsWithoutA11y.renderTime;

      // 접근성 기능이 성능에 미치는 영향이 20% 이하여야 함
      expect(performanceImpact).toBeLessThanOrEqual(1.2);

      console.log(`📊 접근성 없이: ${metricsWithoutA11y.renderTime.toFixed(2)}ms`);
      console.log(`📊 접근성 포함: ${metricsWithA11y.renderTime.toFixed(2)}ms`);
      console.log(`📊 성능 영향: ${((performanceImpact - 1) * 100).toFixed(1)}%`);
    });
  });
});