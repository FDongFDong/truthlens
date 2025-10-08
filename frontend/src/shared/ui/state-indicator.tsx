/**
 * StateIndicator 통합 상태 표시 컴포넌트
 *
 * 의도: 로딩/에러/성공 등 모든 상태 표시 로직을 통합하여 중복 제거
 * 전제: IconText 컴포넌트 기반으로 확장, Lucide React 아이콘 사용
 * 한계: Lucide 아이콘만 지원, 복잡한 커스텀 애니메이션은 별도 처리 필요
 * 대안: 더 복잡한 상태 표시가 필요한 경우 StateIndicatorAdvanced 컴포넌트 확장
 */

import React from 'react';
import {
  Loader2,
  AlertTriangle,
  CheckCircle,
  Info,
  AlertCircle,
  XCircle,
  Zap,
  type LucideIcon
} from 'lucide-react';
import { cn } from '../lib/utils';

/** 지원하는 상태 타입 */
export type StateType = 'loading' | 'error' | 'success' | 'warning' | 'info' | 'idle';

/** 크기 옵션 */
export type StateSize = 'sm' | 'md' | 'lg' | 'xl';

/** 레이아웃 방향 */
export type StateLayout = 'horizontal' | 'vertical' | 'centered';

/** 애니메이션 타입 */
export type StateAnimation = 'none' | 'spin' | 'pulse' | 'bounce' | 'fade-in' | 'slide-up';

export interface StateIndicatorProps {
  /** 상태 타입 */
  state: StateType;
  /** 표시할 메시지 */
  message: string;
  /** 크기 (기본: md) */
  size?: StateSize;
  /** 레이아웃 방향 (기본: horizontal) */
  layout?: StateLayout;
  /** 커스텀 아이콘 (기본 아이콘 대신 사용) */
  customIcon?: LucideIcon;
  /** 커스텀 색상 클래스 */
  customColor?: string;
  /** 배경 표시 여부 (기본: false) */
  showBackground?: boolean;
  /** 전체 컨테이너 CSS 클래스 */
  className?: string;
  /** 애니메이션 타입 (기본: 상태별 기본값) */
  animation?: StateAnimation;
  /** 클릭 핸들러 */
  onClick?: () => void;
  /** 비활성화 상태 */
  disabled?: boolean;
  /** 보조 액션 버튼 */
  action?: {
    label: string;
    onClick: () => void;
    variant?: 'primary' | 'secondary' | 'ghost';
  };
  /** 추가 설명 텍스트 */
  description?: string;
  /** 진행률 표시 (0-1, loading 상태에서만 사용) */
  progress?: number;
}

/** 상태별 기본 설정 */
const STATE_CONFIGS = {
  loading: {
    icon: Loader2,
    iconColor: 'text-blue-500 dark:text-blue-400',
    textColor: 'text-blue-700 dark:text-blue-300',
    bgColor: 'bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-800',
    animation: 'spin' as const,
  },
  success: {
    icon: CheckCircle,
    iconColor: 'text-green-500 dark:text-green-400',
    textColor: 'text-green-700 dark:text-green-300',
    bgColor: 'bg-green-50 dark:bg-green-950/50 border-green-200 dark:border-green-800',
    animation: 'fade-in' as const,
  },
  error: {
    icon: XCircle,
    iconColor: 'text-red-500 dark:text-red-400',
    textColor: 'text-red-700 dark:text-red-300',
    bgColor: 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800',
    animation: 'fade-in' as const,
  },
  warning: {
    icon: AlertTriangle,
    iconColor: 'text-amber-500 dark:text-amber-400',
    textColor: 'text-amber-700 dark:text-amber-300',
    bgColor: 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800',
    animation: 'pulse' as const,
  },
  info: {
    icon: Info,
    iconColor: 'text-blue-500 dark:text-blue-400',
    textColor: 'text-blue-700 dark:text-blue-300',
    bgColor: 'bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-800',
    animation: 'none' as const,
  },
  idle: {
    icon: AlertCircle,
    iconColor: 'text-gray-500 dark:text-gray-400',
    textColor: 'text-gray-700 dark:text-gray-300',
    bgColor: 'bg-gray-50 dark:bg-gray-950/50 border-gray-200 dark:border-gray-800',
    animation: 'none' as const,
  },
} as const;

/** 크기별 스타일 설정 */
const SIZE_CONFIGS = {
  sm: {
    iconSize: 'w-3 h-3',
    textSize: 'text-xs',
    padding: 'p-2',
    gap: 'gap-1.5',
    descriptionSize: 'text-xs',
  },
  md: {
    iconSize: 'w-4 h-4',
    textSize: 'text-sm',
    padding: 'p-3',
    gap: 'gap-2',
    descriptionSize: 'text-xs',
  },
  lg: {
    iconSize: 'w-5 h-5',
    textSize: 'text-base',
    padding: 'p-4',
    gap: 'gap-3',
    descriptionSize: 'text-sm',
  },
  xl: {
    iconSize: 'w-6 h-6',
    textSize: 'text-lg',
    padding: 'p-5',
    gap: 'gap-4',
    descriptionSize: 'text-base',
  },
} as const;

