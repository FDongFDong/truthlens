/**
 * 텍스트 세그먼트 분석 차트 컴포넌트
 *
 * 의도: 문장별 AI 확률을 하이라이팅과 상세 정보로 시각화
 * 전제: 텍스트를 세그먼트로 나누어 각각의 AI 확률을 색상으로 표시
 * 기능: 호버 툴팁, 클릭 상세 정보, 접근성 지원
 */

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Info, Eye, EyeOff } from 'lucide-react';
import { cn } from '@/shared/utils';
import { useChartTheme } from './hooks/useChartTheme';
import { useStaggeredAnimation } from './hooks/useChartAnimation';
import { getRiskColor, getConfidenceOpacity } from './config';
import type { SegmentChartProps } from './types';

interface HoverInfo {
  segmentId: string;
  probability: number;
  confidence: 'low' | 'medium' | 'high';
  position: { x: number; y: number };
  features?: {
    syntax: number;
    semantic: number;
    style: number;
    context: number;
  };
}

export const TextSegmentChart: React.FC<SegmentChartProps> = ({
  segments,
  onSegmentClick,
  onSegmentHover,
  className,
}) => {
  const theme = useChartTheme();
  const [hoveredSegment, setHoveredSegment] = useState<HoverInfo | null>(null);
  const [selectedSegment, setSelectedSegment] = useState<string | null>(null);
  const [showOnlyHighRisk, setShowOnlyHighRisk] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const visibleCount = useStaggeredAnimation(segments, 50);

  // 위험도별 필터링
  const filteredSegments = showOnlyHighRisk
    ? segments.filter(segment => segment.probability > 70)
    : segments;

  const displayedSegments = filteredSegments.slice(0, Array.isArray(visibleCount) ? visibleCount.length : visibleCount);

  // 세그먼트 호버 핸들러
  const handleSegmentHover = (
    segment: typeof segments[0] | null,
    event?: React.MouseEvent
  ) => {
    if (!segment || !event) {
      setHoveredSegment(null);
      onSegmentHover?.(null);
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const containerRect = containerRef.current?.getBoundingClientRect();

    if (containerRect) {
      setHoveredSegment({
        segmentId: segment.id,
        probability: segment.probability,
        confidence: segment.confidence,
        position: {
          x: rect.left - containerRect.left + rect.width / 2,
          y: rect.top - containerRect.top,
        },
      });
    }

    onSegmentHover?.(segment.id);
  };

  // 세그먼트 클릭 핸들러
  const handleSegmentClick = (segmentId: string) => {
    setSelectedSegment(selectedSegment === segmentId ? null : segmentId);
    onSegmentClick?.(segmentId);
  };

  // 키보드 네비게이션 핸들러
  const handleKeyDown = (event: React.KeyboardEvent, segmentId: string) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleSegmentClick(segmentId);
    }
  };

  // 위험도별 배경색 계산
  const getSegmentBackground = (probability: number, confidence: 'low' | 'medium' | 'high') => {
    const color = getRiskColor(probability, theme);
    const opacity = getConfidenceOpacity(confidence) * 0.3; // 배경용으로 더 연하게

    return {
      backgroundColor: `${color}${Math.round(opacity * 255).toString(16).padStart(2, '0')}`,
      borderColor: color,
    };
  };

  // 위험도 레벨 텍스트
  const getRiskLevelText = (probability: number) => {
    if (probability <= 30) return '안전';
    if (probability <= 70) return '주의';
    return '위험';
  };

  // 통계 계산
  const stats = {
    total: segments.length,
    safe: segments.filter(s => s.probability <= 30).length,
    caution: segments.filter(s => s.probability > 30 && s.probability <= 70).length,
    high: segments.filter(s => s.probability > 70).length,
    avgProbability: segments.reduce((sum, s) => sum + s.probability, 0) / segments.length,
  };

  return (
    <div ref={containerRef} className={cn('relative space-y-4', className)}>
      {/* 통계 및 필터 */}
      <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-green-500" />
            <span>안전: {stats.safe}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-orange-500" />
            <span>주의: {stats.caution}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <span>위험: {stats.high}</span>
          </div>
          <div className="text-muted-foreground">
            평균: {Math.round(stats.avgProbability)}%
          </div>
        </div>

        <button
          onClick={() => setShowOnlyHighRisk(!showOnlyHighRisk)}
          className={cn(
            'flex items-center gap-2 px-3 py-1 rounded-md text-sm transition-colors',
            showOnlyHighRisk
              ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
              : 'bg-background text-foreground hover:bg-muted'
          )}
        >
          {showOnlyHighRisk ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
          위험 구간만 보기
        </button>
      </div>

      {/* 세그먼트 리스트 */}
      <div className="space-y-2">
        <AnimatePresence>
          {displayedSegments.map((segment, index) => {
            const isSelected = selectedSegment === segment.id;
            const style = getSegmentBackground(segment.probability, segment.confidence);

            return (
              <motion.div
                key={segment.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ delay: index * 0.05 }}
                className={cn(
                  'group relative p-3 rounded-lg border-2 border-transparent',
                  'cursor-pointer transition-all duration-200',
                  'hover:shadow-md hover:scale-[1.01]',
                  'focus-within:ring-2 focus-within:ring-primary/50',
                  isSelected && 'ring-2 ring-primary shadow-md scale-[1.01]'
                )}
                style={style}
                onClick={() => handleSegmentClick(segment.id)}
                onMouseEnter={(e) => handleSegmentHover(segment, e)}
                onMouseLeave={() => handleSegmentHover(null)}
                onKeyDown={(e) => handleKeyDown(e, segment.id)}
                tabIndex={0}
                role="button"
                aria-label={`텍스트 세그먼트: AI 확률 ${segment.probability}%, ${getRiskLevelText(segment.probability)}`}
              >
                {/* 세그먼트 내용 */}
                <div className="flex items-start gap-3">
                  {/* 확률 표시기 */}
                  <div className="flex-shrink-0 flex items-center gap-2">
                    <div
                      className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold"
                      style={{ backgroundColor: getRiskColor(segment.probability, theme) }}
                    >
                      {Math.round(segment.probability)}
                    </div>
                    {segment.probability > 70 && (
                      <AlertTriangle className="w-4 h-4 text-red-500" />
                    )}
                  </div>

                  {/* 텍스트 내용 */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm leading-relaxed break-words">
                      {segment.text}
                    </p>

                    <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                      <span>위치: {segment.position}</span>
                      <span>신뢰도: {segment.confidence}</span>
                      <span>위험도: {getRiskLevelText(segment.probability)}</span>
                    </div>
                  </div>

                  {/* 확장 표시기 */}
                  <div className="flex-shrink-0">
                    <Info className={cn(
                      'w-4 h-4 transition-transform',
                      isSelected ? 'rotate-180' : '',
                      'group-hover:scale-110'
                    )} />
                  </div>
                </div>

                {/* 상세 정보 (선택시 표시) */}
                <AnimatePresence>
                  {isSelected && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.3 }}
                      className="mt-4 pt-4 border-t border-current/20"
                    >
                      <div className="grid grid-cols-2 gap-4 text-xs">
                        <div>
                          <span className="font-medium">문법 점수:</span>
                          <div className="mt-1 bg-background/50 rounded-full h-2">
                            <div
                              className="bg-current rounded-full h-full"
                              style={{ width: `${85}%` }}
                            />
                          </div>
                        </div>
                        <div>
                          <span className="font-medium">의미 점수:</span>
                          <div className="mt-1 bg-background/50 rounded-full h-2">
                            <div
                              className="bg-current rounded-full h-full"
                              style={{ width: `${72}%` }}
                            />
                          </div>
                        </div>
                        <div>
                          <span className="font-medium">스타일 점수:</span>
                          <div className="mt-1 bg-background/50 rounded-full h-2">
                            <div
                              className="bg-current rounded-full h-full"
                              style={{ width: `${68}%` }}
                            />
                          </div>
                        </div>
                        <div>
                          <span className="font-medium">맥락 점수:</span>
                          <div className="mt-1 bg-background/50 rounded-full h-2">
                            <div
                              className="bg-current rounded-full h-full"
                              style={{ width: `${79}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 text-xs text-muted-foreground">
                        <p>
                          이 문장은 AI 작성 가능성이 {getRiskLevelText(segment.probability)}합니다.
                          {segment.probability > 70 && ' 인간이 작성했는지 다시 한 번 확인해보세요.'}
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* 더 보기 버튼 */}
      {(Array.isArray(visibleCount) ? visibleCount.length : visibleCount) < filteredSegments.length && (
        <div className="flex justify-center">
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="px-4 py-2 text-sm bg-muted hover:bg-muted/80 rounded-md transition-colors"
            onClick={() => {
              // 더 많은 세그먼트 로드
            }}
          >
            더 보기 ({filteredSegments.length - (Array.isArray(visibleCount) ? visibleCount.length : visibleCount)}개 남음)
          </motion.button>
        </div>
      )}

      {/* 호버 툴팁 */}
      <AnimatePresence>
        {hoveredSegment && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 10 }}
            transition={{ duration: 0.2 }}
            className="absolute z-50 p-3 bg-background border rounded-lg shadow-lg pointer-events-none"
            style={{
              left: hoveredSegment.position.x,
              top: hoveredSegment.position.y - 10,
              transform: 'translateX(-50%) translateY(-100%)',
            }}
          >
            <div className="text-sm space-y-1">
              <div className="font-semibold">
                AI 확률: {Math.round(hoveredSegment.probability)}%
              </div>
              <div className="text-muted-foreground">
                신뢰도: {hoveredSegment.confidence}
              </div>
              <div className="text-xs text-muted-foreground">
                클릭하면 상세 정보를 볼 수 있습니다
              </div>
            </div>

            {/* 툴팁 화살표 */}
            <div
              className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-background"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};