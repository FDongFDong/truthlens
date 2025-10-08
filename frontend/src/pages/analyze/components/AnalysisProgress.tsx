/**
 * 분석 진행률 컴포넌트
 * 분석 과정의 진행 상태를 시각적으로 표시
 */

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileSearch,
  Brain,
  Target,
  CheckCircle,
  Loader2,
  type LucideIcon
} from 'lucide-react';
import { Progress } from '../../../shared/ui/progress';

interface AnalysisProgressProps {
  mode: 'lite' | 'pro';
}

interface ProgressStep {
  id: string;
  label: string;
  description: string;
  icon: LucideIcon;
  duration: number; // 예상 소요 시간 (밀리초)
}

const liteSteps: ProgressStep[] = [
  {
    id: 'preprocessing',
    label: '텍스트 전처리',
    description: '한국어 텍스트 분석 준비 중',
    icon: FileSearch,
    duration: 300,
  },
  {
    id: 'ai-detection',
    label: 'AI 검출 분석',
    description: '인공지능 작성 확률 계산 중',
    icon: Brain,
    duration: 1200,
  },
  {
    id: 'results',
    label: '결과 생성',
    description: '분석 결과 정리 중',
    icon: CheckCircle,
    duration: 500,
  },
];

const proSteps: ProgressStep[] = [
  {
    id: 'preprocessing',
    label: '텍스트 전처리',
    description: '한국어 텍스트 상세 분석 준비',
    icon: FileSearch,
    duration: 500,
  },
  {
    id: 'ai-detection',
    label: 'AI 검출 분석',
    description: '고급 AI 모델로 정밀 분석',
    icon: Brain,
    duration: 2000,
  },
  {
    id: 'advanced-analysis',
    label: '고급 분석',
    description: '문체, 감정, 복잡도 분석',
    icon: Target,
    duration: 1500,
  },
  {
    id: 'suggestions',
    label: '개선 제안',
    description: '글쓰기 개선 제안 생성',
    icon: Target,
    duration: 800,
  },
  {
    id: 'results',
    label: '결과 생성',
    description: '상세 분석 결과 정리 완료',
    icon: CheckCircle,
    duration: 200,
  },
];

export const AnalysisProgress = ({ mode }: AnalysisProgressProps) => {
  const steps = mode === 'lite' ? liteSteps : proSteps;
  const totalDuration = steps.reduce((sum, step) => sum + step.duration, 0);

  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);

  useEffect(() => {
    const startTime = Date.now();
    let currentStepStartTime = startTime;
    let stepIndex = 0;

    const interval = setInterval(() => {
      const now = Date.now();
      const totalElapsed = now - startTime;
      const stepElapsed = now - currentStepStartTime;

      setElapsedTime(totalElapsed);

      // 현재 단계의 예상 시간을 초과했거나 다음 단계로 진행
      const currentStep = steps[stepIndex];
      if (stepIndex < steps.length - 1 && currentStep && stepElapsed >= currentStep.duration) {
        stepIndex++;
        setCurrentStepIndex(stepIndex);
        currentStepStartTime = now;
      }

      // 전체 진행률 계산
      let totalProgress = 0;
      for (let i = 0; i < stepIndex; i++) {
        const step = steps[i];
        if (step) {
          totalProgress += (step.duration / totalDuration) * 100;
        }
      }

      const currentStepForProgress = steps[stepIndex];
      if (stepIndex < steps.length && currentStepForProgress) {
        const currentStepProgress = Math.min(
          (stepElapsed / currentStepForProgress.duration) * 100,
          100
        );
        totalProgress += (currentStepProgress * currentStepForProgress.duration / totalDuration);
      }

      setProgress(Math.min(totalProgress, 100));

      // 모든 단계 완료 시 종료
      const lastStep = steps[steps.length - 1];
      if (stepIndex >= steps.length - 1 && lastStep && stepElapsed >= lastStep.duration) {
        setProgress(100);
        clearInterval(interval);
      }
    }, 50);

    return () => clearInterval(interval);
  }, [mode, steps, totalDuration]);

  const currentStep = steps[currentStepIndex];
  const CurrentIcon = currentStep?.icon || Loader2;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="bg-white rounded-xl border border-neutral-200 p-6 shadow-sm"
    >
      <div className="space-y-6">
        {/* 헤더 */}
        <div className="text-center">
          <h3 className="text-lg font-semibold text-neutral-900 mb-2">
            {mode === 'lite' ? 'Lite' : 'Pro'} 모드 분석 진행 중
          </h3>
          <p className="text-sm text-neutral-600">
            예상 소요 시간: {mode === 'lite' ? '~2초' : '~5초'}
            <span className="mx-2">•</span>
            경과 시간: {(elapsedTime / 1000).toFixed(1)}초
          </p>
        </div>

        {/* 진행률 바 */}
        <div className="space-y-2">
          <Progress value={progress} className="h-3" />
          <div className="flex justify-between text-xs text-neutral-500">
            <span>0%</span>
            <span>{Math.round(progress)}%</span>
            <span>100%</span>
          </div>
        </div>

        {/* 현재 단계 */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep?.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex items-center gap-4 p-4 bg-primary-50 rounded-lg border border-primary-200"
          >
            <div className="flex-shrink-0">
              <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                <CurrentIcon className="w-5 h-5 text-primary-600 animate-pulse" />
              </div>
            </div>

            <div className="flex-1 min-w-0">
              <h4 className="font-medium text-primary-900">
                {currentStep?.label}
              </h4>
              <p className="text-sm text-primary-700">
                {currentStep?.description}
              </p>
            </div>

            <div className="flex-shrink-0">
              <div className="w-6 h-6 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" />
            </div>
          </motion.div>
        </AnimatePresence>

        {/* 단계 리스트 */}
        <div className="space-y-2">
          {steps.map((step, index) => {
            const StepIcon = step.icon;
            const isCompleted = index < currentStepIndex;
            const isCurrent = index === currentStepIndex;
            const isUpcoming = index > currentStepIndex;

            return (
              <motion.div
                key={step.id}
                initial={{ opacity: 0.5 }}
                animate={{
                  opacity: isCompleted ? 1 : isCurrent ? 1 : 0.5,
                  scale: isCurrent ? 1.02 : 1,
                }}
                className={`
                  flex items-center gap-3 p-2 rounded-lg transition-all
                  ${isCurrent ? 'bg-primary-50' : ''}
                `}
              >
                <div className={`
                  flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center transition-all
                  ${
                    isCompleted
                      ? 'bg-green-500 text-white'
                      : isCurrent
                        ? 'bg-primary-500 text-white'
                        : 'bg-neutral-200 text-neutral-400'
                  }
                `}>
                  {isCompleted ? (
                    <CheckCircle className="w-4 h-4" />
                  ) : (
                    <StepIcon className="w-3 h-3" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className={`
                    text-sm font-medium transition-colors
                    ${
                      isCompleted
                        ? 'text-green-700'
                        : isCurrent
                          ? 'text-primary-700'
                          : 'text-neutral-500'
                    }
                  `}>
                    {step.label}
                  </div>
                </div>

                <div className="flex-shrink-0">
                  {isCompleted && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center"
                    >
                      <div className="w-2 h-2 bg-white rounded-full" />
                    </motion.div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
};