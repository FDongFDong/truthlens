/**
 * 분석 결과 표시 컴포넌트
 *
 * 의도: AI 작성 확률 분석 결과를 직관적이고 상세하게 표시
 * 전제: 차트, 애니메이션, 접근성을 고려한 결과 시각화
 * 한계: 매우 긴 텍스트의 경우 성능 최적화 필요
 * 대안: 가상화나 페이지네이션으로 대용량 결과 처리
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  TrendingUp,
  TrendingDown,
  AlertCircle,
  CheckCircle,
  Info,
  ChevronDown,
  ChevronUp,
  Copy,
  Share2
} from 'lucide-react';

import { AIProbabilityGauge } from '../../../shared/ui/ai-probability-gauge';
import { Button } from '../../../shared/ui/button';
import { Progress } from '../../../shared/ui/progress';
import {
  cn,
  formatPercent,
  getProbabilityColor,
  getConfidenceColor,
  formatTime
} from '../../../shared/lib/utils';
import type { AnalysisResult, TextSegment, ProModeResult } from '../../../shared/types';

interface AnalysisResultsProps {
  result: AnalysisResult;
  className?: string;
  onShare?: () => void;
}

// 텍스트 세그먼트 컴포넌트
function TextSegmentView({
  segment,
  index,
  totalSegments
}: {
  segment: TextSegment;
  index: number;
  totalSegments: number;
}) {
  const [isExpanded, setIsExpanded] = useState(false);

  // 안전한 데이터 추출
  const segmentText = segment?.text ?? '';
  const segmentAiProbability = segment?.aiProbability ?? 0;
  const segmentConfidence = segment?.confidence ?? 0;
  const segmentReasons = segment?.reasons ?? [];

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.1 }}
      className="border rounded-lg p-4 bg-card"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs bg-muted px-2 py-1 rounded">
              세그먼트 {index + 1}/{totalSegments}
            </span>
            <div className={cn(
              'text-sm font-medium',
              getProbabilityColor(segmentAiProbability)
            )}>
              AI 확률: {formatPercent(segmentAiProbability)}
            </div>
            <div className={cn(
              'text-xs',
              getConfidenceColor(segmentConfidence)
            )}>
              신뢰도 {formatPercent(segmentConfidence)}
            </div>
          </div>

          <blockquote className="border-l-4 border-muted pl-3 text-sm text-muted-foreground mb-2">
            "{(segmentText?.length ?? 0) > 100 ? segmentText?.slice(0, 100) + '...' : segmentText}"
          </blockquote>

          <AnimatePresence>
            {segmentReasons?.length > 0 && (
              <div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="h-6 px-2 text-xs"
                >
                  {isExpanded ? (
                    <>
                      <ChevronUp className="w-3 h-3 mr-1" />
                      분석 근거 숨기기
                    </>
                  ) : (
                    <>
                      <ChevronDown className="w-3 h-3 mr-1" />
                      분석 근거 보기 ({segmentReasons?.length ?? 0}개)
                    </>
                  )}
                </Button>

                {isExpanded && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-2 space-y-1"
                  >
                    {segmentReasons?.map((reason, reasonIndex) => (
                      <div
                        key={reasonIndex}
                        className="flex items-start gap-2 text-xs text-muted-foreground"
                      >
                        <div className="w-1.5 h-1.5 rounded-full bg-current mt-1.5 flex-shrink-0" />
                        {reason ?? '분석 근거 없음'}
                      </div>
                    )) ?? []}
                  </motion.div>
                )}
              </div>
            )}
          </AnimatePresence>
        </div>

        {/* 확률 표시 */}
        <div className="flex flex-col items-end">
          <div className="w-16 bg-muted rounded-full h-2 mb-1">
            <div
              className={cn(
                'h-full rounded-full transition-all duration-500',
                segmentAiProbability < 0.3 ? 'bg-green-500' :
                segmentAiProbability < 0.7 ? 'bg-yellow-500' : 'bg-red-500'
              )}
              style={{ width: `${(segmentAiProbability ?? 0) * 100}%` }}
            />
          </div>
          <span className="text-xs text-muted-foreground">
            {Math.round((segmentAiProbability ?? 0) * 100)}%
          </span>
        </div>
      </div>
    </motion.div>
  );
}

