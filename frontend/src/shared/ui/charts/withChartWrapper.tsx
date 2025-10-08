/**
 * Chart.js 래퍼 HOC (Higher-Order Component)
 *
 * 의도: 차트 컴포넌트의 공통 로직을 추상화하고 재사용성 극대화
 * 전제: Chart.js v4, React 18+, TypeScript 지원
 * 기능: 자동 생명주기 관리, 에러 처리, 로딩 상태, 테마 연동
 */

import React, { forwardRef, ComponentType } from 'react';
import { ChartConfiguration } from 'chart.js';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, Loader2 } from 'lucide-react';
import { cn } from '@/shared/utils';
import { useChart, UseChartOptions } from './useChart';
import { ChartContainer } from './ChartContainer';
import type { ChartTheme } from './types';
import type {
  ChartWrapperProps,
  ChartConfigFunction,
  WrappedChartProps,
  ChartWrapperRef
} from './chart-wrapper-types';

// Re-export types for external usage
export type { ChartConfigFunction, WrappedChartProps, ChartWrapperRef } from './chart-wrapper-types';

/**
 * 차트 래퍼 HOC
 */
export const withChartWrapper = <TProps extends object = {}>(
  chartConfigFunction: ChartConfigFunction<TProps>,
  defaultOptions: Partial<UseChartOptions> = {}
) => {
  return forwardRef<ChartWrapperRef, WrappedChartProps<TProps>>((props, ref) => {
    const {
      title,
      description,
      className,
      showLoading = true,
      showError = true,
      useContainer = false,
      animation = { enabled: true, duration: 0.3, delay: 0 },
      actions,
      dimensions = {},
      ...chartProps
    } = props;

    // HOC props와 chart props 분리
    const { theme, width, height, onError, ...restProps } = chartProps;

    // useChart 옵션 구성
    const chartOptions: UseChartOptions = {
      theme,
      width: width || dimensions.width,
      height: height || dimensions.height,
      onError,
      ...defaultOptions,
    };

    // 차트 설정 생성
    const configResult = chartConfigFunction(restProps as TProps, {} as ChartTheme);

    // useChart 훅 사용
    const {
      canvasRef,
      containerRef,
      isLoading,
      error,
      theme: chartTheme,
    } = useChart(
      {
        type: configResult.type,
        dataFactory: configResult.dataFactory,
        optionsFactory: configResult.optionsFactory,
      },
      configResult.dependencies,
      chartOptions
    );

    // 로딩 컴포넌트
    const LoadingComponent = () => (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="flex items-center justify-center p-8"
      >
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        <span className="ml-2 text-muted-foreground">차트 로딩 중...</span>
      </motion.div>
    );

    // 에러 컴포넌트
    const ErrorComponent = () => (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="flex items-center justify-center p-8 text-destructive"
      >
        <AlertCircle className="w-6 h-6 mr-2" />
        <div>
          <p className="font-medium">차트 로딩 실패</p>
          <p className="text-sm text-muted-foreground">
            {error?.message || '알 수 없는 오류가 발생했습니다.'}
          </p>
        </div>
      </motion.div>
    );

    // 차트 캔버스 컴포넌트
    const ChartCanvas = () => (
      <motion.div
        initial={animation.enabled ? { opacity: 0, scale: 0.95 } : false}
        animate={animation.enabled ? { opacity: 1, scale: 1 } : false}
        transition={animation.enabled ? {
          duration: animation.duration,
          delay: animation.delay,
          ease: 'easeOut'
        } : undefined}
        className="w-full h-full"
        style={{
          minHeight: dimensions.height || 300,
        }}
      >
        <canvas ref={canvasRef} />
      </motion.div>
    );

    // 차트 컨텐츠 렌더링
    const ChartContent = () => (
      <AnimatePresence mode="wait">
        {error && showError ? (
          <ErrorComponent key="error" />
        ) : isLoading && showLoading ? (
          <LoadingComponent key="loading" />
        ) : (
          <ChartCanvas key="chart" />
        )}
      </AnimatePresence>
    );

    // 컨테이너 사용 여부에 따른 렌더링
    if (useContainer) {
      return (
        <div ref={ref} className={cn('w-full', className)}>
          <div ref={containerRef} className="w-full">
            <ChartContainer
              title={title || '차트'}
              description={description}
              actions={actions}
              loading={isLoading && showLoading}
              error={error && showError ? error.message : undefined}
            >
              <ChartContent />
            </ChartContainer>
          </div>
        </div>
      );
    }

    // 컨테이너 없이 직접 렌더링
    return (
      <div
        ref={ref}
        className={cn('w-full', className)}
      >
        <div ref={containerRef} className="w-full">
          <ChartContent />
        </div>
      </div>
    );
  });
};

// Note: 타입과 유틸리티 함수들은 별도 파일로 분리되었습니다:
// - 타입: './chart-wrapper-types'
// - Simple charts: './simple-charts'
// Fast Refresh 호환성을 위해 컴포넌트와 분리했습니다