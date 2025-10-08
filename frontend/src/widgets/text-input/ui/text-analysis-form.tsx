/**
 * 메인 텍스트 분석 입력 폼 컴포넌트
 *
 * 의도: 사용자 텍스트 입력과 분석 모드 선택을 통합한 메인 인터페이스
 * 전제: React Hook Form, Zod 유효성 검사, 접근성 고려
 * 한계: 대용량 파일 업로드는 별도 컴포넌트 필요
 * 대안: 드래그 앤 드롭이나 파일 업로드로 확장 가능
 */

import { useState, useMemo, useCallback, memo, type ClipboardEvent } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, Send, AlertTriangle, Keyboard, Eye } from 'lucide-react';

import { Button } from '../../../shared/ui/button';
import { Textarea } from '../../../shared/ui/textarea';
import { ModeSelector } from '../../../shared/ui/mode-selector';
import { StateIndicator, ErrorIndicator } from '../../../shared/ui/state-indicator';
import { cn, hashText, isKoreanText } from '../../../shared/lib/utils';
import { useAnalysisStore, selectUISettings } from '../../../app/stores/analysis';
import type { AnalysisMode, AnalysisRequest } from '../../../shared/types';

// 폼 스키마 정의
const textAnalysisSchema = z.object({
  text: z
    .string()
    .min(10, '최소 10자 이상의 텍스트가 필요합니다')
    .max(10000, '최대 10,000자까지 분석 가능합니다')
    .refine((text) => text.trim().length > 0, '공백만으로는 분석할 수 없습니다'),
  mode: z.enum(['lite', 'pro'] as const, {
    required_error: '분석 모드를 선택해주세요',
  }),
});

type FormData = z.infer<typeof textAnalysisSchema>;

interface TextAnalysisFormProps {
  onSubmit: (data: AnalysisRequest) => void;
  isLoading?: boolean;
  className?: string;
}

