/**
 * Pre-defined chart components
 * Separated from withChartWrapper for React Fast Refresh compatibility
 */

import { createSimpleChart } from './chart-helpers';

/**
 * 사전 정의된 차트 타입들
 */
export const SimpleBarChart = createSimpleChart('bar');
export const SimpleLineChart = createSimpleChart('line');
export const SimplePieChart = createSimpleChart('pie');
export const SimpleDoughnutChart = createSimpleChart('doughnut');
export const SimpleRadarChart = createSimpleChart('radar');
export const SimpleScatterChart = createSimpleChart('scatter');
export const SimpleBubbleChart = createSimpleChart('bubble');
export const SimplePolarAreaChart = createSimpleChart('polarArea');