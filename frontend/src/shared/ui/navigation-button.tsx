/**
 * 재사용 가능한 NavigationButton 컴포넌트
 *
 * 의도: 네비게이션 버튼 패턴 통합 및 중복 제거
 * 전제: Button, Link, IconText 컴포넌트 기반, asChild 패턴 활용
 * 한계: 표준 네비게이션 패턴만 지원, 복잡한 커스텀 로직은 별도 구현 필요
 * 대안: 고도화된 네비게이션이 필요한 경우 react-router NavLink 직접 사용
 */

import React from 'react';
import { Link } from '@tanstack/react-router';
import { type VariantProps } from 'class-variance-authority';
import {
  ArrowLeft,
  FileText,
  Home,
  RefreshCw,
  Share2,
  Download,
  PlayCircle,
  type LucideIcon,
} from 'lucide-react';
import { Button } from './button';
import { buttonVariants } from './button-variants';
import { IconText } from './icon-text';
import { cn } from '../lib/utils';

/**
 * 지원되는 네비게이션 타입과 기본 구성
 */
export type NavigationType =
  | 'analyze' // 분석 시작하기
  | 'home' // 홈으로 이동
  | 'back' // 뒤로가기
  | 'retry' // 다시 시도
  | 'refresh' // 새로고침
  | 'share' // 공유하기
  | 'download' // 다운로드
  | 'new-analyze' // 새로 분석하기
  | 'new-analysis' // 새 분석 (간단)
  | 'custom'; // 커스텀 구성

/**
 * 네비게이션 타입별 기본 구성
 */
const navigationPresets: Record<
  Exclude<NavigationType, 'custom'>,
  {
    icon: LucideIcon;
    text: string;
    to?: string;
    search?: Record<string, any>;
    variant?: VariantProps<typeof buttonVariants>['variant'];
    size?: VariantProps<typeof buttonVariants>['size'];
  }
> = {
  analyze: {
    icon: FileText,
    text: '분석 시작하기',
    to: '/analyze',
    search: { mode: 'lite' },
    variant: 'default',
    size: 'default',
  },
  'new-analyze': {
    icon: ArrowLeft,
    text: '새로 분석하기',
    to: '/analyze',
    search: { mode: 'lite' },
    variant: 'outline',
    size: 'sm',
  },
  home: {
    icon: Home,
    text: '홈으로',
    to: '/',
    variant: 'outline',
    size: 'default',
  },
  back: {
    icon: ArrowLeft,
    text: '이전 페이지',
    variant: 'ghost',
    size: 'sm',
  },
  retry: {
    icon: RefreshCw,
    text: '다시 시도',
    variant: 'default',
    size: 'default',
  },
  refresh: {
    icon: RefreshCw,
    text: '새로고침',
    variant: 'outline',
    size: 'sm',
  },
  'new-analysis': {
    icon: ArrowLeft,
    text: '새 분석',
    to: '/analyze',
    search: { mode: 'lite' },
    variant: 'ghost',
    size: 'sm',
  },
  share: {
    icon: Share2,
    text: '공유하기',
    variant: 'outline',
    size: 'sm',
  },
  download: {
    icon: Download,
    text: '다운로드',
    variant: 'outline',
    size: 'sm',
  },
};

export interface NavigationButtonProps {
  /** 네비게이션 타입 (프리셋 사용) 또는 'custom' */
  type: NavigationType;

  /** 커스텀 아이콘 (type='custom'이거나 기본값 오버라이드) */
  icon?: LucideIcon;

  /** 커스텀 텍스트 (type='custom'이거나 기본값 오버라이드) */
  text?: string;

  /** 커스텀 경로 (type='custom'이거나 기본값 오버라이드) */
  to?: string;

  /** 커스텀 검색 파라미터 */
  search?: Record<string, any>;

  /** 분석 모드 ('lite' | 'pro') - analyze 타입에서 자동 적용 */
  mode?: 'lite' | 'pro';

  /** Button 버전 스타일 */
  variant?: VariantProps<typeof buttonVariants>['variant'];

  /** Button 크기 */
  size?: VariantProps<typeof buttonVariants>['size'];

  /** 추가 CSS 클래스 */
  className?: string;

  /** 클릭 핸들러 (retry, refresh 등 비네비게이션 액션용) */
  onClick?: () => void;

  /** 비활성화 상태 */
  disabled?: boolean;

  /** 로딩 상태 (아이콘 스핀 효과) */
  loading?: boolean;

  /** IconText 스타일 사용 여부 (기본: false, Button 스타일 사용) */
  useIconText?: boolean;

  /** 아이콘 크기 (IconText 사용 시) */
  iconSize?: string;

  /** 아이콘-텍스트 간격 (IconText 사용 시) */
  gap?: string;
}

/**
 * NavigationButton 컴포넌트
 * Button + Link 통합, 네비게이션 타입별 프리셋 지원
 */
