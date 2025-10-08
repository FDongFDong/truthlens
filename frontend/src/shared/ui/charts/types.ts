/**
 * 차트 컴포넌트 타입 정의
 */

import type { ChartOptions as ChartJSOptions } from 'chart.js';

/**
 * 차트 테마 타입
 */
export interface ChartTheme {
  background: string;
  text: {
    primary: string;
    secondary: string;
    muted: string;
  };
  colors: {
    safe: string;
    caution: string;
    high: string;
    critical: string;
    primary: string;
    secondary: string;
    accent: string;
  };
  gradients: {
    safe: string[];
    caution: string[];
    high: string[];
    critical: string[];
  };
  grid: {
    color: string;
    borderColor: string;
  };
  shadow: string;
  plugins?: Record<string, any>;
  scales?: Record<string, any>;
}

/**
 * 차트 설정 타입
 */
export interface ChartConfig {
  responsive: boolean;
  maintainAspectRatio: boolean;
  animation: {
    duration: number;
    easing: 'linear' | 'easeInQuad' | 'easeOutQuad' | 'easeInOutQuad';
  };
  accessibility: {
    enabled: boolean;
    announceNewData: boolean;
  };
  interaction: {
    intersect: boolean;
    mode: 'index' | 'dataset' | 'point' | 'nearest' | 'x' | 'y';
  };
}

/**
 * 게이지 차트 props
 */
export interface GaugeChartProps {
  value: number; // 0-100
  label: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showValue?: boolean;
  animated?: boolean;
  confidence?: 'low' | 'medium' | 'high';
  className?: string;
  onValueChange?: (value: number) => void;
}

/**
 * 세그먼트 차트 props
 */
export interface SegmentChartProps {
  segments: Array<{
    id: string;
    text: string;
    probability: number;
    confidence: 'low' | 'medium' | 'high';
    position: number;
  }>;
  onSegmentClick?: (segmentId: string) => void;
  onSegmentHover?: (segmentId: string | null) => void;
  className?: string;
}

/**
 * 메트릭 차트 props
 */
export interface MetricsChartProps {
  data: Record<string, number>;
  type: 'bar' | 'pie' | 'radar' | 'line';
  title?: string;
  description?: string;
  className?: string;
}

/**
 * 비교 차트 props
 */
export interface ComparisonChartProps {
  current: Record<string, number>;
  previous?: Record<string, number>;
  baseline?: Record<string, number>;
  title?: string;
  className?: string;
}

/**
 * 차트 컨테이너 props
 */
export interface ChartContainerProps {
  title: string;
  description?: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
  loading?: boolean;
  error?: string;
  className?: string;
}

/**
 * 호버 정보 타입
 */
export interface HoverInfo {
  title: string;
  value: number | string;
  description?: string;
  position: { x: number; y: number };
}

/**
 * 내보내기 옵션
 */
export interface ExportOptions {
  format: 'png' | 'pdf' | 'svg' | 'csv';
  filename?: string;
  quality?: number;
  width?: number;
  height?: number;
}