// 한국어 메트릭 컴포넌트
function KoreanMetricsView({ metrics }: { metrics: AnalysisResult['koreanMetrics'] }) {
  // 안전한 데이터 추출 - 백엔드 IKoreanMetrics와 호환
  const particlePattern = metrics?.particlePattern ?? 0;
  const endingComplexity = metrics?.endingComplexity ?? 0;
  const hanjaRatio = metrics?.hanjaRatio ?? 0;
  const loanwordRatio = metrics?.loanwordRatio ?? 0;

  // UI 호환성을 위한 계산된 값들
  const particleUsage = metrics?.particleUsage ?? {
    consistency: particlePattern,
    naturalness: Math.max(0, 1 - endingComplexity)
  };
  const styleConsistency = metrics?.styleConsistency ?? (particlePattern + (1 - endingComplexity)) / 2;
  const formalityLevel = metrics?.formalityLevel ?? 'mixed';

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold flex items-center gap-2">
        <span className="text-lg">🇰🇷</span>
        한국어 특화 분석
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* 조사 사용 패턴 */}
        <div className="bg-card p-4 rounded-lg">
          <h4 className="font-medium mb-3">조사 사용 패턴</h4>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>패턴 점수</span>
                <span>{formatPercent(particlePattern)}</span>
              </div>
              <Progress
                value={particlePattern * 100}
                className="h-2"
              />
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>일관성</span>
                <span>{formatPercent(particleUsage?.consistency ?? 0)}</span>
              </div>
              <Progress
                value={(particleUsage?.consistency ?? 0) * 100}
                className="h-2"
              />
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>자연스러움</span>
                <span>{formatPercent(particleUsage?.naturalness ?? 0)}</span>
              </div>
              <Progress
                value={(particleUsage?.naturalness ?? 0) * 100}
                className="h-2"
              />
            </div>
          </div>
        </div>

        {/* 어미 변화 & 복잡도 */}
        <div className="bg-card p-4 rounded-lg">
          <h4 className="font-medium mb-3">언어적 복잡도</h4>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>어미 복잡도</span>
                <span>{formatPercent(endingComplexity)}</span>
              </div>
              <Progress
                value={endingComplexity * 100}
                className="h-2"
              />
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>문체 일관성</span>
                <span>{formatPercent(styleConsistency)}</span>
              </div>
              <Progress
                value={styleConsistency * 100}
                className="h-2"
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">격식 수준</span>
              <span className={cn(
                'px-2 py-1 rounded text-xs font-medium',
                formalityLevel === 'formal' ? 'bg-blue-100 text-blue-700' :
                formalityLevel === 'informal' ? 'bg-green-100 text-green-700' :
                'bg-yellow-100 text-yellow-700'
              )}>
                {formalityLevel === 'formal' ? '격식체' :
                 formalityLevel === 'informal' ? '비격식체' : '혼용'}
              </span>
            </div>
          </div>
        </div>

        {/* 어휘 구성 */}
        <div className="bg-card p-4 rounded-lg">
          <h4 className="font-medium mb-3">어휘 구성</h4>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>한자어 비율</span>
                <span>{formatPercent(hanjaRatio)}</span>
              </div>
              <Progress
                value={hanjaRatio * 100}
                className="h-2"
              />
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>외래어 비율</span>
                <span>{formatPercent(loanwordRatio)}</span>
              </div>
              <Progress
                value={loanwordRatio * 100}
                className="h-2"
              />
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>순한국어 비율</span>
                <span>{formatPercent(Math.max(0, 1 - hanjaRatio - loanwordRatio))}</span>
              </div>
              <Progress
                value={Math.max(0, 1 - hanjaRatio - loanwordRatio) * 100}
                className="h-2"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Pro 모드 결과 컴포넌트