export const NavigationButton = React.forwardRef<
  HTMLButtonElement | HTMLAnchorElement,
  NavigationButtonProps
>(
  (
    {
      type,
      icon: customIcon,
      text: customText,
      to: customTo,
      search: customSearch,
      mode = 'lite',
      variant: customVariant,
      size: customSize,
      className,
      onClick,
      disabled = false,
      loading = false,
      useIconText = false,
      iconSize = 'w-4 h-4',
      gap = 'gap-2',
      ...props
    },
    ref
  ) => {
    // 프리셋 또는 커스텀 구성 결정
    const preset = type !== 'custom' ? navigationPresets[type] : null;

    const finalIcon = customIcon || preset?.icon || PlayCircle;
    const finalText = customText || preset?.text || '액션';
    const finalTo = customTo || preset?.to;
    const finalVariant = customVariant || preset?.variant || 'default';
    const finalSize = customSize || preset?.size || 'default';

    // 검색 파라미터 병합 (mode 포함)
    const finalSearch = {
      ...preset?.search,
      ...customSearch,
      ...(type === 'analyze' || type === 'new-analyze' ? { mode } : {}),
    };

    // 아이콘 애니메이션 (로딩 상태)
    const iconAnimation = loading ? 'spin' : 'none';

    // 특별한 스타일링 (기존 패턴 유지)
    const specialClassName = cn(
      type === 'analyze' &&
        'bg-primary text-primary-foreground hover:bg-primary/90',
      className
    );

    // IconText 컴포넌트 사용
    if (useIconText) {
      const iconTextElement = (
        <IconText
          icon={finalIcon}
          text={finalText}
          iconSize={iconSize}
          gap={gap}
          animation={iconAnimation}
          onClick={onClick}
          disabled={disabled}
          className={cn('cursor-pointer', specialClassName)}
        />
      );

      if (finalTo && !onClick) {
        return (
          <Link
            to={finalTo}
            search={finalSearch}
            className={cn(disabled && 'pointer-events-none')}
          >
            {iconTextElement}
          </Link>
        );
      }

      return iconTextElement;
    }

    // Button 컴포넌트 내용
    const IconComponent = finalIcon;
    const buttonContent = (
      <>
        <IconComponent className={cn(iconSize, loading && 'animate-spin')} />
        {finalText}
      </>
    );

    // 네비게이션이 있는 경우 (Link + Button 조합)
    if (finalTo && !onClick) {
      return (
        <Button
          asChild
          variant={finalVariant}
          size={finalSize}
          className={specialClassName}
          disabled={disabled}
          ref={ref as React.Ref<HTMLButtonElement>}
          {...props}
        >
          <Link
            to={finalTo}
            search={finalSearch}
            className='flex items-center gap-2'
          >
            {buttonContent}
          </Link>
        </Button>
      );
    }

    // 일반 Button (onClick 핸들러 있는 경우)
    return (
      <Button
        variant={finalVariant}
        size={finalSize}
        className={cn('flex items-center gap-2', specialClassName)}
        onClick={onClick}
        disabled={disabled || loading}
        ref={ref as React.Ref<HTMLButtonElement>}
        {...props}
      >
        {buttonContent}
      </Button>
    );
  }
);

NavigationButton.displayName = 'NavigationButton';

/**
 * 자주 사용되는 네비게이션 버튼들의 간편 컴포넌트
 */

export const AnalyzeButton = (props: Omit<NavigationButtonProps, 'type'>) => (
  <NavigationButton type='analyze' {...props} />
);

export const NewAnalyzeButton = (
  props: Omit<NavigationButtonProps, 'type'>
) => <NavigationButton type='new-analyze' {...props} />;

export const NewAnalysisButton = (
  props: Omit<NavigationButtonProps, 'type'>
) => <NavigationButton type='new-analysis' {...props} />;

export const BackButton = (props: Omit<NavigationButtonProps, 'type'>) => (
  <NavigationButton type='back' {...props} />
);

export const RetryButton = (props: Omit<NavigationButtonProps, 'type'>) => (
  <NavigationButton type='retry' {...props} />
);

export const ShareButton = (props: Omit<NavigationButtonProps, 'type'>) => (
  <NavigationButton type='share' {...props} />
);

export const DownloadButton = (props: Omit<NavigationButtonProps, 'type'>) => (
  <NavigationButton type='download' {...props} />
);

/**
 * 프리셋 스타일 확장 (TruthLens 디자인 시스템)
 */
export const NavigationButtonPresets = {
  primary: {
    variant: 'default' as const,
    className: 'bg-primary text-primary-foreground hover:bg-primary/90',
  },
  secondary: {
    variant: 'outline' as const,
    className: 'border-neutral-200 hover:bg-neutral-50',
  },
  ghost: {
    variant: 'ghost' as const,
    className: 'hover:bg-neutral-100',
  },
  danger: {
    variant: 'destructive' as const,
    className: 'bg-red-600 hover:bg-red-700 text-white',
  },
} as const;
