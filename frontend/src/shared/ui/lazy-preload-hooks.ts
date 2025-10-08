/**
 * 지연 로딩 프리로드 훅들
 * React Fast Refresh compatibility를 위해 컴포넌트와 분리
 */

import { preloadComponents, type PreloadComponentKey } from './lazy-preload-utils';

// 프리로드 훅
export function usePreloadComponents() {
  const preloadAll = () => {
    Object.values(preloadComponents).forEach(preload => preload());
  };

  const preloadSpecific = (componentKey: PreloadComponentKey) => {
    preloadComponents[componentKey]();
  };

  return { preloadAll, preloadSpecific };
}

// 지능형 프리로더 (사용자 상호작용 기반)
export function useIntelligentPreloader() {
  const { preloadSpecific } = usePreloadComponents();

  const handleMouseEnter = (componentKey: PreloadComponentKey) => {
    preloadSpecific(componentKey);
  };

  const handleFocus = (componentKey: PreloadComponentKey) => {
    preloadSpecific(componentKey);
  };

  return { handleMouseEnter, handleFocus };
}