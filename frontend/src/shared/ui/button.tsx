/**
 * 재사용 가능한 Button 컴포넌트
 *
 * 의도: 일관된 버튼 스타일링과 접근성 제공
 * 전제: Radix UI Slot과 class-variance-authority 사용
 * 한계: 복잡한 커스텀 버튼은 별도 구현 필요
 * 대안: Radix UI Button 패키지 사용 시 더 많은 기능 제공
 */

import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { type VariantProps } from 'class-variance-authority';
import { cn } from '../lib/utils';
import { buttonVariants } from './button-variants';

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);

Button.displayName = "Button";

// Note: buttonVariants는 './button-variants'에서 직접 import 하세요
// Fast Refresh 호환성을 위해 컴포넌트와 함께 export하지 않습니다