/**
 * useTheme Hook
 * 테마 컨텍스트에 접근하기 위한 커스텀 훅
 * React Fast Refresh 호환성을 위해 별도 파일로 분리
 */

import { useContext } from 'react';
import { ThemeContext } from '../providers/theme-context';

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
