/**
 * Performance monitoring wrapper component
 * Separated from withPerformance.tsx for React Fast Refresh compatibility
 */

import { useEffect, ComponentType } from 'react';
import { useRenderPerformance, useMemoryLeakDetection } from '../hooks/usePerformance';

// 성능 모니터링 래퍼 컴포넌트
export function PerformanceWrapper<P extends object>({
  Component,
  ...props
}: { Component: ComponentType<P> } & P) {
  const { renderTime } = useRenderPerformance(Component.displayName || Component.name);
  const { isMemoryLeaking } = useMemoryLeakDetection();

  // Component.displayName과 Component.name을 의존성에 포함
  const componentDisplayName = Component.displayName;
  const componentName = Component.name;

  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      if (renderTime > 16) {
        console.warn(`⚠️ 렌더링 성능 주의: ${componentDisplayName || componentName} - ${renderTime.toFixed(2)}ms`);
      }

      if (isMemoryLeaking) {
        console.warn(`🔥 메모리 누수 감지: ${componentDisplayName || componentName}`);
      }
    }
  }, [renderTime, isMemoryLeaking, componentDisplayName, componentName]);

  return <Component {...(props as any)} />;
}