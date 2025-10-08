/**
 * Chart wrapper 관련 타입 정의
 * Fast Refresh 호환성을 위해 컴포넌트와 분리
 */

import { ComponentType } from 'react';
import { ChartConfiguration, ChartData, ChartOptions } from 'chart.js';
import { UseChartOptions } from './useChart';
import type { ChartTheme } from './types';

/**
 * 차트 래퍼 props
 */
export interface ChartWrapperProps {
  /** 차트 컨테이너 제목 */
  title?: string;
  /** 차트 설명 */
  description?: string;
  /** 추가 CSS 클래스 */
  className?: string;
  /** 로딩 상태 표시 여부 */
  showLoading?: boolean;
  /** 에러 상태 표시 여부 */
  showError?: boolean;
  /** 컨테이너 사용 여부 */
  useContainer?: boolean;
  /** 애니메이션 설정 */
  animation?: {
    enabled?: boolean;
    duration?: number;
    delay?: number;
  };
  /** 추가 액션 버튼들 */
  actions?: React.ReactNode;
  /** 크기 설정 */
  dimensions?: {
    width?: number;
    height?: number;
  };
}

/**
 * 차트 설정 함수 타입 - 올바른 반환 타입 정의
 */
export type ChartConfigFunction<TProps = object> = (
  props: TProps,
  theme: ChartTheme
) => {
  type: ChartConfiguration['type'];
  dataFactory: (theme: ChartTheme) => ChartData;
  optionsFactory: (theme: ChartTheme) => ChartOptions;
  dependencies: React.DependencyList;
};

/**
 * 래핑된 차트 props
 */
export type WrappedChartProps<TProps = object> = ChartWrapperProps & UseChartOptions & TProps;

/**
 * HOC 사용을 위한 타입 헬퍼
 */
export type ChartWrapperHOC<TProps = object> = ComponentType<WrappedChartProps<TProps>>;

/**
 * 차트 래퍼 ref 포워딩을 위한 타입
 */
export type ChartWrapperRef = HTMLDivElement;