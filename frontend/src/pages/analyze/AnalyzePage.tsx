/**
 * 텍스트 분석 페이지 컴포넌트
 * 사용자가 텍스트를 입력하고 AI 검출을 수행하는 메인 페이지
 */

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from '@tanstack/react-router';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Zap,
  Clock,
  Target,
  Send,
  AlertCircle,
  Info,
  Sparkles,
  Copy,
  CheckCircle
} from 'lucide-react';

import { Button } from '../../shared/ui/button';
import { Textarea } from '../../shared/ui/textarea';
import { useAnalyzeText, useLoadingState } from '../../shared/api/hooks';
import { AnalysisRequest } from '../../shared/api/client';
import { AnalysisProgress } from './components/AnalysisProgress';
import { cleanText, hasHiddenCharacters, copyToClipboard } from '../../shared/utils/textCleaner';

// 폼 스키마
const analyzeFormSchema = z.object({
  text: z.string()
    .min(10, '최소 10자 이상 입력해주세요')
    .max(8000, '최대 8,000자까지 입력 가능합니다'),
  mode: z.enum(['lite', 'pro'])
});

type AnalyzeFormData = z.infer<typeof analyzeFormSchema>;

const modes = [
  {
    value: 'lite' as const,
    name: 'Lite 모드',
    description: '빠른 기본 분석',
    time: '~2초',
    features: ['AI 작성 확률', '기본 메트릭'],
    icon: Zap,
    color: 'primary',
  },
  {
    value: 'pro' as const,
    name: 'Pro 모드',
    description: '상세한 고급 분석',
    time: '~5초',
    features: ['AI 작성 확률', '상세 메트릭', '개선 제안', '문체 분석'],
    icon: Target,
    color: 'secondary',
  },
];

