/**
 * TruthLens 메인 애플리케이션 컴포넌트
 *
 * 의도: 전역 상태관리, 라우터, MCP 통합을 통한 앱 초기화
 * 전제: React 18 Concurrent Features 대응
 * 한계: Context7 MCP 연결 실패 시 성능 저하 가능
 * 대안: MCP 비활성화 모드로 폴백 운영
 */

import { Suspense } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { RouterProvider, createRouter } from '@tanstack/react-router';
import { Toaster } from 'react-hot-toast';

// Route 정의 import
import { routeTree } from './router/route-tree';
import { ThemeProvider } from './providers/theme-provider';

// 타입 선언
interface AppProps {
  // 향후 확장성을 위한 props 예약
}

/**
 * React Query 클라이언트 설정
 * 의도: API 요청 최적화 및 캐시 관리
 */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // 스테일 타임: 5분 (API 호출 빈도 고려)
      staleTime: 1000 * 60 * 5,

      // 가비지 컨렉션 타임: 10분
      gcTime: 1000 * 60 * 10,

      // 재시도 설정: 네트워크 오류 시 3회
      retry: (failureCount, error) => {
        // 4xx 에러는 재시도 안 함
        if (error instanceof Error && 'status' in error) {
          const status = (error as any).status;
          if (status >= 400 && status < 500) return false;
        }
        return failureCount < 3;
      },

      // 백그라운드 갱신 비활성화 (명시적 호출로만)
      refetchOnWindowFocus: false,
      refetchOnReconnect: 'always',
    },
    mutations: {
      // 뮤테이션 재시도: 1회
      retry: 1,
    },
  },
});

// 라우터 생성
const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
});

// TypeScript 타입 확장
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

/**
 * 로딩 폴백 컴포넌트
 * 의도: 코드 스플리팅 중 로딩 상태 표시
 */
const LoadingFallback = () => (
  <div className='min-h-screen flex-center bg-neutral-50'>
    <div className='flex flex-col items-center gap-4'>
      <div className='loading-spinner w-8 h-8 border-4' />
      <p className='text-neutral-600 font-medium'>
        애플리케이션을 불러오는 중...
      </p>
    </div>
  </div>
);

/**
 * 에러 경계 컴포넌트
 * 의도: 컴포넌트 렌더링 오류 시 폴백 UI
 */
const ErrorBoundary = ({
  children,
  error,
}: {
  children: React.ReactNode;
  error?: Error;
}) => {
  if (error) {
    return (
      <div className='min-h-screen flex-center bg-error-50'>
        <div className='bg-white p-8 rounded-xl shadow-medium max-w-md w-full mx-4'>
          <div className='flex items-center gap-3 mb-4'>
            <div className='w-10 h-10 bg-error-100 rounded-full flex-center'>
              <svg
                className='w-5 h-5 text-error-600'
                fill='currentColor'
                viewBox='0 0 20 20'
              >
                <path
                  fillRule='evenodd'
                  d='M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z'
                  clipRule='evenodd'
                />
              </svg>
            </div>
            <h2 className='text-lg font-semibold text-neutral-900'>
              애플리케이션 오류
            </h2>
          </div>
          <p className='text-neutral-600 mb-6 break-keep'>
            예상치 못한 오류가 발생했습니다. 페이지를 새로고침하거나 나중에 다시
            시도해주세요.
          </p>
          {__DEV__ && (
            <details className='mb-4'>
              <summary className='cursor-pointer text-sm text-neutral-500 hover:text-neutral-700'>
                기술 세부사항 보기
              </summary>
              <pre className='mt-2 p-3 bg-neutral-100 rounded text-xs text-neutral-700 overflow-auto'>
                {error.message}
                {error.stack && `\n\n${error.stack}`}
              </pre>
            </details>
          )}
          <button
            onClick={() => window.location.reload()}
            className='w-full bg-primary text-primary-foreground hover:bg-primary/90 font-medium py-2 px-4 rounded-md transition-colors focus-ring'
          >
            페이지 새로고침
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

/**
 * 메인 애플리케이션 컴포넌트
 */
export const App = ({}: AppProps) => {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme='system' enableSystem>
        <QueryClientProvider client={queryClient}>
          <div className='min-h-screen bg-gradient-to-b from-gray-50 to-white dark:from-gray-900 dark:to-gray-800 transition-colors'>
            <Suspense fallback={<LoadingFallback />}>
              <RouterProvider router={router} />
            </Suspense>

            {/* Toast 알림 */}
            <Toaster
              position='top-right'
              toastOptions={{
                duration: 4000,
                style: {
                  borderRadius: '8px',
                  fontFamily: 'var(--font-pretendard)',
                  fontSize: '14px',
                },
                success: {
                  iconTheme: {
                    primary: 'rgb(34, 197, 94)', // success-500
                    secondary: '#fff',
                  },
                },
                error: {
                  iconTheme: {
                    primary: 'rgb(239, 68, 68)', // error-500
                    secondary: '#fff',
                  },
                },
              }}
            />
          </div>

          {/* React Query DevTools (개발 모드에서만 표시) */}
          {__DEV__ && <ReactQueryDevtools initialIsOpen={false} />}
        </QueryClientProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
};
