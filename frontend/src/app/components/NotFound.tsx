/**
 * 404 페이지 난 찾음 컴포넌트
 */

import { Link } from '@tanstack/react-router';
import { Button } from '../../shared/ui/button';
import { Home, ArrowLeft } from 'lucide-react';

export const NotFound = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-50">
      <div className="text-center">
        <div className="mb-8">
          <h1 className="text-9xl font-bold text-neutral-300">404</h1>
          <div className="mt-4">
            <h2 className="text-2xl font-semibold text-neutral-900 mb-2">
              페이지를 찾을 수 없습니다
            </h2>
            <p className="text-neutral-600 break-keep">
              요청하신 페이지가 존재하지 않거나 이동되었을 수 있습니다.
            </p>
          </div>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button asChild variant="outline">
            <Link to="/" className="flex items-center gap-2">
              <ArrowLeft className="w-4 h-4" />
              이전 페이지
            </Link>
          </Button>
          
          <Button asChild>
            <Link to="/" className="flex items-center gap-2">
              <Home className="w-4 h-4" />
              홈으로 이동
            </Link>
          </Button>
        </div>
        
        <div className="mt-8 text-sm text-neutral-500">
          <p>문제가 지속될 경우 관리자에게 문의해주세요.</p>
        </div>
      </div>
    </div>
  );
};
