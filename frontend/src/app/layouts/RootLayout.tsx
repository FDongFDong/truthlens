/**
 * 루트 레이아웃 컴포넌트
 * 전역 레이아웃 및 공통 UI 요소들
 */

import { Outlet } from '@tanstack/react-router';
import { Header } from '../../widgets/header/Header';
import { useServerStatus } from '../../shared/api/hooks';
import { ServerStatusIndicator } from '../components/ServerStatusIndicator';

export const RootLayout = () => {
  const serverStatus = useServerStatus();

  return (
    <div className="min-h-screen bg-neutral-50">
      {/* 헬더 */}
      <Header />
      
      {/* 서버 상태 표시기 */}
      {serverStatus.hasError && (
        <div className="bg-red-50 border-b border-red-200">
          <div className="container mx-auto px-4 py-2">
            <ServerStatusIndicator status={serverStatus} />
          </div>
        </div>
      )}
      
      {/* 메인 컨텐츠 */}
      <main className="container mx-auto px-4 py-8">
        <Outlet />
      </main>
      
      {/* 푸터 */}
      <footer className="bg-white border-t border-neutral-200 mt-auto">
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold text-primary-600">TruthLens</span>
              <span className="text-sm text-neutral-500">v1.0.0</span>
            </div>
            
            <div className="flex items-center gap-6 text-sm text-neutral-600">
              <a 
                href="#" 
                className="hover:text-primary-600 transition-colors"
                onClick={(e) => e.preventDefault()}
              >
                개인정보처리방침
              </a>
              <a 
                href="#" 
                className="hover:text-primary-600 transition-colors"
                onClick={(e) => e.preventDefault()}
              >
                이용약관
              </a>
              <a 
                href="#" 
                className="hover:text-primary-600 transition-colors"
                onClick={(e) => e.preventDefault()}
              >
                문의하기
              </a>
            </div>
            
            <div className="flex items-center gap-2 text-xs text-neutral-400">
              <span>한국어 AI 텍스트 분석 서비스</span>
              {serverStatus.isOnline && (
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>온라인</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
