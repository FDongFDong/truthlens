/**
 * 매인 헬더 컴포넌트
 * 네비게이션 및 전역 액션
 */

import { Link, useLocation } from '@tanstack/react-router';
import { Button } from '../../shared/ui/button';
import { AnalyzeButton } from '../../shared/ui/navigation-button';
import { cn } from '../../shared/lib/utils';
import { FileText, BarChart3, Home, Menu, X } from 'lucide-react';
import { useState } from 'react';

interface NavigationItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string | undefined }>;
  description: string;
}

const navigation: NavigationItem[] = [
  {
    name: '홈',
    href: '/',
    icon: Home,
    description: '메인 페이지',
  },
  {
    name: '분석',
    href: '/analyze',
    icon: FileText,
    description: '텍스트 분석',
  },
];

export const Header = () => {
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const isActivePath = (path: string) => {
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname.startsWith(path);
  };

  return (
    <header className="bg-white shadow-sm border-b border-neutral-200">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          {/* 로고 */}
          <Link 
            to="/" 
            className="flex items-center gap-2 hover:opacity-80 transition-opacity"
          >
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
              <BarChart3 className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-neutral-900">TruthLens</span>
          </Link>

          {/* 데스크톱 네비게이션 */}
          <nav className="hidden md:flex items-center gap-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive = isActivePath(item.href);
              
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={cn(
                    'flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50'
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          {/* 액션 버튼 */}
          <div className="hidden md:flex items-center gap-3">
            <AnalyzeButton mode="lite" />
          </div>

          {/* 모바일 메뉴 버튼 */}
          <Button
            variant="ghost"
            size="sm"
            className="md:hidden"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
            <span className="sr-only">메뉴 토글</span>
          </Button>
        </div>

        {/* 모바일 메뉴 */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-neutral-200 py-4">
            <nav className="flex flex-col gap-1">
              {navigation.map((item) => {
                const Icon = item.icon;
                const isActive = isActivePath(item.href);
                
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={cn(
                      'flex items-center gap-3 px-4 py-3 rounded-md transition-colors',
                      isActive
                        ? 'bg-primary-50 text-primary-700'
                        : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-50'
                    )}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <Icon className="w-5 h-5" />
                    <div>
                      <div className="font-medium">{item.name}</div>
                      <div className="text-xs text-neutral-500">{item.description}</div>
                    </div>
                  </Link>
                );
              })}
            </nav>
            
            <div className="mt-4 pt-4 border-t border-neutral-200">
              <div onClick={() => setIsMobileMenuOpen(false)}>
                <AnalyzeButton mode="lite" className="w-full" />
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
