/**
 * 프로그레스 바 컴포넌트
 *
 * 의도: 분석 진행 상태를 시각적으로 표시
 * 전제: Radix UI Progress와 framer-motion 애니메이션 사용
 * 한계: 원형 프로그레스는 별도 컴포넌트 필요
 * 대안: 커스텀 SVG로 더 복잡한 프로그레스 구현 가능
 */

import {
  forwardRef,
  type ElementRef,
  type ComponentPropsWithoutRef,
} from 'react';
import * as ProgressPrimitive from '@radix-ui/react-progress';
import { motion } from 'framer-motion';
import { cn } from '../lib/utils';

const Progress = forwardRef<
  ElementRef<typeof ProgressPrimitive.Root>,
  ComponentPropsWithoutRef<typeof ProgressPrimitive.Root> & {
    showLabel?: boolean;
    animated?: boolean;
  }
>(
  (
    { className, value = 0, showLabel = false, animated = true, ...props },
    ref
  ) => (
    <div className='w-full'>
      {showLabel && (
        <div className='flex justify-between text-sm text-muted-foreground mb-2'>
          <span>진행률</span>
          <span>{Math.round(value || 0)}%</span>
        </div>
      )}
      <ProgressPrimitive.Root
        ref={ref}
        className={cn(
          'relative h-2 w-full overflow-hidden rounded-full bg-secondary',
          className
        )}
        {...props}
      >
        <ProgressPrimitive.Indicator
          asChild
          className='h-full w-full flex-1 bg-primary transition-all'
        >
          {animated ? (
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: `${-100 + (value || 0)}%` }}
              transition={{
                type: 'spring',
                stiffness: 100,
                damping: 15,
              }}
            />
          ) : (
            <div style={{ transform: `translateX(-${100 - (value || 0)}%)` }} />
          )}
        </ProgressPrimitive.Indicator>
      </ProgressPrimitive.Root>
    </div>
  )
);
Progress.displayName = ProgressPrimitive.Root.displayName;

export { Progress };
