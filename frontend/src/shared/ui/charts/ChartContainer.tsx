/**
 * 차트 컨테이너 컴포넌트
 *
 * 의도: 모든 차트 컴포넌트에 공통으로 적용되는 레이아웃과 기능 제공
 * 전제: 로딩, 에러, 액션 버튼 등의 공통 UI 요소 포함
 */

import { motion } from 'framer-motion';
import { AlertCircle, Download, Maximize2 } from 'lucide-react';
import { cn } from '@/shared/utils';
import type { ChartContainerProps } from './types';
import { useChartAnimation } from './hooks/useChartAnimation';

export const ChartContainer: React.FC<ChartContainerProps> = ({
  title,
  description,
  children,
  actions,
  loading = false,
  error,
  className,
}) => {
  const { isAnimating, progress } = useChartAnimation(true, 500, 0);

  const handleExport = () => {
    // 차트 내보내기 로직
    console.log('Export chart:', title);
  };

  const handleMaximize = () => {
    // 차트 확대 로직
    console.log('Maximize chart:', title);
  };

  if (error) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className={cn(
          'rounded-lg border border-red-200 bg-red-50 p-6 dark:border-red-800 dark:bg-red-950',
          className
        )}
      >
        <div className="flex items-center gap-3 text-red-700 dark:text-red-300">
          <AlertCircle className="h-5 w-5" />
          <div>
            <h3 className="font-semibold">{title}</h3>
            <p className="text-sm opacity-90">{error}</p>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn(
        'rounded-lg border bg-card text-card-foreground shadow-sm',
        'hover:shadow-md transition-shadow duration-200',
        className
      )}
    >
      {/* 헤더 */}
      <div className="flex items-center justify-between border-b p-4">
        <div className="flex-1">
          <h3 className="text-lg font-semibold">{title}</h3>
          {description && (
            <p className="text-sm text-muted-foreground mt-1">{description}</p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {actions}

          <button
            onClick={handleExport}
            className="inline-flex items-center justify-center rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            title="차트 내보내기"
            disabled={loading}
          >
            <Download className="h-4 w-4" />
          </button>

          <button
            onClick={handleMaximize}
            className="inline-flex items-center justify-center rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            title="차트 확대"
            disabled={loading}
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 컨텐츠 */}
      <div className="relative p-6">
        {loading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-background/80 backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              <span className="text-sm text-muted-foreground">차트 로딩 중...</span>
            </div>
          </div>
        )}

        <div className={cn(loading && 'opacity-50 pointer-events-none')}>
          {children}
        </div>
      </div>
    </motion.div>
  );
};