/**
 * 분석 모드 선택 컴포넌트
 *
 * 의도: Lite/Pro 모드를 명확하게 구분하여 선택할 수 있는 UI
 * 전제: Radix UI와 framer-motion을 활용한 접근성과 애니메이션
 * 한계: 3개 이상 모드 확장 시 UI 재설계 필요
 * 대안: 드롭다운이나 탭 형태로도 구현 가능
 */

import { motion } from 'framer-motion';
import * as Tooltip from '@radix-ui/react-tooltip';
import { Zap, Settings, Info } from 'lucide-react';
import { cn } from '../lib/utils';
import type { AnalysisMode } from '../types';

interface ModeSelectorProps {
  mode: AnalysisMode;
  onModeChange: (mode: AnalysisMode) => void;
  disabled?: boolean;
  className?: string;
}

const modeConfig = {
  lite: {
    label: 'Lite 모드',
    description: '빠른 기본 분석 (≤2초)',
    icon: Zap,
    features: [
      'AI 작성 확률 분석',
      '기본 신뢰도 평가',
      '텍스트 세그먼트 분석',
      '한국어 기본 메트릭',
    ],
    color: 'from-blue-500 to-cyan-500',
    bgColor: 'bg-blue-50 hover:bg-blue-100 border-blue-200',
    selectedColor: 'bg-blue-100 border-blue-300',
    textColor: 'text-blue-700',
  },
  pro: {
    label: 'Pro 모드',
    description: '상세 분석 + 개선 제안 (≤5초)',
    icon: Settings,
    features: [
      'Lite 모드의 모든 기능',
      '문체 분석 및 일관성 검사',
      '가독성 점수 평가',
      '감정 분석',
      '구체적인 개선 제안',
      '고급 한국어 메트릭',
    ],
    color: 'from-purple-500 to-pink-500',
    bgColor: 'bg-purple-50 hover:bg-purple-100 border-purple-200',
    selectedColor: 'bg-purple-100 border-purple-300',
    textColor: 'text-purple-700',
  },
} as const;

export function ModeSelector({ mode, onModeChange, disabled, className }: ModeSelectorProps) {
  return (
    <div className={cn('grid grid-cols-1 md:grid-cols-2 gap-4', className)}>
      {(Object.keys(modeConfig) as AnalysisMode[]).map((modeKey) => {
        const config = modeConfig[modeKey];
        const Icon = config.icon;
        const isSelected = mode === modeKey;

        return (
          <Tooltip.Provider key={modeKey}>
            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                <motion.button
                  type="button"
                  disabled={disabled}
                  onClick={() => onModeChange(modeKey)}
                  className={cn(
                    'relative p-4 rounded-lg border-2 transition-all duration-200 text-left',
                    'focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500',
                    'disabled:opacity-50 disabled:cursor-not-allowed',
                    isSelected ? config.selectedColor : config.bgColor
                  )}
                  whileHover={!disabled ? { scale: 1.02 } : {}}
                  whileTap={!disabled ? { scale: 0.98 } : {}}
                >
                  {/* 선택 표시 */}
                  {isSelected && (
                    <motion.div
                      layoutId="mode-selector"
                      className="absolute inset-0 rounded-lg border-2 border-current opacity-20"
                      initial={false}
                      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                    />
                  )}

                  <div className="relative z-10">
                    {/* 헤더 */}
                    <div className="flex items-center gap-3 mb-3">
                      <div className={cn('p-2 rounded-md', isSelected ? 'bg-white/70' : 'bg-white/50')}>
                        <Icon className={cn('w-5 h-5', config.textColor)} />
                      </div>
                      <div>
                        <h3 className={cn('font-semibold text-base', config.textColor)}>
                          {config.label}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {config.description}
                        </p>
                      </div>
                    </div>

                    {/* 기능 목록 */}
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      {config.features.slice(0, 3).map((feature, index) => (
                        <li key={index} className="flex items-center gap-2">
                          <div className={cn('w-1.5 h-1.5 rounded-full', `bg-current opacity-60`)} />
                          {feature}
                        </li>
                      ))}
                      {config.features.length > 3 && (
                        <li className="text-xs text-muted-foreground/70">
                          +{config.features.length - 3}개 추가 기능
                        </li>
                      )}
                    </ul>

                    {/* 선택 표시 배지 */}
                    {isSelected && (
                      <motion.div
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="absolute top-2 right-2 bg-white rounded-full p-1.5 shadow-sm"
                      >
                        <div className={cn('w-2 h-2 rounded-full', config.color.replace('from-', 'bg-').split(' ')[0])} />
                      </motion.div>
                    )}
                  </div>
                </motion.button>
              </Tooltip.Trigger>

              <Tooltip.Portal>
                <Tooltip.Content
                  className="max-w-xs p-3 bg-gray-900 text-white text-sm rounded-md shadow-lg z-50"
                  sideOffset={5}
                >
                  <div className="space-y-2">
                    <p className="font-medium">{config.label}</p>
                    <p className="text-gray-300">{config.description}</p>
                    <div className="space-y-1">
                      <p className="text-xs text-gray-400">포함 기능:</p>
                      <ul className="text-xs text-gray-300 space-y-0.5">
                        {config.features.map((feature, index) => (
                          <li key={index} className="flex items-center gap-1">
                            <div className="w-1 h-1 bg-gray-400 rounded-full" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <Tooltip.Arrow className="fill-gray-900" />
                </Tooltip.Content>
              </Tooltip.Portal>
            </Tooltip.Root>
          </Tooltip.Provider>
        );
      })}
    </div>
  );
}