function ProModeResultView({ proResult }: { proResult: ProModeResult }) {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());

  // 안전한 데이터 추출 with 타입 가드
  const styleAnalysis = proResult?.styleAnalysis ?? {
    writingStyle: '분석 불가',
    consistency: 0,
    complexity: 0
  };
  const readabilityScore = proResult?.readabilityScore ?? 0;
  const sentimentAnalysis = proResult?.sentimentAnalysis ?? {
    overall: 'neutral' as const,
    confidence: 0,
    emotions: {}
  };
  const improvements = proResult?.improvements ?? [];

  const toggleSection = (section: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(section)) {
      newExpanded.delete(section);
    } else {
      newExpanded.add(section);
    }
    setExpandedSections(newExpanded);
  };

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold flex items-center gap-2">
        <span className="text-lg">⚡</span>
        Pro 모드 상세 분석
      </h3>

      {/* 문체 분석 */}
      <div className="bg-card p-4 rounded-lg">
        <Button
          variant="ghost"
          onClick={() => toggleSection('style')}
          className="w-full justify-between p-0 h-auto mb-3"
        >
          <h4 className="font-medium">문체 분석</h4>
          {expandedSections.has('style') ? <ChevronUp /> : <ChevronDown />}
        </Button>

        <AnimatePresence>
          {expandedSections.has('style') && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-3"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <span className="text-sm text-muted-foreground">문체 스타일</span>
                  <p className="font-medium">{styleAnalysis?.writingStyle ?? styleAnalysis?.overallStyle ?? '분석 불가'}</p>
                </div>
                <div>
                  <span className="text-sm text-muted-foreground">일관성</span>
                  <p className="font-medium">{formatPercent(styleAnalysis?.consistency ?? 0)}</p>
                </div>
                <div>
                  <span className="text-sm text-muted-foreground">복잡도</span>
                  <p className="font-medium">{formatPercent(styleAnalysis?.complexity ?? 0)}</p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 가독성 점수 */}
      <div className="bg-card p-4 rounded-lg">
        <h4 className="font-medium mb-3">가독성 점수</h4>
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <Progress value={readabilityScore} className="h-3" />
          </div>
          <span className="font-semibold text-lg">
            {readabilityScore}/100
          </span>
        </div>
        <p className="text-sm text-muted-foreground mt-2">
          {readabilityScore > 80 ? '매우 읽기 쉬움' :
           readabilityScore > 60 ? '읽기 쉬움' :
           readabilityScore > 40 ? '보통' : '읽기 어려움'}
        </p>
      </div>

      {/* 감정 분석 */}
      <div className="bg-card p-4 rounded-lg">
        <Button
          variant="ghost"
          onClick={() => toggleSection('sentiment')}
          className="w-full justify-between p-0 h-auto mb-3"
        >
          <h4 className="font-medium">감정 분석</h4>
          {expandedSections.has('sentiment') ? <ChevronUp /> : <ChevronDown />}
        </Button>

        <AnimatePresence>
          {expandedSections.has('sentiment') && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-3"
            >
              <div className="flex items-center gap-4 mb-3">
                <span className="text-sm text-muted-foreground">전체 감정:</span>
                <span className={cn(
                  'px-2 py-1 rounded text-sm font-medium',
                  sentimentAnalysis?.overall === 'positive' ? 'bg-green-100 text-green-700' :
                  sentimentAnalysis?.overall === 'negative' ? 'bg-red-100 text-red-700' :
                  'bg-gray-100 text-gray-700'
                )}>
                  {sentimentAnalysis?.overall === 'positive' ? '긍정적' :
                   sentimentAnalysis?.overall === 'negative' ? '부정적' : '중립적'}
                </span>
                <span className="text-sm text-muted-foreground">
                  (신뢰도: {formatPercent(sentimentAnalysis?.confidence ?? 0)})
                </span>
              </div>

              <div className="space-y-2">
                {Object.entries(sentimentAnalysis?.emotions ?? {}).map(([emotion, value]) => (
                  <div key={emotion} className="flex items-center justify-between">
                    <span className="text-sm">{emotion}</span>
                    <div className="flex items-center gap-2">
                      <div className="w-20 bg-muted rounded-full h-2">
                        <div
                          className="h-full bg-blue-500 rounded-full transition-all duration-500"
                          style={{ width: `${(value ?? 0) * 100}%` }}
                        />
                      </div>
                      <span className="text-xs w-12 text-right">
                        {formatPercent(value ?? 0)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 개선 제안 */}
      {improvements?.length > 0 && (
        <div className="bg-card p-4 rounded-lg">
          <h4 className="font-medium mb-3 flex items-center gap-2">
            개선 제안
            <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-xs">
              {improvements?.length ?? 0}개
            </span>
          </h4>

          <div className="space-y-3">
            {improvements?.slice(0, 3)?.map((improvement, index) => (
              <div key={improvement?.id ?? index} className="border rounded-lg p-3">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className={cn(
                      'px-2 py-1 rounded text-xs font-medium',
                      (improvement?.severity ?? improvement?.priority) === 'high' ? 'bg-red-100 text-red-700' :
                      (improvement?.severity ?? improvement?.priority) === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-blue-100 text-blue-700'
                    )}>
                      {(improvement?.severity ?? improvement?.priority) === 'high' ? '높음' :
                       (improvement?.severity ?? improvement?.priority) === 'medium' ? '중간' : '낮음'}
                    </span>
                    <span className="text-xs bg-muted px-2 py-1 rounded">
                      {improvement?.type === 'style' ? '문체' :
                       improvement?.type === 'grammar' ? '문법' :
                       improvement?.type === 'naturalness' ? '자연스러움' :
                       improvement?.type === 'structure' ? '구조' :
                       improvement?.category ?? '기타'}
                    </span>
                  </div>
                </div>

                <h5 className="font-medium text-sm mb-1">{improvement?.title ?? '제목 없음'}</h5>
                <p className="text-sm text-muted-foreground mb-2">{improvement?.description ?? '설명 없음'}</p>

                {(improvement?.originalText || improvement?.suggestedText) && (
                  <div className="grid grid-cols-1 gap-2 text-xs">
                    {improvement?.originalText && (
                      <div>
                        <span className="font-medium text-red-600">원문:</span>
                        <span className="ml-2 bg-red-50 px-1 rounded">
                          {improvement.originalText}
                        </span>
                      </div>
                    )}
                    {improvement?.suggestedText && (
                      <div>
                        <span className="font-medium text-green-600">제안:</span>
                        <span className="ml-2 bg-green-50 px-1 rounded">
                          {improvement.suggestedText}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {improvement?.examples && improvement.examples.length > 0 && (
                  <div className="mt-2 text-xs">
                    <span className="font-medium text-blue-600">예시:</span>
                    <ul className="ml-2 mt-1 space-y-1">
                      {improvement.examples.slice(0, 2).map((example, idx) => (
                        <li key={idx} className="text-muted-foreground">• {example}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )) ?? []}
          </div>
        </div>
      )}
    </div>
  );
}

export function AnalysisResults({ result, className, onShare }: AnalysisResultsProps) {
  const [copiedToClipboard, setCopiedToClipboard] = useState(false);

  // 안전한 데이터 추출 - 백엔드 API 스펙에 맞춤
  const aiDetectionData = result?.aiDetection ?? { probability: 0, confidence: 0 };
  const aiProbability = aiDetectionData.probability * 100; // 0-1을 0-100%로 변환
  const confidence = aiDetectionData.confidence; // 0-1 범위
  const mode = result?.mode ?? 'lite';
  const processingTime = result?.processingTime ?? 0;
  const createdAt = result?.createdAt ?? new Date().toISOString();
  const textMetrics = result?.metrics;
  const suggestions = result?.suggestions;
  const koreanMetrics = textMetrics?.koreanSpecific;
  const resultId = result?.id ?? 'unknown';

  const handleCopyResults = async () => {
    const summary = `TruthLens 분석 결과

AI 작성 확률: ${aiProbability.toFixed(1)}%
신뢰도: ${formatPercent(confidence)}
분석 모드: ${mode === 'lite' ? 'Lite 모드' : 'Pro 모드'}
처리 시간: ${formatTime(processingTime)}

${aiProbability < 30 ? '✅ 인간이 작성했을 가능성이 높습니다' :
  aiProbability < 70 ? '⚠️ 판단하기 어려운 영역입니다' :
  '🤖 AI가 작성했을 가능성이 높습니다'}

분석 일시: ${new Date(createdAt).toLocaleString('ko-KR')}
`;

    try {
      await navigator?.clipboard?.writeText(summary);
      setCopiedToClipboard(true);
      setTimeout(() => setCopiedToClipboard(false), 2000);
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className={cn('space-y-8', className)}
    >
      {/* 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">분석 결과</h2>
          <p className="text-muted-foreground">
            {mode === 'lite' ? 'Lite 모드' : 'Pro 모드'} •
            처리 시간: {formatTime(processingTime)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopyResults}
            disabled={copiedToClipboard}
          >
            {copiedToClipboard ? (
              <>
                <CheckCircle className="w-4 h-4 mr-2" />
                복사됨
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 mr-2" />
                결과 복사
              </>
            )}
          </Button>

          {onShare && (
            <Button
              variant="outline"
              size="sm"
              onClick={onShare}
            >
              <Share2 className="w-4 h-4 mr-2" />
              공유
            </Button>
          )}
        </div>
      </div>

      {/* 메인 게이지 */}
      <div className="flex justify-center">
        <AIProbabilityGauge
          probability={aiDetectionData.probability} // 이미 0-1 범위
          confidence={confidence}
          size="lg"
          animated={true}
          showDetails={true}
        />
      </div>

      {/* 텍스트 메트릭 표시 */}
      {textMetrics && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">텍스트 분석 메트릭</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-card p-3 rounded-lg">
              <div className="text-sm text-muted-foreground">문자 수</div>
              <div className="text-lg font-semibold">{textMetrics.characterCount.toLocaleString()}</div>
            </div>
            <div className="bg-card p-3 rounded-lg">
              <div className="text-sm text-muted-foreground">단어 수</div>
              <div className="text-lg font-semibold">{textMetrics.wordCount.toLocaleString()}</div>
            </div>
            <div className="bg-card p-3 rounded-lg">
              <div className="text-sm text-muted-foreground">문장 수</div>
              <div className="text-lg font-semibold">{textMetrics.sentenceCount}</div>
            </div>
            <div className="bg-card p-3 rounded-lg">
              <div className="text-sm text-muted-foreground">어휘 다양성</div>
              <div className="text-lg font-semibold">{formatPercent(textMetrics.vocabularyDiversity ?? 0)}</div>
            </div>
          </div>
        </div>
      )}

      {/* 한국어 메트릭 */}
      {koreanMetrics && <KoreanMetricsView metrics={koreanMetrics} />}

      {/* Pro 모드 개선 제안 */}
      {mode === 'pro' && suggestions && suggestions.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <span className="text-lg">⚡</span>
            Pro 모드 개선 제안
          </h3>
          <div className="space-y-3">
            {suggestions.slice(0, 5).map((suggestion, index) => (
              <div key={suggestion.id || index} className="border rounded-lg p-4 bg-card">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className={cn(
                      'px-2 py-1 rounded text-xs font-medium',
                      suggestion.severity === 'high' ? 'bg-red-100 text-red-700' :
                      suggestion.severity === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-blue-100 text-blue-700'
                    )}>
                      {suggestion.severity === 'high' ? '높음' :
                       suggestion.severity === 'medium' ? '중간' : '낮음'}
                    </span>
                    <span className="text-xs bg-muted px-2 py-1 rounded">
                      {suggestion.type === 'grammar' ? '문법' :
                       suggestion.type === 'style' ? '문체' :
                       suggestion.type === 'naturalness' ? '자연스러움' :
                       suggestion.type === 'vocabulary' ? '어휘' :
                       suggestion.type === 'structure' ? '구조' : '명확성'}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    신뢰도 {formatPercent(suggestion.confidence)}
                  </span>
                </div>
                <h5 className="font-medium text-sm mb-1">{suggestion.title}</h5>
                <p className="text-sm mb-2">{suggestion.description}</p>
                <div className="grid grid-cols-1 gap-2 text-xs">
                  <div>
                    <span className="font-medium text-red-600">원문:</span>
                    <span className="ml-2 bg-red-50 px-1 rounded">
                      {suggestion.originalText}
                    </span>
                  </div>
                  <div>
                    <span className="font-medium text-green-600">제안:</span>
                    <span className="ml-2 bg-green-50 px-1 rounded">
                      {suggestion.suggestedText}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 분석 메타데이터 */}
      <div className="text-sm text-muted-foreground text-center pt-4 border-t">
        분석 ID: {resultId} • 생성 시간: {new Date(createdAt).toLocaleString('ko-KR')}
      </div>
    </motion.div>
  );
}