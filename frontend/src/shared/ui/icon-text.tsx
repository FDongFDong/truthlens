/**
 * 재사용 가능한 아이콘+텍스트 조합 컴포넌트
 *
 * 의도: 아이콘과 텍스트 조합의 일관성 제공 및 중복 제거
 * 전제: Lucide React 아이콘 사용, exactOptionalPropertyTypes 호환
 * 한계: Lucide 아이콘만 지원, 복잡한 레이아웃은 별도 처리 필요
 * 대안: 더 복잡한 레이아웃이 필요한 경우 IconTextLayout 컴포넌트 확장
 */

import React from 'react';
import { type LucideIcon, Loader2, AlertTriangle, CheckCircle, Info } from 'lucide-react';
import { cn } from '../lib/utils';

export interface IconTextProps {
  /** Lucide 아이콘 컴포넌트 */
  icon: LucideIcon;
  /** 표시할 텍스트 */
  text: string;
  /** 아이콘 크기 클래스 (기본: w-4 h-4) */
  iconSize?: string;
  /** 아이콘과 텍스트 간격 (기본: gap-2) */
  gap?: string;
  /** 전체 컨테이너 CSS 클래스 */
  className?: string;
  /** 아이콘 색상 클래스 */
  iconColor?: string;
  /** 텍스트 색상 클래스 */
  textColor?: string;
  /** 클릭 핸들러 */
  onClick?: () => void;
  /** 비활성화 상태 */
  disabled?: boolean;
  /** 애니메이션 효과 (기본: none) */
  animation?: 'none' | 'spin' | 'pulse' | 'bounce';
}

/**
 * 일반적인 상태별 아이콘-텍스트 조합을 위한 프리셋
 */
export const IconTextPresets = {
  loading: {
    iconColor: 'text-blue-500',
    textColor: 'text-blue-700',
    animation: 'spin' as const,
  },
  success: {
    iconColor: 'text-green-500',
    textColor: 'text-green-700',
    animation: 'none' as const,
  },
  error: {
    iconColor: 'text-red-500',
    textColor: 'text-red-700',
    animation: 'none' as const,
  },
  warning: {
    iconColor: 'text-amber-500',
    textColor: 'text-amber-700',
    animation: 'none' as const,
  },
  info: {
    iconColor: 'text-blue-500',
    textColor: 'text-blue-700',
    animation: 'none' as const,
  },
} as const;

export const IconText = React.forwardRef<HTMLDivElement, IconTextProps>(
  ({
    icon: Icon,
    text,
    iconSize = 'w-4 h-4',
    gap = 'gap-2',
    className,
    iconColor = 'text-current',
    textColor = 'text-current',
    onClick,
    disabled = false,
    animation = 'none',
    ...props
  }, ref) => {
    const animationClasses = {
      none: '',
      spin: 'animate-spin',
      pulse: 'animate-pulse',
      bounce: 'animate-bounce',
    };

    const containerClasses = cn(
      'flex items-center',
      gap,
      onClick && 'cursor-pointer',
      onClick && !disabled && 'hover:opacity-80 transition-opacity',
      disabled && 'opacity-50 cursor-not-allowed',
      className
    );

    const iconClasses = cn(
      iconSize,
      iconColor,
      animationClasses[animation],
      'flex-shrink-0'
    );

    return (
      <div
        ref={ref}
        className={containerClasses}
        onClick={disabled ? undefined : onClick}
        {...props}
      >
        <Icon className={iconClasses} />
        <span className={cn('text-sm', textColor)}>
          {text}
        </span>
      </div>
    );
  }
);

IconText.displayName = 'IconText';

/**
 * 프리셋을 사용하는 간편 컴포넌트들
 */
export const LoadingIconText = ({ text, ...props }: Omit<IconTextProps, 'icon'> & { icon?: LucideIcon }) => {
  return (
    <IconText
      icon={props.icon || Loader2}
      text={text}
      {...IconTextPresets.loading}
      {...props}
    />
  );
};

export const ErrorIconText = ({ text, ...props }: Omit<IconTextProps, 'icon'> & { icon?: LucideIcon }) => {
  return (
    <IconText
      icon={props.icon || AlertTriangle}
      text={text}
      {...IconTextPresets.error}
      {...props}
    />
  );
};

export const SuccessIconText = ({ text, ...props }: Omit<IconTextProps, 'icon'> & { icon?: LucideIcon }) => {
  return (
    <IconText
      icon={props.icon || CheckCircle}
      text={text}
      {...IconTextPresets.success}
      {...props}
    />
  );
};

export const WarningIconText = ({ text, ...props }: Omit<IconTextProps, 'icon'> & { icon?: LucideIcon }) => {
  return (
    <IconText
      icon={props.icon || AlertTriangle}
      text={text}
      {...IconTextPresets.warning}
      {...props}
    />
  );
};