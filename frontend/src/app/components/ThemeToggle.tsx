/**
 * 테마 토글 버튼 컴포넌트
 * React Fast Refresh 호환성을 위해 별도 파일로 분리
 */

import { useTheme } from '../hooks/useTheme';

interface ThemeToggleProps {
  className?: string;
}

export function ThemeToggle({ className = '' }: ThemeToggleProps) {
  const { resolvedTheme, toggleTheme, isLoading } = useTheme();

  if (isLoading) {
    return (
      <div className={`w-6 h-6 animate-pulse bg-gray-200 rounded ${className}`} />
    );
  }

  return (
    <button
      onClick={toggleTheme}
      className={`
        relative inline-flex h-6 w-11 items-center rounded-full
        transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2
        ${resolvedTheme === 'dark' ? 'bg-primary-600' : 'bg-gray-200'}
        ${className}
      `}
      role="switch"
      aria-checked={resolvedTheme === 'dark'}
      aria-label={`${resolvedTheme === 'dark' ? '라이트' : '다크'} 테마로 변경`}
    >
      <span
        className={`
          inline-block h-4 w-4 transform rounded-full bg-white transition-transform
          ${resolvedTheme === 'dark' ? 'translate-x-6' : 'translate-x-1'}
        `}
      />

      {/* 아이콘 */}
      <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
        {resolvedTheme === 'dark' ? (
          <svg className="w-3 h-3 text-white ml-1" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" clipRule="evenodd" />
          </svg>
        ) : (
          <svg className="w-3 h-3 text-gray-400 mr-1" fill="currentColor" viewBox="0 0 20 20">
            <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
          </svg>
        )}
      </span>
    </button>
  );
}