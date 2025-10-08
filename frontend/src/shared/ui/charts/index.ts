/**
 * TruthLens 차트 컴포넌트 exports
 *
 * 의도: 시각화 컴포넌트들을 중앙에서 관리
 * 전제: Chart.js와 Framer Motion 기반 구현
 */

// Main chart components
export { AIProbabilityGauge } from './AIProbabilityGauge';
export { TextSegmentChart } from './TextSegmentChart';
export { KoreanMetricsChart } from './KoreanMetricsChart';
export { ProModeCharts } from './ProModeCharts';
export { ComparisonChart } from './ComparisonChart';
export { ChartContainer } from './ChartContainer';

// Chart utilities and hooks
export { useChartTheme, useAdaptiveChartTheme } from './hooks/useChartTheme';
export { useChartAnimation, useAnimatedValue, useStaggeredAnimation, useInViewAnimation } from './hooks/useChartAnimation';
export { useChartResize, useContainerSize, useResponsiveChartSize, useBreakpointChartSize } from './hooks/useChartResize';

// Chart management hooks and HOC
export { useChart, useSimpleChart } from './useChart';
export type { UseChartOptions, UseChartResult } from './useChart';

// Chart wrapper HOC (컴포넌트만)
export { withChartWrapper } from './withChartWrapper';

// Chart wrapper types (별도 파일)
export type {
  ChartWrapperProps,
  ChartConfigFunction,
  WrappedChartProps,
  ChartWrapperHOC,
  ChartWrapperRef
} from './chart-wrapper-types';

// Simple chart utilities (별도 파일)
export {
  createSimpleChart,
  SimpleBarChart,
  SimpleLineChart,
  SimplePieChart,
  SimpleDoughnutChart,
  SimpleRadarChart,
  SimpleScatterChart,
  SimpleBubbleChart,
  SimplePolarAreaChart
} from './simple-charts';

// Chart types and configurations
export type {
  ChartTheme,
  ChartConfig,
  GaugeChartProps,
  SegmentChartProps,
  MetricsChartProps,
  ComparisonChartProps,
  ChartContainerProps,
  HoverInfo,
  ExportOptions
} from './types';

export {
  defaultChartConfig,
  darkChartTheme,
  lightChartTheme,
  getRiskColor,
  getRiskGradient,
  getConfidenceOpacity,
  sizeConfig,
  animationPresets,
  fontConfig
} from './config';

// Chart utilities
export {
  normalizeChartData,
  hexToRgba,
  createGradient,
  formatDataPoint,
  easingFunctions,
  calculateStats,
  exportChart,
  calculateResponsiveSize,
  checkColorContrast,
  debounce,
  throttle,
  saveChartSettings,
  loadChartSettings
} from './utils';