/**
 * 지연 로딩 컴포넌트 프리로드 유틸리티
 * React Fast Refresh compatibility를 위해 컴포넌트와 분리
 */

// 프리로드 함수들 (빈 구현)
export const preloadComponents = {
  koreanMetrics: () => Promise.resolve(null),
  improvementSuggestions: () => Promise.resolve(null),
  analysisProgress: () => Promise.resolve(null),
};

// 타입 정의
export type PreloadComponentKey = keyof typeof preloadComponents;