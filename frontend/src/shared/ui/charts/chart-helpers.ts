/**
 * Chart helper functions and utilities
 * Separated from component file for React Fast Refresh compatibility
 */

import { ChartType, ChartOptions } from 'chart.js';
import { withChartWrapper, type ChartConfigFunction } from './withChartWrapper';
import type { ChartTheme } from './types';

/**
 * 간단한 차트 생성을 위한 헬퍼 HOC
 */
export const createSimpleChart = (
  type: ChartType,
  defaultOptions?: (theme: ChartTheme) => ChartOptions
) => {
  const configFunction: ChartConfigFunction<{
    data: any;
    options?: any;
    dependencies?: React.DependencyList;
  }> = (props, theme) => ({
    type,
    dataFactory: (theme: ChartTheme) => props.data,
    optionsFactory: (theme: ChartTheme) => {
      const options = defaultOptions?.(theme) || {};
      return {
        ...options,
        ...props.options,
      };
    },
    dependencies: props.dependencies || [props.data],
  });

  return withChartWrapper(configFunction);
};

// Re-export the ChartConfigFunction type for external usage
export type { ChartConfigFunction } from './withChartWrapper';