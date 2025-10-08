/**
 * 분석 진행 상태 표시 컴포넌트
 *
 * 의도: 사용자에게 분석 과정을 투명하게 보여주고 대기 시간 체감도 개선
 * 전제: 실시간 상태 업데이트와 부드러운 애니메이션 제공
 * 한계: WebSocket 연결이 끊어질 경우 fallback 로직 필요
 * 대안: Server-Sent Events나 폴링으로 상태 추적 가능
 */

import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Loader2,
  Search,
  Brain,
  FileText,
  CheckCircle,
  AlertTriangle,
  Clock,
  Zap,
  ArrowRight
} from 'lucide-react';

import { Progress } from '../../../shared/ui/progress';
import { cn, formatTime } from '../../../shared/lib/utils';
import type { AnalysisProgress as AnalysisProgressType, AnalysisStatus } from '../../../shared/types';

interface AnalysisProgressProps {
  progress: AnalysisProgressType;
  className?: string;
}

// 상태별 아이콘과 설정 (pending 상태 추가)
const statusConfig = {
  idle: {
    icon: Clock,
    label: '대기 중',
    description: '분석 준비 중입니다',
    color: 'text-gray-500',
    bgColor: 'bg-gray-50',
  },
  pending: {
    icon: ArrowRight,
    label: '대기열',
    description: '분석 대기열에서 순서를 기다리고 있습니다',
    color: 'text-blue-500',
    bgColor: 'bg-blue-50',
  },
  validating: {
    icon: Search,
    label: '텍스트 검증',
    description: '입력된 텍스트를 확인하고 있습니다',
    color: 'text-blue-500',
    bgColor: 'bg-blue-50',
  },
  processing: {
    icon: Loader2,
    label: '텍스트 처리',
    description: '텍스트를 분석 가능한 형태로 변환하고 있습니다',
    color: 'text-blue-500',
    bgColor: 'bg-blue-50',
  },
  analyzing: {
    icon: Brain,
    label: 'AI 분석 중',
    description: 'AI 모델이 텍스트를 분석하고 있습니다',
    color: 'text-purple-500',
    bgColor: 'bg-purple-50',
  },
  'generating-report': {
    icon: FileText,
    label: '보고서 생성',
    description: '분석 결과를 정리하고 있습니다',
    color: 'text-green-500',
    bgColor: 'bg-green-50',
  },
  completed: {
    icon: CheckCircle,
    label: '분석 완료',
    description: '모든 분석이 완료되었습니다',
    color: 'text-green-600',
    bgColor: 'bg-green-50',
  },
  error: {
    icon: AlertTriangle,
    label: '오류 발생',
    description: '분석 중 문제가 발생했습니다',
    color: 'text-red-500',
    bgColor: 'bg-red-50',
  },
} as const;

// 분석 단계별 상세 정보
const getStepDetails = (status: AnalysisStatus, currentStep: string) => {
  const steps = {
    pending: [
      '대기열 진입',
      '시스템 자원 확인',
      '분석 순서 대기',
      '분석 시작 준비'
    ],
    validating: [
      '텍스트 길이 확인',
      '문자 인코딩 검증',
      '언어 감지',
      '유효성 검사 완료'
    ],
    processing: [
      '텍스트 정규화',
      '세그먼트 분할',
      '토큰화 처리',
      '전처리 완료'
    ],
    analyzing: [
      'AI 모델 로딩',
      '확률 계산',
      '신뢰도 분석',
      '한국어 메트릭 계산',
      '분석 완료'
    ],
    'generating-report': [
      '결과 정리',
      '시각화 준비',
      '보고서 생성',
      '최종 검토'
    ]
  };

  return steps[status as keyof typeof steps] || [currentStep];
};