/** 애니메이션 클래스 매핑 */
const ANIMATION_CLASSES = {
  none: '',
  spin: 'animate-spin',
  pulse: 'animate-pulse',
  bounce: 'animate-bounce',
  'fade-in': 'animate-in fade-in-0 duration-300',
  'slide-up': 'animate-in slide-in-from-bottom-2 duration-300',
} as const;

/** 레이아웃별 스타일 */
const LAYOUT_CONFIGS = {
  horizontal: 'flex-row items-center',
  vertical: 'flex-col items-center text-center',
  centered: 'flex-col items-center justify-center text-center min-h-[120px]',
} as const;

export const StateIndicator = React.forwardRef<HTMLDivElement, StateIndicatorProps>(
  ({
    state,
    message,
    size = 'md',
    layout = 'horizontal',
    customIcon,
    customColor,
    showBackground = false,
    className,
    animation,
    onClick,
    disabled = false,
    action,
    description,
    progress,
    ...props
  }, ref) => {
    const config = STATE_CONFIGS[state];
    const sizeConfig = SIZE_CONFIGS[size];

    // 사용할 아이콘과 애니메이션 결정
    const Icon = customIcon || config.icon;
    const activeAnimation = animation || config.animation;

    // 진행률 표시 (loading 상태에서만)
    const showProgress = state === 'loading' && typeof progress === 'number';

    // 컨테이너 클래스
    const containerClasses = cn(
      'flex transition-all duration-200',
      LAYOUT_CONFIGS[layout],
      sizeConfig.gap,
      showBackground && [
        'border rounded-lg',
        sizeConfig.padding,
        config.bgColor,
      ],
      onClick && 'cursor-pointer',
      onClick && !disabled && 'hover:opacity-80',
      disabled && 'opacity-50 cursor-not-allowed',
      className
    );

    // 아이콘 클래스
    const iconClasses = cn(
      sizeConfig.iconSize,
      customColor || config.iconColor,
      ANIMATION_CLASSES[activeAnimation],
      'flex-shrink-0'
    );

    // 텍스트 컬러
    const textColor = customColor || config.textColor;

    // 콘텐츠 영역 (메시지 + 설명)
    const contentArea = (
      <div className={cn(
        'flex flex-col',
        layout === 'horizontal' ? 'items-start' : 'items-center'
      )}>
        <span className={cn(
          sizeConfig.textSize,
          'font-medium',
          textColor
        )}>
          {message}
        </span>

        {description && (
          <span className={cn(
            sizeConfig.descriptionSize,
            'text-gray-600 dark:text-gray-400 mt-1'
          )}>
            {description}
          </span>
        )}

        {showProgress && (
          <div className="w-full mt-2">
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5">
              <div
                className="bg-blue-500 h-1.5 rounded-full transition-all duration-300"
                style={{ width: `${progress * 100}%` }}
                role="progressbar"
                aria-valuenow={progress * 100}
                aria-valuemin={0}
                aria-valuemax={100}
              />
            </div>
            <span className="text-xs text-gray-500 mt-1">
              {Math.round(progress * 100)}%
            </span>
          </div>
        )}
      </div>
    );

    return (
      <div
        ref={ref}
        className={containerClasses}
        onClick={disabled ? undefined : onClick}
        role={onClick ? 'button' : undefined}
        tabIndex={onClick && !disabled ? 0 : undefined}
        onKeyDown={onClick && !disabled ? (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClick();
          }
        } : undefined}
        aria-disabled={disabled}
        {...props}
      >
        <Icon className={iconClasses} aria-hidden="true" />

        {layout === 'horizontal' ? (
          <>
            {contentArea}
            {action && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  action.onClick();
                }}
                className={cn(
                  'ml-auto px-3 py-1 rounded text-sm font-medium transition-colors',
                  action.variant === 'primary' && 'bg-blue-600 text-white hover:bg-blue-700',
                  action.variant === 'secondary' && 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600',
                  (!action.variant || action.variant === 'ghost') && 'text-blue-600 hover:bg-blue-100 dark:text-blue-400 dark:hover:bg-blue-900/20'
                )}
              >
                {action.label}
              </button>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center gap-2">
            {contentArea}
            {action && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  action.onClick();
                }}
                className={cn(
                  'px-4 py-2 rounded text-sm font-medium transition-colors',
                  action.variant === 'primary' && 'bg-blue-600 text-white hover:bg-blue-700',
                  action.variant === 'secondary' && 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600',
                  (!action.variant || action.variant === 'ghost') && 'text-blue-600 hover:bg-blue-100 dark:text-blue-400 dark:hover:bg-blue-900/20'
                )}
              >
                {action.label}
              </button>
            )}
          </div>
        )}
      </div>
    );
  }
);

