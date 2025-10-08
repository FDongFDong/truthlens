/**
 * Theme Context 정의
 * 테마 상태와 함수들을 위한 React Context
 * React Fast Refresh 호환성을 위해 별도 파일로 분리
 */

import { createContext } from 'react';
import type { Theme, ResolvedTheme } from '../stores/theme';

export interface ThemeContextType {
  theme: Theme;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  systemTheme: ResolvedTheme;
  isLoading: boolean;
}

export const ThemeContext = createContext<ThemeContextType | undefined>(undefined);