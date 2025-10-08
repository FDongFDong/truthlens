/**
 * 시스템 테마 설정 컴포넌트
 * React Fast Refresh 호환성을 위해 별도 파일로 분리
 */

import { useTheme } from '../hooks/useTheme';

export function SystemThemeSettings() {
  const { theme, setTheme, systemTheme } = useTheme();

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100">
        테마 설정
      </h3>

      <div className="space-y-2">
        {[
          { value: 'light' as const, label: '라이트 테마' },
          { value: 'dark' as const, label: '다크 테마' },
          { value: 'system' as const, label: `시스템 설정 (${systemTheme === 'dark' ? '다크' : '라이트'})` },
        ].map((option) => (
          <label key={option.value} className="flex items-center space-x-2 cursor-pointer">
            <input
              type="radio"
              name="theme"
              value={option.value}
              checked={theme === option.value}
              onChange={() => setTheme(option.value)}
              className="w-4 h-4 text-primary-600 border-gray-300 focus:ring-primary-500"
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}