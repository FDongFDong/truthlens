/**
 * 분석 결과 페이지 컴포넌트
 * AI 검출 결과와 상세 분석 내용을 표시
 */

import { useParams, useSearch } from '@tanstack/react-router';
import { motion } from 'framer-motion';
import {
  Download,
  Share2,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Info,
  TrendingUp,
  FileText,
  Clock
} from 'lucide-react';

import { Button } from '../../shared/ui/button';
import { NewAnalyzeButton, AnalyzeButton } from '../../shared/ui/navigation-button';
import { StateIndicator } from '../../shared/ui/state-indicator';
import { useCachedAnalysis } from '../../shared/api/hooks';
import { AIDetectionResult } from './components/AIDetectionResult';
import { TextMetrics } from './components/TextMetrics';
import { ImprovementSuggestions } from './components/ImprovementSuggestions';
import { LoadingState } from './components/LoadingState';
import { ErrorState } from './components/ErrorState';

export const ResultsPage = () => {
  const { textHash } = useParams({ from: '/results/$textHash' });
  const { mode = 'lite' } = useSearch({ from: '/results/$textHash' });
  
  const { data: analysis, isLoading, error, refetch } = useCachedAnalysis(textHash, mode as 'lite' | 'pro');
  
  if (isLoading) {
    return <LoadingState />;
  }
  
  if (error || !analysis) {
    return (
      <ErrorState 
        error={error} 
        onRetry={() => refetch()}
        textHash={textHash}
      />
    );
  }
  
  const aiProbability = analysis?.aiProbability ?? 0; // 백엔드가 0-1 범위로 보냄
  const confidence = analysis?.confidence ?? 0;
  
  // AI 검출 결과에 따른 상태 분류
  const getDetectionStatus = () => {
    if (aiProbability < 0.3) {
      return {
        state: 'success' as const,
        label: '인간 작성',
        description: 'AI가 작성했을 가능성이 낮습니다',
        icon: CheckCircle,
      };
    } else if (aiProbability < 0.7) {
      return {
        state: 'warning' as const,
        label: '혼합 작성',
        description: 'AI와 인간이 함께 작성했을 가능성이 있습니다',
        icon: Info,
      };
    } else {
      return {
        state: 'error' as const,
        label: 'AI 작성',
        description: 'AI가 작성했을 가능성이 높습니다',
        icon: AlertTriangle,
      };
    }
  };

  const detectionStatus = getDetectionStatus();
  
  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* 헤더 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <NewAnalyzeButton mode="lite" variant="ghost" size="sm" />
          </div>
          
          <h1 className="text-2xl md:text-3xl font-bold text-neutral-900">
            분석 결과
          </h1>
          
          <div className="flex items-center gap-4 text-sm">
            <StateIndicator
              state="info"
              message={`처리 시간: ${analysis?.processingTimeMs || 0}ms`}
              customIcon={Clock}
              size="sm"
              layout="horizontal"
            />

            <StateIndicator
              state="info"
              message={`${mode.toUpperCase()} 모드`}
              customIcon={FileText}
              size="sm"
              layout="horizontal"
            />

            {analysis?.cached && (
              <StateIndicator
                state="info"
                message="캐시된 결과"
                customIcon={TrendingUp}
                customColor="text-blue-600"
                size="sm"
                layout="horizontal"
              />
            )}
          </div>
        </div>
        
        {/* 액션 버튼 */}
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm">
            <Share2 className="w-4 h-4 mr-2" />
            공유하기
          </Button>
          
          <Button variant="outline" size="sm">
            <Download className="w-4 h-4 mr-2" />
            보고서 다운로드
          </Button>
          
          <Button variant="outline" size="sm" onClick={() => refetch?.()}>
            <RefreshCw className="w-4 h-4 mr-2" />
            새로고침
          </Button>
        </div>
      </motion.div>
      
      {/* 메인 결과 카드 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <StateIndicator
          state={detectionStatus.state}
          message={detectionStatus.label}
          description={`${detectionStatus.description} • AI 작성 확률: ${(aiProbability * 100).toFixed(1)}% • 신뢰도: ${(confidence * 100).toFixed(1)}%`}
          customIcon={detectionStatus.icon}
          showBackground
          size="xl"
          layout="horizontal"
          className="rounded-xl border-2 p-6"
        />
      </motion.div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* 왼쪽: AI 검출 상세 결과 */}
        <div className="lg:col-span-2 space-y-6">
          {analysis && (
            <AIDetectionResult
              aiDetection={{
                probability: aiProbability,
                confidence: confidence,
                modelInfo: {
                  name: analysis.modelInfo?.name || 'TruthLens-Korean-Hybrid',
                  version: analysis.modelInfo?.version || '1.0.0',
                  accuracy: 0.95 // 기본값
                }
              }}
              mode={mode as 'lite' | 'pro'}
            />
          )}
          
          {/* Pro 모드일 때 개선 제안 */}
          {mode === 'pro' && analysis?.suggestions && analysis.suggestions.length > 0 && (
            <ImprovementSuggestions suggestions={analysis.suggestions} />
          )}
        </div>
        
        {/* 오른쪽: 텍스트 메트릭 */}
        <div className="space-y-6">
          {analysis?.textMetrics && (
            <TextMetrics
              metrics={{
                wordCount: analysis.textMetrics.wordCount,
                characterCount: analysis.textMetrics.characterCount,
                sentenceCount: analysis.textMetrics.sentenceCount,
                paragraphCount: 1, // 기본값
                readabilityScore: analysis.textMetrics.readabilityScore ?? analysis.textMetrics.syntaxComplexity, // 백엔드의 동적 가독성 점수 사용
                complexityScore: analysis.textMetrics.syntaxComplexity, // 기존 복잡도 점수 유지
                sentimentScore: 0.5, // 기본값 (중성, 0-1 범위)
                grammarScore: analysis.textMetrics.grammarScore ?? confidence, // 백엔드의 동적 문법 점수 사용
                structuralScore: analysis.textMetrics.structuralScore ?? analysis.textMetrics.vocabularyDiversity // 백엔드의 동적 구조성 점수 사용
              }}
              mode={mode as 'lite' | 'pro'}
            />
          )}
          
          {/* 추가 정보 */}
          <div className="bg-white rounded-xl border border-neutral-200 p-6 space-y-4">
            <h3 className="font-semibold text-neutral-900">
              분석 정보
            </h3>
            
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-neutral-600">모델 이름:</span>
                <span className="font-medium text-neutral-900">
                  {analysis?.modelInfo?.name ?? 'N/A'}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-neutral-600">모델 버전:</span>
                <span className="font-medium text-neutral-900">
                  {analysis?.modelInfo?.version ?? 'N/A'}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-neutral-600">모델 타입:</span>
                <span className="font-medium text-neutral-900">
                  {analysis?.modelInfo?.type ?? 'N/A'}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-neutral-600">텍스트 해시:</span>
                <span className="font-mono text-xs text-neutral-900 break-all">
                  {analysis?.textHash?.substring(0, 16) ?? textHash.substring(0, 16)}...
                </span>
              </div>
            </div>
          </div>
          
          {/* 새로운 분석 CTA */}
          <div className="bg-primary-50 rounded-xl border border-primary-200 p-6 text-center">
            <h4 className="font-semibold text-primary-900 mb-2">
              다른 텍스트도 분석해보세요
            </h4>
            <p className="text-sm text-primary-700 mb-4">
              더 많은 텍스트를 분석하여 글쓰기 능력을 향상시키세요.
            </p>
            <AnalyzeButton mode="lite" text="새 분석 시작" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResultsPage;