const TextAnalysisFormComponent = ({ onSubmit, isLoading = false, className }: TextAnalysisFormProps) => {
  const [showWarnings, setShowWarnings] = useState(false);
  const [isHighContrast, setIsHighContrast] = useState(false);

  // Zustand 스토어에서 상태 가져오기
  const { selectedMode, setSelectedMode, isTextAnalyzed } = useAnalysisStore();
  const uiSettings = useAnalysisStore(selectUISettings);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isValid },
    reset,
  } = useForm<FormData>({
    resolver: zodResolver(textAnalysisSchema),
    defaultValues: {
      text: '',
      mode: selectedMode,
    },
    mode: 'onChange',
  });

  const watchText = watch('text');
  const watchMode = watch('mode');

  // 텍스트 특성 분석
  const textAnalysis = useMemo(() => {
    const text = watchText || '';
    const charCount = text.length;
    const wordCount = text.split(/\\s+/).filter(Boolean).length;
    const isKorean = isKoreanText(text);
    const hasRepeatedPatterns = /(.{3,})\\1{2,}/.test(text);
    const hasMixedLanguages = /[a-zA-Z]/.test(text) && /[ㄱ-ㅎ|ㅏ-ㅣ|가-힣]/.test(text);

    return {
      charCount,
      wordCount,
      isKorean,
      hasRepeatedPatterns,
      hasMixedLanguages,
      estimatedAnalysisTime: charCount < 100 ? 1 : charCount < 1000 ? 2 : watchMode === 'lite' ? 2 : 5,
    };
  }, [watchText, watchMode]);

  // 성능 최적화를 위한 메모이제이션된 콜백 함수들
  const handleFormSubmit = useCallback((data: FormData) => {
    // 안전한 데이터 접근
    const textValue = data?.text ?? '';
    const modeValue = data?.mode ?? 'lite';

    const analysisRequest: AnalysisRequest = {
      text: textValue.trim(),
      mode: modeValue,
    };

    // 스토어에 선택된 모드 저장
    setSelectedMode(modeValue);

    onSubmit(analysisRequest);
  }, [onSubmit, setSelectedMode]);

  const handlePaste = useCallback(async (e: ClipboardEvent) => {
    e.preventDefault();

    // 안전한 클립보드 데이터 접근
    const pastedText = e?.clipboardData?.getData('text') ?? '';

    // 자동 포맷팅: 불필요한 공백 정리
    const formattedText = pastedText
      .replace(/\r\n/g, '\n')  // Windows 줄바꿈 정리
      .replace(/\n{3,}/g, '\n\n')  // 과도한 줄바꿈 정리
      .replace(/[ \t]+/g, ' ')  // 연속 공백 정리
      .trim();

    setValue('text', formattedText, { shouldValidate: true });

    // 접근성: 붙여넣기 완료 알림
    if (formattedText.length > 0) {
      // 스크린 리더를 위한 라이브 리전 업데이트
      const announcement = `${formattedText.length}자의 텍스트가 붙여넣기되었습니다.`;
      announceToScreenReader(announcement);
    }
  }, [setValue]);

  const clearForm = useCallback(() => {
    reset();
    setShowWarnings(false);
    announceToScreenReader('폼이 초기화되었습니다.');
  }, [reset]);

  const toggleHighContrast = useCallback(() => {
    setIsHighContrast(prev => !prev);
    announceToScreenReader(isHighContrast ? '일반 대비로 변경' : '고대비 모드로 변경');
  }, [isHighContrast]);

  const handleModeChange = useCallback((mode: AnalysisMode) => {
    setValue('mode', mode);
    setSelectedMode(mode);
    announceToScreenReader(`${mode === 'lite' ? '빠른' : '상세'} 분석 모드로 변경되었습니다.`);
  }, [setValue, setSelectedMode]);

  // 키보드 네비게이션 지원
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    // Ctrl/Cmd + Enter로 폼 제출
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (isValid && !isLoading) {
        handleSubmit(handleFormSubmit)();
      }
    }

    // ESC로 폼 초기화
    if (e.key === 'Escape') {
      e.preventDefault();
      clearForm();
    }
  }, [isValid, isLoading, handleSubmit, handleFormSubmit, clearForm]);

  // 중복 분석 체크
  const currentTextHash = useMemo(() => {
    return watchText ? hashText(watchText.trim()) : '';
  }, [watchText]);

  const isDuplicate = useMemo(() => {
    return currentTextHash && isTextAnalyzed(currentTextHash, watchMode);
  }, [currentTextHash, watchMode, isTextAnalyzed]);

  return (
    <motion.form
      onSubmit={handleSubmit(handleFormSubmit)}
      onKeyDown={handleKeyDown}
      className={cn(
        'space-y-6',
        isHighContrast && 'high-contrast',
        className
      )}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      role="form"
      aria-label="텍스트 분석 입력 폼"
    >
      {/* 접근성: 라이브 리전 */}
      <div
        id="form-announcements"
        className="sr-only"
        aria-live="polite"
        aria-atomic="true"
      />

      {/* 접근성 도구 모음 */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={toggleHighContrast}
            aria-label={isHighContrast ? '일반 대비로 변경' : '고대비 모드로 변경'}
            className="text-xs"
          >
            <Eye className="w-3 h-3 mr-1" />
            {isHighContrast ? '일반' : '고대비'}
          </Button>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Keyboard className="w-3 h-3" />
          <span>Ctrl+Enter: 분석, ESC: 초기화</span>
        </div>
      </div>
      {/* 텍스트 입력 영역 */}
      <div className="space-y-2">
        <label htmlFor="text-input" className="block text-sm font-medium">
          분석할 텍스트 입력
          <span className="text-muted-foreground ml-1">
            ({(textAnalysis?.charCount ?? 0).toLocaleString()}/10,000자)
          </span>
          {isDuplicate && (
            <span className="ml-2 text-xs text-amber-600 font-medium">
              ⚠️ 이미 분석된 텍스트입니다
            </span>
          )}
        </label>

        <div className="relative">
          <Textarea
            {...register('text')}
            id="text-input"
            placeholder="분석하고 싶은 텍스트를 입력하거나 붙여넣기하세요...\n\n예시:\n- 학술 논문이나 보고서\n- 블로그 포스트나 기사\n- 이메일이나 메시지\n- 창작 글이나 에세이"
            autoResize={false}
            className={cn(
              'min-h-[200px] resize-y overflow-y-auto',
              errors?.text && 'border-red-500 focus-visible:ring-red-500',
              isHighContrast && 'border-2 border-black dark:border-white'
            )}
            maxLength={10000}
            onPaste={handlePaste}
            disabled={isLoading}
            autoFocus
            aria-describedby="text-input-description text-input-error"
            aria-invalid={!!errors?.text}
            spellCheck="true"
            lang="ko"
            dir="auto"
          />

          {/* 텍스트 입력 필드 설명 (접근성) */}
          <div id="text-input-description" className="sr-only">
            최소 10자 이상, 최대 10,000자까지 입력 가능합니다.
            Ctrl+Enter로 분석을 시작할 수 있습니다.
          </div>

          {/* 텍스트 분석 인사이트 */}
          <AnimatePresence>
            {(textAnalysis?.charCount ?? 0) > 50 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm rounded-lg p-2 shadow-sm border"
              >
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    <span>{textAnalysis?.wordCount ?? 0}단어</span>
                  </div>
                  {textAnalysis?.isKorean && (
                    <div className="flex items-center gap-1">
                      <span>🇰🇷</span>
                      <span>한국어</span>
                    </div>
                  )}
                  <span>~{textAnalysis?.estimatedAnalysisTime ?? 0}초</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* 에러 메시지 */}
        <AnimatePresence>
          {errors?.text && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
            >
              <ErrorIndicator
                message={errors?.text?.message || '입력 오류'}
                size="sm"
                layout="horizontal"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* 경고 메시지 */}
        <AnimatePresence>
          {((textAnalysis?.hasRepeatedPatterns ?? false) || (textAnalysis?.hasMixedLanguages ?? false)) && showWarnings && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
            >
              <StateIndicator
                state="warning"
                message="분석 정확도에 영향을 줄 수 있는 요소가 감지되었습니다"
                description={[
                  (textAnalysis?.hasRepeatedPatterns ?? false) && '반복되는 패턴이나 구문이 있습니다',
                  (textAnalysis?.hasMixedLanguages ?? false) && '여러 언어가 섞여 있습니다 (한국어 분석에 최적화됨)'
                ].filter(Boolean).join(' • ')}
                showBackground
                size="md"
                layout="horizontal"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 분석 모드 선택 */}
      <div className="space-y-3">
        <label className="block text-sm font-medium" id="mode-selector-label">
          분석 모드 선택
        </label>
        <ModeSelector
          mode={watchMode}
          onModeChange={handleModeChange}
          disabled={isLoading}
          aria-labelledby="mode-selector-label"
        />
      </div>

      {/* 제출 버튼 영역 */}
      <div className="flex items-center justify-between pt-4 border-t">
        <div className="flex items-center gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={clearForm}
            disabled={isLoading || !watchText}
            className="text-sm"
          >
            초기화
          </Button>

          {(textAnalysis?.charCount ?? 0) > 50 && !showWarnings && ((textAnalysis?.hasRepeatedPatterns ?? false) || (textAnalysis?.hasMixedLanguages ?? false)) && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowWarnings(true)}
              className="text-amber-600 hover:text-amber-700"
            >
              <AlertTriangle className="w-4 h-4 mr-1" />
              경고 확인
            </Button>
          )}
        </div>

        <Button
          type="submit"
          disabled={!isValid || isLoading || (textAnalysis?.charCount ?? 0) < 10}
          className="min-w-[120px] relative"
          size="lg"
          aria-describedby="submit-description"
        >
          <StateIndicator
            state={isLoading ? "loading" : "idle"}
            message={isLoading ? "분석 중..." : (watchMode === 'lite' ? '빠른 분석' : '상세 분석')}
            customIcon={isLoading ? Loader2 : Send}
            animation={isLoading ? "spin" : "none"}
            size="sm"
            layout="horizontal"
            className="text-white"
          />
        </Button>

        {/* 제출 버튼 설명 (접근성) */}
        <div id="submit-description" className="sr-only">
          {!isValid
            ? '유효한 텍스트를 입력해주세요'
            : isLoading
            ? '분석이 진행 중입니다'
            : isDuplicate
            ? '이미 분석된 텍스트입니다'
            : `${watchMode === 'lite' ? '빠른' : '상세'} 분석을 시작합니다`
          }
        </div>
      </div>

      {/* 분석 예상 시간 */}
      {isValid && (textAnalysis?.charCount ?? 0) >= 10 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-sm text-muted-foreground text-center pt-2"
        >
          예상 분석 시간: 약 {textAnalysis?.estimatedAnalysisTime ?? 0}초 •
          <span className="ml-1">
            {watchMode === 'lite' ? '기본 분석' : '상세 분석 + 개선 제안'}
          </span>
        </motion.div>
      )}
    </motion.form>
  );
};

// 스크린 리더 알림 함수
function announceToScreenReader(message: string) {
  if (typeof document === 'undefined') return;

  const announcement = document.getElementById('form-announcements');
  if (announcement) {
    announcement.textContent = message;
    // 잠시 후 내용을 지워서 동일한 메시지도 다시 읽히도록 함
    setTimeout(() => {
      announcement.textContent = '';
    }, 1000);
  }
}

// 성능 최적화를 위한 메모화
export const TextAnalysisForm = memo(TextAnalysisFormComponent);