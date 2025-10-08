/**
 * 텍스트 메트릭 컴포넌트
 * 텍스트의 다양한 메트릭을 시각적으로 표시
 */

import { motion } from 'framer-motion';
import {
  FileText,
  Hash,
  BarChart3,
  TrendingUp,
  Heart,
  Target,
  BookOpen,
  MessageSquare
} from 'lucide-react';
import { StateIndicator } from '../../../shared/ui/state-indicator';

interface TextMetricsProps {
  metrics: {
    characterCount: number;
    wordCount: number;
    sentenceCount: number;
    paragraphCount: number;
    readabilityScore: number;
    complexityScore?: number;
    sentimentScore?: number;
    grammarScore: number;
    structuralScore: number;
  };
  mode: 'lite' | 'pro';
}

interface MetricItem {
  label: string;
  value: string | number;
  description: string;
  icon: any; // Lucide 아이콘 컴포넌트
  color: string;
  bgColor: string;
  score?: number; // 0-100 범위의 점수
}

export const TextMetrics = ({ metrics, mode }: TextMetricsProps) => {
  const {
    characterCount,
    wordCount, 
    sentenceCount,
    paragraphCount,
    readabilityScore,
    complexityScore,
    sentimentScore,
    grammarScore,
    structuralScore
  } = metrics;
  
  // 기본 메트릭
  const basicMetrics: MetricItem[] = [
    {
      label: '글자 수',
      value: characterCount.toLocaleString(),
      description: '공백 포함 총 글자 수',
      icon: Hash,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      label: '단어 수',
      value: wordCount.toLocaleString(),
      description: '공백으로 구분된 단어 수',
      icon: FileText,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    {
      label: '문장 수',
      value: sentenceCount.toLocaleString(),
      description: '마침표로 끝나는 문장 수',
      icon: MessageSquare,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
    },
    {
      label: '단락 수',
      value: paragraphCount.toLocaleString(),
      description: '빈 줄로 구분된 단락 수',
      icon: BookOpen,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
    },
  ];
  
  // 점수 기반 메트릭
  const scoreMetrics: MetricItem[] = [
    {
      label: '가독성',
      value: `${(readabilityScore * 100).toFixed(1)}%`,
      description: '텍스트의 읽기 쉬운 정도',
      icon: BarChart3,
      color: getScoreColor(readabilityScore * 100),
      bgColor: getScoreBgColor(readabilityScore * 100),
      score: readabilityScore * 100,
    },
    {
      label: '문법 정확성',
      value: `${(grammarScore * 100).toFixed(1)}%`,
      description: '문법적 오류 및 맞춤법 정확성',
      icon: Target,
      color: getScoreColor(grammarScore * 100),
      bgColor: getScoreBgColor(grammarScore * 100),
      score: grammarScore * 100,
    },
    {
      label: '구조성',
      value: `${(structuralScore * 100).toFixed(1)}%`,
      description: '문장과 단락의 구조적 일관성',
      icon: TrendingUp,
      color: getScoreColor(structuralScore * 100),
      bgColor: getScoreBgColor(structuralScore * 100),
      score: structuralScore * 100,
    },
  ];
  
  // Pro 모드 전용 메트릭
  const proMetrics: MetricItem[] = [];
  
  if (mode === 'pro') {
    if (complexityScore !== undefined) {
      proMetrics.push({
        label: '복잡도',
        value: `${(complexityScore * 100).toFixed(1)}%`,
        description: '단어와 문장의 복잡성 정도',
        icon: Target,
        color: getScoreColor(complexityScore * 100),
        bgColor: getScoreBgColor(complexityScore * 100),
        score: complexityScore * 100,
      });
    }
    
    if (sentimentScore !== undefined) {
      proMetrics.push({
        label: '감정 지수',
        value: getSentimentLabel(sentimentScore),
        description: '텍스트의 전반적인 감정 색칄',
        icon: Heart,
        color: getSentimentColor(sentimentScore),
        bgColor: getSentimentBgColor(sentimentScore),
      });
    }
  }
  
  return (
    <div className="space-y-6">
      {/* 기본 메트릭 */}
      <div className="bg-white rounded-xl border border-neutral-200 p-6">
        <h3 className="font-semibold text-neutral-900 mb-4">
          기본 통계
        </h3>
        
        <div className="grid grid-cols-2 gap-4">
          {basicMetrics.map((metric, index) => (
            <motion.div
              key={metric.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <StateIndicator
                state="info"
                message={String(metric.value)}
                description={metric.label}
                customIcon={metric.icon}
                customColor={metric.color}
                showBackground
                size="md"
                layout="horizontal"
                className="hover:shadow-sm transition-all"
              />
            </motion.div>
          ))}
        </div>
      </div>
      
      {/* 점수 기반 메트릭 */}
      <div className="bg-white rounded-xl border border-neutral-200 p-6">
        <h3 className="font-semibold text-neutral-900 mb-4">
          품질 지표
        </h3>
        
        <div className="space-y-4">
          {scoreMetrics.map((metric, index) => (
            <motion.div
              key={metric.label}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className="space-y-2"
            >
              <StateIndicator
                state={metric.score !== undefined ?
                  (metric.score >= 80 ? 'success' : metric.score >= 60 ? 'warning' : 'error') :
                  'info'
                }
                message={`${metric.label}: ${metric.value}`}
                description={metric.description}
                customIcon={metric.icon}
                customColor={metric.color}
                size="md"
                layout="horizontal"
                {...(metric.score !== undefined && { progress: metric.score / 100 })}
              />

              {metric.score !== undefined && (
                <div className="w-full bg-neutral-200 rounded-full h-2">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${metric.score}%` }}
                    transition={{ duration: 1, delay: index * 0.2 }}
                    className={`h-2 rounded-full ${
                      metric.score >= 80
                        ? 'bg-green-500'
                        : metric.score >= 60
                          ? 'bg-yellow-500'
                          : 'bg-red-500'
                    }`}
                  />
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
      
      {/* Pro 모드 전용 메트릭 */}
      {mode === 'pro' && proMetrics.length > 0 && (
        <div className="bg-white rounded-xl border border-neutral-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-6 h-6 bg-purple-100 rounded flex items-center justify-center">
              <TrendingUp className="w-3 h-3 text-purple-600" />
            </div>
            <h3 className="font-semibold text-neutral-900">
              고급 분석 (Pro)
            </h3>
          </div>
          
          <div className="space-y-4">
            {proMetrics.map((metric, index) => (
              <motion.div
                key={metric.label}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + index * 0.1 }}
              >
                <StateIndicator
                  state={metric.score !== undefined ?
                    (metric.score >= 80 ? 'success' : metric.score >= 60 ? 'warning' : 'error') :
                    'info'
                  }
                  message={`${metric.label}: ${metric.value}`}
                  description={metric.description}
                  customIcon={metric.icon}
                  customColor={metric.color}
                  showBackground
                  size="md"
                  layout="horizontal"
                  {...(metric.score !== undefined && { progress: metric.score / 100 })}
                  className="transition-all hover:shadow-sm"
                />

                {metric.score !== undefined && (
                  <div className="w-full bg-neutral-200 rounded-full h-2 mt-2">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${metric.score}%` }}
                      transition={{ duration: 1, delay: 0.7 + index * 0.2 }}
                      className={`h-2 rounded-full ${
                        metric.score >= 80
                          ? 'bg-green-500'
                          : metric.score >= 60
                            ? 'bg-yellow-500'
                            : 'bg-red-500'
                      }`}
                    />
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      )}
      
      {/* 점수 범례 */}
      <div className="bg-neutral-50 rounded-lg p-4">
        <h4 className="text-sm font-semibold text-neutral-900 mb-2">
          점수 해석 기준
        </h4>
        
        <div className="space-y-1 text-xs text-neutral-600">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-green-500 rounded-full" />
            <span>80-100%: 우수</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-yellow-500 rounded-full" />
            <span>60-79%: 대체로 양호</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-red-500 rounded-full" />
            <span>0-59%: 개선 필요</span>
          </div>
        </div>
      </div>
    </div>
  );
};

// 도움 함수들
function getScoreColor(score: number): string {
  if (score >= 80) return 'text-green-600';
  if (score >= 60) return 'text-yellow-600';
  return 'text-red-600';
}

function getScoreBgColor(score: number): string {
  if (score >= 80) return 'bg-green-50';
  if (score >= 60) return 'bg-yellow-50';
  return 'bg-red-50';
}

function getSentimentLabel(score: number): string {
  if (score > 0.6) return '긍정적';
  if (score > 0.4) return '중립적';
  return '부정적';
}

function getSentimentColor(score: number): string {
  if (score > 0.6) return 'text-green-600';
  if (score > 0.4) return 'text-blue-600';
  return 'text-red-600';
}

function getSentimentBgColor(score: number): string {
  if (score > 0.6) return 'bg-green-50';
  if (score > 0.4) return 'bg-blue-50';
  return 'bg-red-50';
}