export function AnalysisProgress({ progress, className }: AnalysisProgressProps) {
  const config = statusConfig[progress.status];
  const Icon = config.icon;
  const isAnimated = ['pending', 'processing', 'analyzing'].includes(progress.status);

  // 예상 완료 시간 계산
  const estimatedCompletion = useMemo(() => {
    if (!progress.estimatedTimeRemaining) return null;

    const now = new Date();
    const completionTime = new Date(now.getTime() + progress.estimatedTimeRemaining * 1000);
    return completionTime.toLocaleTimeString('ko-KR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  }, [progress.estimatedTimeRemaining]);

  // 단계별 세부 정보
  const stepDetails = getStepDetails(progress.status, progress.currentStep);
  const currentStepIndex = stepDetails.findIndex(step =>
    step.toLowerCase().includes(progress.currentStep.toLowerCase())
  );

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.3 }}
      className={cn(
        'max-w-md mx-auto p-6 rounded-lg border shadow-sm',
        config.bgColor,
        className
      )}
    >
      {/* 메인 상태 표시 */}
      <div className="text-center mb-6">
        <motion.div
          className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-white shadow-sm mb-4"
          animate={isAnimated ? {
            rotate: progress.status === 'processing' ? 360 : 0,
            scale: [1, 1.05, 1]
          } : {}}
          transition={isAnimated ? {
            rotate: { duration: 2, repeat: Infinity, ease: 'linear' },
            scale: { duration: 1.5, repeat: Infinity }
          } : {}}
        >
          <Icon className={cn('w-8 h-8', config.color)} />
        </motion.div>

        <h3 className="text-lg font-semibold text-gray-900 mb-1">
          {config.label}
        </h3>
        <p className="text-sm text-gray-600 mb-4">
          {config.description}
        </p>

        {/* 현재 단계 */}
        <div className="bg-white rounded-md px-3 py-2 text-sm font-medium text-gray-700">
          {progress.currentStep}
        </div>
      </div>

      {/* 프로그레스 바 */}
      <div className="mb-6">
        <div className="flex justify-between text-sm text-gray-600 mb-2">
          <span>진행률</span>
          <span>{Math.round(progress.progress)}%</span>
        </div>
        <Progress
          value={progress.progress}
          className="h-3"
          animated={true}
        />
      </div>

      {/* 단계별 세부 진행 */}
      {stepDetails.length > 1 && (
        <div className="mb-6">
          <h4 className="text-sm font-medium text-gray-700 mb-3">단계별 진행</h4>
          <div className="space-y-2">
            {stepDetails.map((step, index) => (
              <motion.div
                key={step}
                initial={{ opacity: 0.5 }}
                animate={{
                  opacity: index <= currentStepIndex ? 1 : 0.5,
                  x: index === currentStepIndex ? [0, 2, 0] : 0
                }}
                transition={{
                  x: { duration: 1, repeat: Infinity, ease: 'easeInOut' }
                }}
                className="flex items-center gap-2 text-sm"
              >
                <div className={cn(
                  'w-2 h-2 rounded-full transition-colors',
                  index < currentStepIndex ? 'bg-green-500' :
                  index === currentStepIndex ? 'bg-blue-500' : 'bg-gray-300'
                )} />
                <span className={cn(
                  index <= currentStepIndex ? 'text-gray-900' : 'text-gray-500'
                )}>
                  {step}
                </span>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* 예상 완료 시간 */}
      {progress.estimatedTimeRemaining && progress.estimatedTimeRemaining > 0 && (
        <div className="flex items-center justify-center gap-2 text-sm text-gray-600">
          <Clock className="w-4 h-4" />
          <span>
            예상 완료: {estimatedCompletion}
            ({formatTime(progress.estimatedTimeRemaining)} 남음)
          </span>
        </div>
      )}

      {/* 에러 상태 */}
      {progress.status === 'error' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 p-3 bg-red-50 border border-red-200 rounded-md"
        >
          <div className="flex items-center gap-2 text-red-700">
            <AlertTriangle className="w-4 h-4" />
            <span className="text-sm font-medium">분석 중 오류가 발생했습니다</span>
          </div>
          <p className="text-sm text-red-600 mt-1">
            잠시 후 다시 시도해주세요. 문제가 계속되면 고객지원팀에 문의하세요.
          </p>
        </motion.div>
      )}

      {/* 완료 상태 */}
      {progress.status === 'completed' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mt-4 p-3 bg-green-50 border border-green-200 rounded-md"
        >
          <div className="flex items-center gap-2 text-green-700">
            <CheckCircle className="w-4 h-4" />
            <span className="text-sm font-medium">분석이 완료되었습니다!</span>
          </div>
          <p className="text-sm text-green-600 mt-1">
            결과를 확인해보세요.
          </p>
        </motion.div>
      )}

      {/* 성능 팁 */}
      {['analyzing', 'generating-report'].includes(progress.status) && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 3 }} // 3초 후 표시
          className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-md"
        >
          <div className="flex items-start gap-2">
            <Zap className="w-4 h-4 text-blue-500 mt-0.5" />
            <div className="text-sm">
              <p className="text-blue-700 font-medium mb-1">💡 알고 계셨나요?</p>
              <p className="text-blue-600">
                Pro 모드는 더 정확한 분석을 위해 추가적인 검증 과정을 거칩니다.
                Lite 모드를 사용하면 더 빠른 분석이 가능합니다.
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}