StateIndicator.displayName = 'StateIndicator';

/**
 * 자주 사용되는 상태별 편의 컴포넌트들
 */

interface QuickStateProps extends Omit<StateIndicatorProps, 'state'> {}

export const LoadingIndicator = React.forwardRef<HTMLDivElement, QuickStateProps>(
  (props, ref) => (
    <StateIndicator ref={ref} state="loading" {...props} />
  )
);
LoadingIndicator.displayName = 'LoadingIndicator';

export const ErrorIndicator = React.forwardRef<HTMLDivElement, QuickStateProps>(
  (props, ref) => (
    <StateIndicator ref={ref} state="error" {...props} />
  )
);
ErrorIndicator.displayName = 'ErrorIndicator';

export const SuccessIndicator = React.forwardRef<HTMLDivElement, QuickStateProps>(
  (props, ref) => (
    <StateIndicator ref={ref} state="success" {...props} />
  )
);
SuccessIndicator.displayName = 'SuccessIndicator';

export const WarningIndicator = React.forwardRef<HTMLDivElement, QuickStateProps>(
  (props, ref) => (
    <StateIndicator ref={ref} state="warning" {...props} />
  )
);
WarningIndicator.displayName = 'WarningIndicator';

export const InfoIndicator = React.forwardRef<HTMLDivElement, QuickStateProps>(
  (props, ref) => (
    <StateIndicator ref={ref} state="info" {...props} />
  )
);
InfoIndicator.displayName = 'InfoIndicator';

/**
 * 조건부 상태 표시 컴포넌트
 * 조건에 따라 다른 상태를 표시하는 스마트 컴포넌트
 */
interface ConditionalStateIndicatorProps extends Omit<StateIndicatorProps, 'state' | 'message'> {
  /** 로딩 상태 */
  isLoading?: boolean;
  /** 에러 상태 및 메시지 */
  error?: string | Error | null;
  /** 성공 상태 및 메시지 */
  success?: string | null;
  /** 경고 상태 및 메시지 */
  warning?: string | null;
  /** 기본 메시지 (모든 상태가 false일 때) */
  defaultMessage?: string;
  /** 기본 상태 (모든 상태가 false일 때) */
  defaultState?: StateType;
}

export const ConditionalStateIndicator = React.forwardRef<HTMLDivElement, ConditionalStateIndicatorProps>(
  ({
    isLoading,
    error,
    success,
    warning,
    defaultMessage = '준비됨',
    defaultState = 'idle',
    ...props
  }, ref) => {
    // 우선순위: loading > error > warning > success > default
    if (isLoading) {
      return (
        <StateIndicator
          ref={ref}
          state="loading"
          message="처리 중..."
          {...props}
        />
      );
    }

    if (error) {
      const message = error instanceof Error ? error.message : error;
      return (
        <StateIndicator
          ref={ref}
          state="error"
          message={message}
          {...props}
        />
      );
    }

    if (warning) {
      return (
        <StateIndicator
          ref={ref}
          state="warning"
          message={warning}
          {...props}
        />
      );
    }

    if (success) {
      return (
        <StateIndicator
          ref={ref}
          state="success"
          message={success}
          {...props}
        />
      );
    }

    return (
      <StateIndicator
        ref={ref}
        state={defaultState}
        message={defaultMessage}
        {...props}
      />
    );
  }
);

ConditionalStateIndicator.displayName = 'ConditionalStateIndicator';

/**
 * 사용 예시:
 *
 * // 기본 사용법
 * <StateIndicator state="loading" message="분석 중..." />
 * <StateIndicator state="error" message="분석 실패" showBackground />
 * <StateIndicator state="success" message="분석 완료" layout="vertical" />
 *
 * // 진행률과 함께
 * <StateIndicator
 *   state="loading"
 *   message="파일 업로드 중..."
 *   progress={0.65}
 *   showBackground
 * />
 *
 * // 액션 버튼과 함께
 * <StateIndicator
 *   state="error"
 *   message="서버 연결 실패"
 *   description="네트워크 연결을 확인해주세요"
 *   showBackground
 *   action={{
 *     label: "다시 시도",
 *     onClick: () => refetch(),
 *     variant: "primary"
 *   }}
 * />
 *
 * // 조건부 상태 표시
 * <ConditionalStateIndicator
 *   isLoading={isAnalyzing}
 *   error={analysisError}
 *   success={analysisResult ? "분석 완료" : null}
 *   showBackground
 * />
 *
 * // 편의 컴포넌트
 * <LoadingIndicator message="데이터 로딩 중..." size="lg" />
 * <ErrorIndicator message="오류가 발생했습니다" showBackground />
 */