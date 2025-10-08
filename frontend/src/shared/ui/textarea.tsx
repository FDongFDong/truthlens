/**
 * 재사용 가능한 Textarea 컴포넌트
 *
 * 의도: 대용량 텍스트 입력을 위한 최적화된 텍스트 영역
 * 전제: 한국어 텍스트 입력에 최적화, 접근성 고려
 * 한계: 고급 에디터 기능 없음 (하이라이팅, 마크다운 등)
 * 대안: Monaco Editor나 CodeMirror로 고급 기능 구현
 */

import {
  forwardRef,
  useState,
  useRef,
  useImperativeHandle,
  useEffect,
  type TextareaHTMLAttributes,
  type ChangeEvent
} from 'react';
import { cn } from '../lib/utils';

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  maxLength?: number;
  showCounter?: boolean;
  autoResize?: boolean;
}

const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, maxLength = 10000, showCounter = true, autoResize = true, ...props }, ref) => {
    const [currentLength, setCurrentLength] = useState(0);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    // ref를 합쳐서 처리
    useImperativeHandle(ref, () => textareaRef.current!);

    const handleChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
      const value = e.target.value;
      setCurrentLength(value.length);

      if (autoResize && textareaRef.current) {
        // 높이 자동 조정
        textareaRef.current.style.height = 'auto';
        textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
      }

      // 최대 길이 제한
      if (maxLength && value.length > maxLength) {
        e.target.value = value.slice(0, maxLength);
        setCurrentLength(maxLength);
      }

      props.onChange?.(e);
    };

    useEffect(() => {
      if (props.value || props.defaultValue) {
        const initialValue = (props.value || props.defaultValue) as string;
        setCurrentLength(initialValue.length);
      }
    }, [props.value, props.defaultValue]);

    return (
      <div className="relative">
        <textarea
          className={cn(
            "flex min-h-[120px] w-full rounded-md border border-input bg-background px-3 py-2 text-base shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm resize-none",
            autoResize && "overflow-hidden",
            className
          )}
          ref={textareaRef}
          maxLength={maxLength}
          onChange={handleChange}
          {...props}
        />
        {showCounter && (
          <div className="absolute bottom-2 right-3 text-xs text-muted-foreground">
            {currentLength.toLocaleString()}/{maxLength.toLocaleString()}
          </div>
        )}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';

export { Textarea };