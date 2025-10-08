/**
 * 에러 상태 컴포넌트
 * 분석 결과 로드 실패 시 표시되는 에러 화면
 */

import { motion } from 'framer-motion';
import {
  AlertTriangle,
  RefreshCw,
  Clock,
  FileX,
  Wifi,
  HelpCircle
} from 'lucide-react';
import { NewAnalyzeButton } from '../../../shared/ui/navigation-button';
import { StateIndicator } from '../../../shared/ui/state-indicator';

interface ErrorStateProps {
  error: any;
  onRetry: () => void;
  textHash: string;
}

export const ErrorState = ({ error, onRetry, textHash }: ErrorStateProps) => {
  // 에러 유형에 따른 메시지 및 아이콘 결정
  const getErrorInfo = () => {
    if (error?.status === 404 || error?.message?.includes('not found')) {
      return {
        icon: FileX,
        title: '분석 결과를 찾을 수 없습니다',
        description: '분석 결과가 만료되었거나 존재하지 않습니다.',
        action: 'new-analysis',
        actionText: '새로운 분석 시작',
      };
    }

    if (error?.status === 500 || error?.message?.includes('server')) {
      return {
        icon: AlertTriangle,
        title: '서버 오류가 발생했습니다',
        description: '잠시 후 다시 시도해주세요.',
        action: 'retry',
        actionText: '다시 시도',
      };
    }

    if (error?.message?.includes('network') || error?.message?.includes('timeout')) {
      return {
        icon: Wifi,
        title: '네트워크 연결에 문제가 있습니다',
        description: '인터넷 연결을 확인한 후 다시 시도해주세요.',
        action: 'retry',
        actionText: '다시 시도',
      };
    }

    // 기본 에러
    return {
      icon: HelpCircle,
      title: '알 수 없는 오류가 발생했습니다',
      description: '문제가 지속되면 고객지원에 문의해주세요.',
      action: 'new-analysis',
      actionText: '새로운 분석 시작',
    };
  };

  const errorInfo = getErrorInfo();
  const ErrorIcon = errorInfo.icon;

  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md mx-auto space-y-6"
      >
        {/* 에러 아이콘 */}
        <div className="flex justify-center">
          <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center">
            <ErrorIcon className="w-8 h-8 text-red-500" />
          </div>
        </div>

        {/* 에러 메시지 */}
        <div className="space-y-3">
          <h3 className="text-xl font-semibold text-neutral-900">
            {errorInfo.title}
          </h3>
          <p className="text-neutral-600 break-keep">
            {errorInfo.description}
          </p>
        </div>

        {/* 에러 세부 정보 (개발 모드에서만) */}
        {process.env.NODE_ENV === 'development' && error && (
          <div className="mt-4 p-3 bg-neutral-50 rounded-lg text-left">
            <details>
              <summary className="text-sm font-medium text-neutral-700 cursor-pointer">
                기술적 세부사항
              </summary>
              <pre className="mt-2 text-xs text-neutral-600 whitespace-pre-wrap">
                {JSON.stringify(error, null, 2)}
              </pre>
            </details>
          </div>
        )}

        {/* 액션 버튼들 */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          {errorInfo.action === 'retry' ? (
            <button
              onClick={onRetry}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              다시 시도
            </button>
          ) : null}

          <NewAnalyzeButton mode="lite" variant="outline" />
        </div>

        {/* 상태 표시기 */}
        <div className="mt-6">
          <StateIndicator
            state="error"
            message="분석 결과 로드 실패"
            description={`텍스트 해시: ${textHash.slice(0, 8)}...`}
            customIcon={ErrorIcon}
            size="sm"
            layout="horizontal"
          />
        </div>

        {/* 도움말 */}
        <div className="mt-8 p-4 bg-blue-50 rounded-lg">
          <div className="flex items-start gap-3 text-left">
            <HelpCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
            <div className="space-y-2 text-sm">
              <p className="text-blue-900 font-medium">
                문제 해결 팁
              </p>
              <ul className="text-blue-700 space-y-1 list-disc list-inside">
                <li>페이지를 새로고침해보세요</li>
                <li>몇 분 후 다시 시도해보세요</li>
                <li>새로운 텍스트로 다시 분석해보세요</li>
              </ul>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};