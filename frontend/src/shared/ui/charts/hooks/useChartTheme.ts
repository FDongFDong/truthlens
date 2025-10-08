/**
 * 차트 테마 관리 훅
 */

import { useMemo } from 'react';
import { lightChartTheme, darkChartTheme } from '../config';
import type { ChartTheme } from '../types';

/**
 * 시스템 다크모드 감지
 */
const useSystemTheme = () => {
  const prefersDark = typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;

  return prefersDark ? 'dark' : 'light';
};

/**
 * 차트 테마 훅
 */
export const useChartTheme = (theme?: 'light' | 'dark' | 'auto'): ChartTheme => {
  const systemTheme = useSystemTheme();

  return useMemo(() => {
    const resolvedTheme = theme === 'auto' || !theme ? systemTheme : theme;
    return resolvedTheme === 'dark' ? darkChartTheme : lightChartTheme;
  }, [theme, systemTheme]);
};

/**
 * Tailwind CSS 클래스와 연동된 테마 훅
 */
export const useAdaptiveChartTheme = (): ChartTheme => {
  const isDark = useMemo(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  }, []);

  return useMemo(() => {
    return isDark ? darkChartTheme : lightChartTheme;
  }, [isDark]);
};