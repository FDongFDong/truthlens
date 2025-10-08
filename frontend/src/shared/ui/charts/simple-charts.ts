/**
 * Simple chart 생성 유틸리티
 * Fast Refresh 호환성을 위해 컴포넌트와 분리
 */

import { ChartData, ChartOptions } from 'chart.js';
import { withChartWrapper } from './withChartWrapper';
import type { ChartTheme } from './types';

/**
 * Simple chart creation function
 */
export function createSimpleChart(
  type: 'bar' | 'line' | 'pie' | 'doughnut' | 'radar' | 'scatter' | 'bubble' | 'polarArea',
  data: ChartData<any>,
  options: ChartOptions<any> = {}
) {
  return withChartWrapper((props: object, theme: ChartTheme) => ({
    type: type as any,
    dataFactory: (theme: ChartTheme) => data,
    optionsFactory: (theme: ChartTheme) => ({
      responsive: true,
      maintainAspectRatio: false,
      ...options,
    }),
    dependencies: [data],
  }));
}

/**
 * Pre-built simple chart components
 */
export const SimpleBarChart = createSimpleChart('bar', {} as ChartData<'bar'>);
export const SimpleLineChart = createSimpleChart('line', {} as ChartData<'line'>);
export const SimplePieChart = createSimpleChart('pie', {} as ChartData<'pie'>);
export const SimpleDoughnutChart = createSimpleChart('doughnut', {} as ChartData<'doughnut'>);
export const SimpleRadarChart = createSimpleChart('radar', {} as ChartData<'radar'>);
export const SimpleScatterChart = createSimpleChart('scatter', {} as ChartData<'scatter'>);
export const SimpleBubbleChart = createSimpleChart('bubble', {} as ChartData<'bubble'>);
export const SimplePolarAreaChart = createSimpleChart('polarArea', {} as ChartData<'polarArea'>);