/**
 * 지연 로딩 컴포넌트들
 *
 * 의도: 코드 스플리팅과 성능 최적화를 위한 지연 로딩 래퍼
 * 전제: React.lazy()와 Suspense를 활용한 동적 임포트
 * 한계: 서버 사이드 렌더링에서는 동작하지 않음
 */

import React, { Suspense } from 'react';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';

// 로딩 상태 컴포넌트
interface LoadingSpinnerProps {
  message?: string;
  size?: 'sm' | 'md' | 'lg';
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  message = '로딩 중...',
  size = 'md'
}) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8'
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col items-center justify-center p-8 space-y-3"
    >
      <Loader2 className={`${sizeClasses[size]} animate-spin text-blue-500`} />
      <p className="text-sm text-gray-600">{message}</p>
    </motion.div>
  );
};

// 에러 폴백 컴포넌트
interface ErrorFallbackProps {
  componentName: string;
  error?: Error;
  retry?: () => void;
}

const ErrorFallback: React.FC<ErrorFallbackProps> = ({
  componentName,
  error,
  retry
}) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.95 }}
    animate={{ opacity: 1, scale: 1 }}
    className="flex flex-col items-center justify-center p-8 space-y-4 bg-red-50 border border-red-200 rounded-lg"
  >
    <div className="text-red-600 text-center">
      <h3 className="font-medium">{componentName} 로드 실패</h3>
      <p className="text-sm mt-1">
        {error?.message || '컴포넌트를 불러올 수 없습니다.'}
      </p>
    </div>
    {retry && (
      <button
        onClick={retry}
        className="px-4 py-2 text-sm bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors"
      >
        다시 시도
      </button>
    )}
  </motion.div>
);

// 지연 로딩 HOC
interface LazyWrapperOptions {
  componentName: string;
  loadingMessage?: string;
}

function withLazyLoading<P extends Record<string, any>>(
  LazyComponent: React.LazyExoticComponent<React.ComponentType<P>>,
  options: LazyWrapperOptions
) {
  const WrappedComponent = React.forwardRef<any, P>((props, ref) => {
    return (
      <Suspense
        fallback={
          <LoadingSpinner
            message={options.loadingMessage || `${options.componentName} 로딩 중...`}
          />
        }
      >
        <LazyComponent {...props} ref={ref} />
      </Suspense>
    );
  });

  WrappedComponent.displayName = `Lazy(${options.componentName})`;
  return WrappedComponent;
}

// 기본 폴백 컴포넌트들 (실제 컴포넌트가 없을 때 사용)
const ChartFallback = () => (
  <div className="p-4 text-center text-gray-500 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
    <p>차트를 불러올 수 없습니다.</p>
    <p className="text-xs mt-1">이 기능은 추후 업데이트에서 제공될 예정입니다.</p>
  </div>
);

const SuggestionsFallback = () => (
  <div className="p-4 text-center text-gray-500 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
    <p>개선 제안을 불러올 수 없습니다.</p>
    <p className="text-xs mt-1">이 기능은 추후 업데이트에서 제공될 예정입니다.</p>
  </div>
);

const ProgressFallback = () => (
  <div className="p-4 text-center text-gray-500 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
    <p>분석 진행 상태를 불러올 수 없습니다.</p>
    <p className="text-xs mt-1">이 기능은 추후 업데이트에서 제공될 예정입니다.</p>
  </div>
);

// 임시 지연 로딩된 컴포넌트들 (폴백 컴포넌트 사용)
export const LazyKoreanMetricsChart = ChartFallback;
export const LazyImprovementSuggestions = SuggestionsFallback;
export const LazyAnalysisProgress = ProgressFallback;

// 타입 내보내기
export type { LoadingSpinnerProps, ErrorFallbackProps, LazyWrapperOptions };