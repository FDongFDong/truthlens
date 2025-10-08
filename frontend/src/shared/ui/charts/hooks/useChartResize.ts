/**
 * 차트 반응형 크기 조정 훅
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { sizeConfig } from '../config';
import { useOptimizedResize } from '../../../hooks/useOptimizedEventListeners';

/**
 * 컨테이너 크기 감지 훅
 */
export const useContainerSize = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  const updateSize = useCallback(() => {
    if (ref.current) {
      const { width, height } = ref.current.getBoundingClientRect();
      setSize({ width, height });
    }
  }, []);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    // ResizeObserver 사용 (지원되지 않으면 fallback)
    if (typeof ResizeObserver !== 'undefined') {
      const resizeObserver = new ResizeObserver(entries => {
        const entry = entries[0];
        if (entry) {
          const { width, height } = entry.contentRect;
          setSize({ width, height });
        }
      });

      resizeObserver.observe(element);

      return () => {
        resizeObserver.unobserve(element);
      };
    } else {
      // Fallback: window resize 이벤트 with passive option and throttling
      updateSize();

      let timeoutId: NodeJS.Timeout;
      const throttledUpdateSize = () => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(updateSize, 100); // 100ms throttle
      };

      const options: AddEventListenerOptions = { passive: true };
      window.addEventListener('resize', throttledUpdateSize, options);

      return () => {
        clearTimeout(timeoutId);
        window.removeEventListener('resize', throttledUpdateSize);
      };
    }
  }, [updateSize]);

  return { ref, size };
};

/**
 * 반응형 차트 크기 훅
 */
export const useResponsiveChartSize = (
  baseSize: keyof typeof sizeConfig = 'md',
  aspectRatio: number = 4/3
) => {
  const { ref, size } = useContainerSize();
  const [chartSize, setChartSize] = useState(sizeConfig[baseSize]);

  useEffect(() => {
    if (size.width === 0) return;

    const maxWidth = size.width - 32; // padding 고려
    const maxHeight = size.height - 32;

    const baseConfig = sizeConfig[baseSize];
    let width = Math.min(baseConfig.width, maxWidth);
    let height = width / aspectRatio;

    // 높이 제한 확인
    if (height > maxHeight) {
      height = maxHeight;
      width = height * aspectRatio;
    }

    setChartSize({ width: Math.floor(width), height: Math.floor(height) });
  }, [size, baseSize, aspectRatio]);

  return { ref, chartSize };
};

/**
 * 브레이크포인트 기반 크기 조정 훅
 */
export const useBreakpointChartSize = () => {
  const [breakpoint, setBreakpoint] = useState<keyof typeof sizeConfig>('md');

  const updateBreakpoint = useCallback(() => {
    const width = window.innerWidth;

    if (width < 640) setBreakpoint('sm');
    else if (width < 1024) setBreakpoint('md');
    else if (width < 1280) setBreakpoint('lg');
    else setBreakpoint('xl');
  }, []);

  // Use optimized resize hook
  useOptimizedResize(updateBreakpoint, {
    debounce: 100,
    immediate: false
  });

  // Set initial breakpoint
  useEffect(() => {
    updateBreakpoint();
  }, [updateBreakpoint]);

  return {
    breakpoint,
    size: sizeConfig[breakpoint],
  };
};

/**
 * 차트 레이아웃 최적화 훅
 */
export const useChartLayout = (minWidth: number = 200) => {
  const { ref, size } = useContainerSize();
  const [layout, setLayout] = useState<'horizontal' | 'vertical' | 'square'>('horizontal');

  useEffect(() => {
    const { width, height } = size;

    if (width < minWidth) {
      setLayout('vertical');
    } else if (width / height > 1.5) {
      setLayout('horizontal');
    } else {
      setLayout('square');
    }
  }, [size, minWidth]);

  return { ref, size, layout };
};

/**
 * 차트 반응형 설정 훅
 */
export const useChartResize = (options: {
  baseSize?: keyof typeof sizeConfig;
  aspectRatio?: number;
  minWidth?: number;
  maxWidth?: number;
  responsive?: boolean;
} = {}) => {
  const {
    baseSize = 'md',
    aspectRatio = 4/3,
    minWidth = 200,
    maxWidth = 800,
    responsive = true,
  } = options;

  const { ref: containerRef, size: containerSize } = useContainerSize();
  const { breakpoint } = useBreakpointChartSize();

  const [dimensions, setDimensions] = useState(() => {
    const baseConfig = sizeConfig[baseSize];
    return {
      width: Math.min(baseConfig.width, maxWidth),
      height: Math.min(baseConfig.height, maxWidth / aspectRatio),
    };
  });

  useEffect(() => {
    if (!responsive) return;

    const availableWidth = containerSize.width || sizeConfig[breakpoint].width;
    const constrainedWidth = Math.min(
      Math.max(availableWidth - 32, minWidth), // 32px padding
      maxWidth
    );

    const height = constrainedWidth / aspectRatio;

    setDimensions({
      width: constrainedWidth,
      height,
    });
  }, [containerSize, breakpoint, aspectRatio, minWidth, maxWidth, responsive]);

  return {
    ref: containerRef,
    dimensions,
    breakpoint,
    isSmall: breakpoint === 'sm',
    isMobile: breakpoint === 'sm' || breakpoint === 'md',
  };
};