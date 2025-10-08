/**
 * 테마 프로바이더 컴포넌트
 * 다크/라이트 테마 시스템의 전역 상태를 관리하고 초기화
 */

import { useEffect, useCallback, type ReactNode } from 'react';
import { useThemeStore, useSystemThemeWatcher, type Theme } from '../stores/theme';
import { ThemeContext, type ThemeContextType } from './theme-context';

interface ThemeProviderProps {
  children: ReactNode;
  defaultTheme?: Theme;
  enableSystem?: boolean;
  attribute?: string;
  value?: Record<string, string>;
  forcedTheme?: Theme;
}

export function ThemeProvider({
  children,
  defaultTheme = 'system',
  enableSystem = true,
  attribute = 'class',
  value,
  forcedTheme,
}: ThemeProviderProps) {
  const {
    theme,
    resolvedTheme,
    systemTheme,
    isLoading,
    setTheme,
    toggleTheme,
    initializeTheme,
  } = useThemeStore();

  const setupSystemThemeWatcher = useSystemThemeWatcher();

  useEffect(() => {
    // 강제 테마가 설정된 경우
    if (forcedTheme) {
      setTheme(forcedTheme);
      return;
    }

    // 테마 시스템 초기화 (한 번만 실행)
    initializeTheme();

    // 시스템 테마 변경 감지 설정
    if (enableSystem) {
      const cleanup = setupSystemThemeWatcher();
      return cleanup;
    }
  }, [forcedTheme, enableSystem]); // Zustand 스토어 함수들은 안정적인 참조이므로 의존성에서 제외

  // 추가 속성 적용 (예: data-theme)
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const root = document.documentElement;

    if (attribute === 'class') {
      // 클래스 기반 테마 적용은 스토어에서 처리됨
      return;
    }

    // 다른 속성 기반 테마 적용
    if (value) {
      const themeValue = value[resolvedTheme] || resolvedTheme;
      root.setAttribute(attribute, themeValue);
    } else {
      root.setAttribute(attribute, resolvedTheme);
    }

    return () => {
      root.removeAttribute(attribute);
    };
  }, [resolvedTheme, attribute, value]);

  const contextValue: ThemeContextType = {
    theme: forcedTheme || theme,
    resolvedTheme,
    setTheme: forcedTheme ? () => {} : setTheme,
    toggleTheme: forcedTheme ? () => {} : toggleTheme,
    systemTheme,
    isLoading,
  };

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
}

// ThemeToggle과 SystemThemeSettings 컴포넌트는
// /app/components/ 폴더로 분리됨 (React Fast Refresh 호환성)