/**
 * 다크/라이트 테마 관리 스토어
 * 사용자 선호도와 시스템 테마를 조화롭게 관리
 */

import { useCallback } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { addMediaQueryListener } from '../../shared/utils/eventListeners';

export type Theme = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

interface ThemeState {
  theme: Theme;
  resolvedTheme: ResolvedTheme;
  systemTheme: ResolvedTheme;
  isLoading: boolean;
}

interface ThemeActions {
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  initializeTheme: () => void;
  updateSystemTheme: (systemTheme: ResolvedTheme) => void;
}

type ThemeStore = ThemeState & ThemeActions;

export const useThemeStore = create<ThemeStore>()(
  persist(
    (set, get) => ({
      // 초기 상태
      theme: 'system',
      resolvedTheme: 'light',
      systemTheme: 'light',
      isLoading: true,

      // 테마 설정
      setTheme: (theme: Theme) => {
        const state = get();
        const resolvedTheme = theme === 'system' ? state.systemTheme : theme;

        set({ theme, resolvedTheme });

        // DOM에 테마 클래스 적용
        applyThemeToDOM(resolvedTheme);

        // CSS 커스텀 속성 업데이트
        updateCSSVariables(resolvedTheme);
      },

      // 테마 토글 (라이트 ↔ 다크)
      toggleTheme: () => {
        const { theme } = get();
        const newTheme = theme === 'dark' ? 'light' : 'dark';
        get().setTheme(newTheme);
      },

      // 테마 시스템 초기화
      initializeTheme: () => {
        const state = get();
        const systemTheme = getSystemTheme();

        set({
          systemTheme,
          resolvedTheme: state.theme === 'system' ? systemTheme : state.theme as ResolvedTheme,
          isLoading: false
        });

        const finalTheme = state.theme === 'system' ? systemTheme : state.theme as ResolvedTheme;
        applyThemeToDOM(finalTheme);
        updateCSSVariables(finalTheme);
      },

      // 시스템 테마 업데이트
      updateSystemTheme: (systemTheme: ResolvedTheme) => {
        const state = get();
        const resolvedTheme = state.theme === 'system' ? systemTheme : state.resolvedTheme;

        set({ systemTheme, resolvedTheme });

        if (state.theme === 'system') {
          applyThemeToDOM(resolvedTheme);
          updateCSSVariables(resolvedTheme);
        }
      },
    }),
    {
      name: 'truthlens-theme',
      partialize: (state) => ({ theme: state.theme }),
    }
  )
);

// 유틸리티 함수들
function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined') return 'light';

  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyThemeToDOM(theme: ResolvedTheme) {
  if (typeof document === 'undefined') return;

  const root = document.documentElement;

  // 기존 테마 클래스 제거
  root.classList.remove('light', 'dark');

  // 새 테마 클래스 추가
  root.classList.add(theme);

  // meta 태그 업데이트 (모바일 브라우저 테마 색상)
  const metaThemeColor = document.querySelector('meta[name="theme-color"]');
  if (metaThemeColor) {
    metaThemeColor.setAttribute('content', theme === 'dark' ? '#1a1a1a' : '#ffffff');
  }
}

function updateCSSVariables(theme: ResolvedTheme) {
  if (typeof document === 'undefined') return;

  const root = document.documentElement;

  if (theme === 'dark') {
    root.style.setProperty('--background', '0 0% 3.9%');
    root.style.setProperty('--foreground', '0 0% 98%');
    root.style.setProperty('--card', '0 0% 3.9%');
    root.style.setProperty('--card-foreground', '0 0% 98%');
    root.style.setProperty('--popover', '0 0% 3.9%');
    root.style.setProperty('--popover-foreground', '0 0% 98%');
    root.style.setProperty('--primary', '0 0% 98%');
    root.style.setProperty('--primary-foreground', '0 0% 9%');
    root.style.setProperty('--secondary', '0 0% 14.9%');
    root.style.setProperty('--secondary-foreground', '0 0% 98%');
    root.style.setProperty('--muted', '0 0% 14.9%');
    root.style.setProperty('--muted-foreground', '0 0% 63.9%');
    root.style.setProperty('--accent', '0 0% 14.9%');
    root.style.setProperty('--accent-foreground', '0 0% 98%');
    root.style.setProperty('--destructive', '0 62.8% 30.6%');
    root.style.setProperty('--destructive-foreground', '0 0% 98%');
    root.style.setProperty('--border', '0 0% 14.9%');
    root.style.setProperty('--input', '0 0% 14.9%');
    root.style.setProperty('--ring', '0 0% 83.1%');
  } else {
    root.style.setProperty('--background', '0 0% 100%');
    root.style.setProperty('--foreground', '0 0% 3.9%');
    root.style.setProperty('--card', '0 0% 100%');
    root.style.setProperty('--card-foreground', '0 0% 3.9%');
    root.style.setProperty('--popover', '0 0% 100%');
    root.style.setProperty('--popover-foreground', '0 0% 3.9%');
    root.style.setProperty('--primary', '0 0% 9%');
    root.style.setProperty('--primary-foreground', '0 0% 98%');
    root.style.setProperty('--secondary', '0 0% 96.1%');
    root.style.setProperty('--secondary-foreground', '0 0% 9%');
    root.style.setProperty('--muted', '0 0% 96.1%');
    root.style.setProperty('--muted-foreground', '0 0% 45.1%');
    root.style.setProperty('--accent', '0 0% 96.1%');
    root.style.setProperty('--accent-foreground', '0 0% 9%');
    root.style.setProperty('--destructive', '0 84.2% 60.2%');
    root.style.setProperty('--destructive-foreground', '0 0% 98%');
    root.style.setProperty('--border', '0 0% 89.8%');
    root.style.setProperty('--input', '0 0% 89.8%');
    root.style.setProperty('--ring', '0 0% 3.9%');
  }
}

// 시스템 테마 변경 감지 훅
export const useSystemThemeWatcher = () => {
  const updateSystemTheme = useThemeStore(state => state.updateSystemTheme);

  return useCallback(() => {
    if (typeof window === 'undefined') return;

    // Use optimized media query listener
    return addMediaQueryListener(
      '(prefers-color-scheme: dark)',
      (matches) => {
        updateSystemTheme(matches ? 'dark' : 'light');
      }
    );
  }, [updateSystemTheme]);
};