export const AnalyzePage = () => {
  const navigate = useNavigate();
  const analyzeTextMutation = useAnalyzeText();
  const loadingState = useLoadingState();

  const [selectedMode, setSelectedMode] = useState<'lite' | 'pro'>('lite');
  const [isCleaningText, setIsCleaningText] = useState(false);
  const [lastCleanResult, setLastCleanResult] = useState<{ copied: boolean; message: string } | null>(null);

  const form = useForm<AnalyzeFormData>({
    resolver: zodResolver(analyzeFormSchema),
    defaultValues: {
      text: '',
      mode: 'lite',
    },
  });

  const watchedText = form.watch('text');
  const textLength = watchedText.length;
  const wordCount = watchedText.trim().split(/\s+/).filter(Boolean).length;
  const hasHiddenChars = hasHiddenCharacters(watchedText);

  const onSubmit = async (data: AnalyzeFormData) => {
    console.log('🎯 onSubmit 호출됨:', data);
    try {
      // 분석 요청 전 텍스트 자동 정리 (보이지 않는 문자 제거)
      const cleanResult = cleanText(data.text);
      const cleanedText = cleanResult.cleanedText;

      // 정리된 텍스트가 원본과 다르면 폼 업데이트
      if (cleanResult.removedCharacters > 0) {
        console.log(`🧹 텍스트 자동 정리: ${cleanResult.removedCharacters}개 문자 제거됨`);
        form.setValue('text', cleanedText);
      }

      const request: AnalysisRequest = {
        text: cleanedText, // 정리된 텍스트 사용
        mode: data.mode,
      };

      console.log('📡 API 요청 시작:', request);
      const result = await analyzeTextMutation.mutateAsync(request);
      console.log('✅ API 응답 받음:', result);

      // 결과 페이지로 네비게이션
      navigate({
        to: '/results/$textHash',
        params: { textHash: result.textHash },
        search: { mode: data.mode },
      });
    } catch (error) {
      console.error('❌ 분석 에러:', error);
    }
  };

  // 강제 제출 핸들러 (네이티브 폼 제출 방지 및 React Hook Form 제출 강제)
  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    console.log('🚀 폼 제출 이벤트 발생');
    event.preventDefault(); // 네이티브 폼 제출 방지

    // React Hook Form 검증 및 제출 강제 실행
    form.handleSubmit(onSubmit, (errors) => {
      console.log('❌ 폼 검증 실패:', errors);
    })(event);
  };

  // 텍스트 정리 핸들러
  const handleCleanText = async () => {
    const currentText = form.getValues('text');
    if (!currentText.trim()) {
      return;
    }

    setIsCleaningText(true);
    setLastCleanResult(null);

    try {
      const cleanResult = cleanText(currentText);

      if (cleanResult.removedCharacters === 0) {
        setLastCleanResult({
          copied: false,
          message: '이미 깨끗한 텍스트입니다. 보이지 않는 문자가 발견되지 않았어요.'
        });
      } else {
        // 정리된 텍스트를 폼에 적용
        form.setValue('text', cleanResult.cleanedText);

        // 클립보드에 복사 시도
        const copySuccess = await copyToClipboard(cleanResult.cleanedText);

        const removedTypesText = cleanResult.removedTypes.length > 0
          ? ` (${cleanResult.removedTypes.join(', ')})`
          : '';

        setLastCleanResult({
          copied: copySuccess,
          message: `${cleanResult.removedCharacters}개 문자 정리됨${removedTypesText}${copySuccess ? ' • 클립보드에 복사됨' : ''}`
        });
      }
    } catch (error) {
      console.error('텍스트 정리 중 오류:', error);
      setLastCleanResult({
        copied: false,
        message: '텍스트 정리 중 오류가 발생했습니다.'
      });
    } finally {
      setIsCleaningText(false);
      // 3초 후 메시지 숨김
      setTimeout(() => setLastCleanResult(null), 3000);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* 헤더 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <h1 className="text-3xl md:text-4xl font-bold text-neutral-900 mb-4">
          AI 텍스트 분석
        </h1>
        <p className="text-lg text-neutral-600 break-keep">
          아래에 분석하고 싶은 한국어 텍스트를 입력해주세요
        </p>
      </motion.div>

      {/* 분석 중일 때 프로그레스 표시 */}
      <AnimatePresence>
        {loadingState.isAnalyzing && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <AnalysisProgress mode={selectedMode} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* 분석 모드 선택 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="space-y-4"
      >
        <h2 className="text-xl font-semibold text-neutral-900">
          분석 모드 선택
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {modes.map((mode) => {
            const Icon = mode.icon;
            const isSelected = selectedMode === mode.value;

            return (
              <motion.button
                key={mode.value}
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  setSelectedMode(mode.value);
                  form.setValue('mode', mode.value);
                }}
                className={`
                  relative p-6 rounded-xl border-2 transition-all text-left
                  ${isSelected
                    ? 'border-primary-500 bg-primary-50 shadow-md'
                    : 'border-neutral-200 bg-white hover:border-neutral-300 hover:shadow-sm'
                  }
                `}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`
                      inline-flex items-center justify-center w-12 h-12 rounded-lg
                      ${isSelected ? 'bg-primary-100' : 'bg-neutral-100'}
                    `}>
                      <Icon className={`w-6 h-6 ${
                        isSelected ? 'text-primary-600' : 'text-neutral-600'
                      }`} />
                    </div>
                    <div>
                      <h3 className={`font-semibold ${
                        isSelected ? 'text-primary-900' : 'text-neutral-900'
                      }`}>
                        {mode.name}
                      </h3>
                      <p className="text-sm text-neutral-600">{mode.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 text-sm text-neutral-500">
                    <Clock className="w-4 h-4" />
                    {mode.time}
                  </div>
                </div>

                <div className="space-y-1">
                  {mode.features.map((feature) => (
                    <div key={feature} className="flex items-center gap-2 text-sm text-neutral-600">
                      <div className="w-1.5 h-1.5 bg-primary-500 rounded-full" />
                      {feature}
                    </div>
                  ))}
                </div>

                {isSelected && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute top-4 right-4 w-6 h-6 bg-primary-500 rounded-full flex items-center justify-center"
                  >
                    <div className="w-2 h-2 bg-white rounded-full" />
                  </motion.div>
                )}
              </motion.button>
            );
          })}
        </div>
      </motion.div>

      {/* 텍스트 입력 폼 */}
      <motion.form
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        onSubmit={handleFormSubmit}
        className="bg-white rounded-xl p-6 shadow-sm border border-neutral-200 space-y-6"
      >
        <div className="space-y-2">
          <label className="text-lg font-semibold text-neutral-900">
            분석할 텍스트
          </label>
          <p className="text-sm text-neutral-600">
            한국어 텍스트를 입력하시면 AI 작성 확률과 개선 제안을 제공합니다.
          </p>
        </div>

        <div className="space-y-2">
          <Textarea
            {...form.register('text')}
            placeholder="여기에 분석하고 싶은 텍스트를 입력해주세요..."
            className="min-h-[200px] resize-y overflow-y-auto"
            autoResize={false}
            disabled={loadingState.isAnalyzing}
          />

          {/* 텍스트 정보 및 정리 기능 */}
          <div className="space-y-3">
            <div className="flex justify-between items-center text-sm text-neutral-500">
              <div className="flex items-center gap-4">
                <span>글자 수: {textLength.toLocaleString()}</span>
                <span>단어 수: {wordCount.toLocaleString()}</span>
                {hasHiddenChars && (
                  <span className="text-orange-600 font-medium">
                    ⚠️ 보이지 않는 문자 포함됨
                  </span>
                )}
              </div>
              <div className={textLength > 45000 ? 'text-red-500' : ''}>
                {textLength}/50,000
              </div>
            </div>

            {/* 텍스트 정리 버튼 (숨겨진 문자가 있을 때만 표시) */}
            {hasHiddenChars && (
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCleanText}
                  disabled={isCleaningText || !watchedText.trim()}
                  className="text-orange-600 border-orange-200 hover:bg-orange-50"
                >
                  {isCleaningText ? (
                    <>
                      <div className="w-3 h-3 border border-orange-600 border-t-transparent rounded-full animate-spin mr-2" />
                      정리 중...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />
                      텍스트 정리
                    </>
                  )}
                </Button>

                {lastCleanResult && (
                  <div className={`flex items-center gap-2 text-sm ${
                    lastCleanResult.copied ? 'text-green-600' : 'text-blue-600'
                  }`}>
                    {lastCleanResult.copied ? (
                      <CheckCircle className="w-4 h-4" />
                    ) : (
                      <Info className="w-4 h-4" />
                    )}
                    <span>{lastCleanResult.message}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {form.formState.errors.text && (
            <div className="flex items-center gap-2 text-sm text-red-600">
              <AlertCircle className="w-4 h-4" />
              {form.formState.errors.text.message}
            </div>
          )}
        </div>

        {/* 제출 버튼 */}
        <div className="flex flex-col gap-4">
          <Button
            type="submit"
            size="lg"
            disabled={!form.formState.isValid || loadingState.isAnalyzing}
            className="w-full disabled:opacity-50"
          >
            {loadingState.isAnalyzing ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                {selectedMode === 'lite' ? 'Lite 분석 중...' : 'Pro 분석 중...'}
              </>
            ) : (
              <>
                <Send className="w-4 h-4 mr-2" />
                {selectedMode === 'lite' ? 'Lite 분석 시작' : 'Pro 분석 시작'}
              </>
            )}
          </Button>

          {/* 안내 메시지 */}
          <div className="bg-blue-50 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
              <div className="space-y-2 text-sm">
                <p className="text-blue-900 font-medium">
                  프라이버시 보호
                </p>
                <p className="text-blue-700 leading-relaxed break-keep">
                  입력하신 원본 텍스트는 서버에 저장되지 않으며,
                  분석 과정에서만 사용되고 SHA-256 해시만 보관됩니다.
                </p>
              </div>
            </div>
          </div>
        </div>
      </motion.form>
    </div>
  );
};

export default AnalyzePage;