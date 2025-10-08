/**
 * 차트 관리를 위한 커스텀 훅들
 *
 * 의도: Chart.js와 React의 통합, 성능 최적화, 테마 지원
 * 전제: Chart.js 4.x 버전 사용, 반응형 디자인 지원
 */

import { useRef, useCallback, useEffect, useState, useMemo } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  RadialLinearScale,
  type ChartConfiguration,
  type ChartData,
  type ChartOptions,
  type Chart
} from 'chart.js';

import { useChartTheme } from './hooks/useChartTheme';
import { useContainerSize } from './hooks/useChartResize';

// Chart.js 컴포넌트 등록
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  RadialLinearScale
);

// 차트 옵션과 결과 타입 정의
export interface UseChartOptions {
  responsive?: boolean;
  maintainAspectRatio?: boolean;
  width?: number;
  height?: number;
  onError?: (error: Error) => void;
  theme?: 'light' | 'dark' | 'auto';
}

export interface UseChartResult {
  canvasRef: React.RefObject<HTMLCanvasElement>;
  containerRef: React.RefObject<HTMLDivElement>;
  chartInstance: Chart | null;
  isLoading: boolean;
  error: Error | null;
  updateChart: () => void;
  resizeChart: () => void;
  theme: any;
  dimensions: { width: number; height: number };
}

/**
 * 메인 차트 훅
 */
export function useChart(
  chartConfig: {
    type: ChartConfiguration['type'];
    dataFactory: (theme: any) => ChartData;
    optionsFactory: (theme: any) => ChartOptions;
  },
  dependencies: React.DependencyList,
  options: UseChartOptions = {}
): UseChartResult {
  const {
    responsive = true,
    maintainAspectRatio = false,
    width,
    height,
    onError,
    theme: themeOption = 'auto'
  } = options;

  // Refs
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartInstanceRef = useRef<Chart | null>(null);

  // State
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // 훅들
  const theme = useChartTheme(themeOption);
  const { ref: containerRef, size } = useContainerSize();

  // Calculate final dimensions using provided width/height or container size
  const dimensions = useMemo(() => ({
    width: width || size.width || 400,
    height: height || size.height || 300,
  }), [width, height, size]);

  // 에러 핸들러
  const handleError = useCallback((err: Error) => {
    setError(err);
    setIsLoading(false);
    onError?.(err);
    console.error('Chart error:', err);
  }, [onError]);

  // 차트 데이터와 옵션 생성
  const chartData = useMemo(() => chartConfig.dataFactory(theme), [chartConfig, theme]);
  const chartOptions = useMemo(() => chartConfig.optionsFactory(theme), [chartConfig, theme]);

  // 차트 옵션 병합
  const mergedOptions = useMemo((): ChartOptions<any> => ({
    responsive,
    maintainAspectRatio,
    ...chartOptions,
    plugins: {
      ...chartOptions.plugins,
      ...theme.plugins,
    },
    scales: {
      ...chartOptions.scales,
      ...theme.scales,
    },
  }), [chartOptions, theme, responsive, maintainAspectRatio]);

  // 차트 생성/업데이트
  const createOrUpdateChart = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      // 기존 차트 제거
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
      }

      // 새 차트 생성
      const config: ChartConfiguration = {
        type: chartConfig.type,
        data: chartData,
        options: mergedOptions,
      };

      chartInstanceRef.current = new ChartJS(canvas, config);
      setIsLoading(false);
      setError(null);
    } catch (err) {
      handleError(err as Error);
    }
  }, [chartConfig.type, chartData, mergedOptions, handleError]);

  // 차트 초기화
  useEffect(() => {
    createOrUpdateChart();
  }, [createOrUpdateChart, dependencies]);

  // 차트 업데이트
  const updateChart = useCallback(() => {
    if (!chartInstanceRef.current) {
      createOrUpdateChart();
      return;
    }

    try {
      chartInstanceRef.current.data = chartData;
      chartInstanceRef.current.options = chartOptions;
      chartInstanceRef.current.update('resize');
    } catch (err) {
      handleError(err as Error);
    }
  }, [chartData, chartOptions, createOrUpdateChart, handleError]);

  // 차트 리사이즈
  const resizeChart = useCallback(() => {
    if (chartInstanceRef.current) {
      try {
        chartInstanceRef.current.resize();
      } catch (err) {
        console.warn('Chart resize error:', err);
      }
    }
  }, []);

  // 리사이즈 이벤트 처리
  useEffect(() => {
    if (responsive) {
      resizeChart();
    }
  }, [dimensions, responsive, resizeChart]);

  // 정리
  useEffect(() => {
    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
    };
  }, []);

  return {
    canvasRef,
    containerRef,
    chartInstance: chartInstanceRef.current,
    isLoading,
    error,
    updateChart,
    resizeChart,
    theme,
    dimensions,
  };
}

/**
 * Simple chart hook for basic chart creation
 */
export function useSimpleChart(
  type: 'bar' | 'line' | 'pie' | 'doughnut' | 'radar',
  data: ChartData<any>,
  options: ChartOptions<any> = {}
) {
  const chartConfig = {
    type: type as any,
    dataFactory: () => data,
    optionsFactory: () => ({
      responsive: true,
      maintainAspectRatio: false,
      ...options,
    }),
  };

  return useChart(chartConfig, [data], {});
}