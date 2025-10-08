/**
 * 차트 설정 및 테마 정의
 */

import type { ChartTheme, ChartConfig } from './types';

/**
 * 라이트 테마
 */
export const lightChartTheme: ChartTheme = {
  background: '#ffffff',
  text: {
    primary: '#1a202c',
    secondary: '#4a5568',
    muted: '#a0aec0',
  },
  colors: {
    safe: '#48bb78',      // 녹색 (0-30%)
    caution: '#ed8936',   // 주황색 (30-70%)
    high: '#f56565',      // 빨강색 (70-90%)
    critical: '#e53e3e',  // 진한 빨강 (90-100%)
    primary: '#4299e1',
    secondary: '#9f7aea',
    accent: '#38b2ac',
  },
  gradients: {
    safe: ['#48bb78', '#68d391'],
    caution: ['#ed8936', '#f6ad55'],
    high: ['#f56565', '#fc8181'],
    critical: ['#e53e3e', '#f56565'],
  },
  grid: {
    color: 'rgba(0, 0, 0, 0.1)',
    borderColor: 'rgba(0, 0, 0, 0.2)',
  },
  shadow: 'rgba(0, 0, 0, 0.1)',
};

/**
 * 다크 테마
 */
export const darkChartTheme: ChartTheme = {
  background: '#1a202c',
  text: {
    primary: '#f7fafc',
    secondary: '#e2e8f0',
    muted: '#a0aec0',
  },
  colors: {
    safe: '#68d391',      // 밝은 녹색
    caution: '#f6ad55',   // 밝은 주황색
    high: '#fc8181',      // 밝은 빨강색
    critical: '#f56565',  // 밝은 진한 빨강
    primary: '#63b3ed',
    secondary: '#b794f6',
    accent: '#4fd1c7',
  },
  gradients: {
    safe: ['#68d391', '#9ae6b4'],
    caution: ['#f6ad55', '#fbd38d'],
    high: ['#fc8181', '#feb2b2'],
    critical: ['#f56565', '#fc8181'],
  },
  grid: {
    color: 'rgba(255, 255, 255, 0.1)',
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  shadow: 'rgba(0, 0, 0, 0.3)',
};

/**
 * 기본 차트 설정
 */
export const defaultChartConfig: ChartConfig = {
  responsive: true,
  maintainAspectRatio: false,
  animation: {
    duration: 800,
    easing: 'easeInOutQuad',
  },
  accessibility: {
    enabled: true,
    announceNewData: true,
  },
  interaction: {
    intersect: false,
    mode: 'index',
  },
};

/**
 * 위험도별 색상 매핑
 */
export const getRiskColor = (probability: number, theme: ChartTheme): string => {
  if (probability <= 30) return theme.colors.safe;
  if (probability <= 70) return theme.colors.caution;
  if (probability <= 90) return theme.colors.high;
  return theme.colors.critical;
};

/**
 * 위험도별 그라디언트 매핑
 */
export const getRiskGradient = (probability: number, theme: ChartTheme): string[] => {
  if (probability <= 30) return theme.gradients.safe;
  if (probability <= 70) return theme.gradients.caution;
  if (probability <= 90) return theme.gradients.high;
  return theme.gradients.critical;
};

/**
 * 신뢰도별 불투명도
 */
export const getConfidenceOpacity = (confidence: 'low' | 'medium' | 'high'): number => {
  switch (confidence) {
    case 'low': return 0.6;
    case 'medium': return 0.8;
    case 'high': return 1.0;
    default: return 0.8;
  }
};

/**
 * 차트 크기별 설정
 */
export const sizeConfig = {
  sm: { width: 200, height: 150 },
  md: { width: 300, height: 225 },
  lg: { width: 400, height: 300 },
  xl: { width: 500, height: 375 },
};

/**
 * 애니메이션 preset
 */
export const animationPresets = {
  fadeIn: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    transition: { duration: 0.5 },
  },
  slideUp: {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.5, ease: 'easeOut' },
  },
  scaleIn: {
    initial: { opacity: 0, scale: 0.8 },
    animate: { opacity: 1, scale: 1 },
    transition: { duration: 0.5, ease: 'backOut' },
  },
  staggerChildren: {
    animate: {
      transition: {
        staggerChildren: 0.1,
      },
    },
  },
};

/**
 * 텍스트 크기별 폰트 설정
 */
export const fontConfig = {
  sm: {
    title: 14,
    label: 12,
    value: 16,
  },
  md: {
    title: 16,
    label: 14,
    value: 18,
  },
  lg: {
    title: 18,
    label: 16,
    value: 24,
  },
  xl: {
    title: 20,
    label: 18,
    value: 28,
  },
};