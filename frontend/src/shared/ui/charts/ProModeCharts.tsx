/**
 * Pro 모드 고급 시각화 컴포넌트
 *
 * 의도: 문서 구조, 감정 분석, 가독성 등 고급 분석 결과를 시각화
 * 전제: Pro 모드에서만 제공되는 상세 분석 데이터 활용
 * 기능: 트리맵, 레이더 차트, 히스토리 그래프, 우선순위 차트
 */

import { useState } from 'react';
import { motion } from 'framer-motion';
import { FileText, Heart, BookOpen, Target, TrendingUp, AlertTriangle } from 'lucide-react';
import { cn } from '@/shared/utils';
import { withChartWrapper, type ChartConfigFunction, type WrappedChartProps } from './withChartWrapper';
import type { TooltipItem } from 'chart.js';
import { ChartContainer } from './ChartContainer';

interface ProModeChartsProps {
  data: {
    documentStructure: {
      sections: Array<{
        id: string;
        title: string;
        level: number;
        wordCount: number;
        aiProbability: number;
        subsections: string[];
      }>;
      hierarchy: {
        depth: number;
        balance: number;
        coherence: number;
      };
      flow: {
        transitions: number;
        continuity: number;
        progression: number;
      };
    };
    sentiment: {
      overall: {
        polarity: number;
        subjectivity: number;
        intensity: number;
      };
      emotions: {
        joy: number;
        sadness: number;
        anger: number;
        fear: number;
        surprise: number;
        disgust: number;
      };
      tone: 'positive' | 'negative' | 'neutral';
    };
    readability: {
      flesch: number;
      gunningFog: number;
      sentenceLength: {
        average: number;
        median: number;
        std: number;
      };
      wordLength: {
        average: number;
        median: number;
        std: number;
      };
      readingTime: number;
      grade: 'elementary' | 'middle' | 'high' | 'college' | 'graduate';
    };
    recommendations: Array<{
      id: string;
      category: 'structure' | 'style' | 'grammar' | 'clarity';
      priority: 'low' | 'medium' | 'high' | 'critical';
      title: string;
      description: string;
      impact: number;
      effort: 'low' | 'medium' | 'high';
    }>;
  };
  className?: string;
}

// 문서 구조 분석 차트 설정
const structureChartConfig: ChartConfigFunction<ProModeChartsProps> = (props, theme) => ({
  type: 'bar',
  dataFactory: (theme) => {
    const sections = props.data.documentStructure.sections;
    const sectionLabels = sections.map(s => s.title.length > 20 ? s.title.substring(0, 20) + '...' : s.title);
    const wordCounts = sections.map(s => s.wordCount);
    const aiProbabilities = sections.map(s => s.aiProbability);

    return {
      labels: sectionLabels,
      datasets: [
        {
          label: '단어 수',
          data: wordCounts,
          backgroundColor: theme.colors.primary + '80',
          borderColor: theme.colors.primary,
          borderWidth: 1,
          yAxisID: 'y',
        },
        {
          label: 'AI 확률 (%)',
          data: aiProbabilities,
          type: 'line',
          backgroundColor: theme.colors.high + '30',
          borderColor: theme.colors.high,
          borderWidth: 2,
          pointBackgroundColor: theme.colors.high,
          pointBorderWidth: 0,
          pointRadius: 4,
          yAxisID: 'y1',
          tension: 0.4,
        },
      ],
    };
  },
  optionsFactory: (theme) => ({
    interaction: {
      intersect: false,
      mode: 'index',
    },
    scales: {
      x: {
        ticks: {
          color: theme.text.secondary,
          maxRotation: 45,
        },
        grid: {
          color: theme.grid.color,
        },
      },
      y: {
        type: 'linear',
        display: true,
        position: 'left',
        beginAtZero: true,
        ticks: {
          color: theme.text.secondary,
        },
        grid: {
          color: theme.grid.color,
        },
        title: {
          display: true,
          text: '단어 수',
          color: theme.text.primary,
        },
      },
      y1: {
        type: 'linear',
        display: true,
        position: 'right',
        beginAtZero: true,
        max: 100,
        ticks: {
          color: theme.text.secondary,
          callback: (value: string | number) => `${value}%`,
        },
        grid: {
          drawOnChartArea: false,
        },
        title: {
          display: true,
          text: 'AI 확률 (%)',
          color: theme.colors.high,
        },
      },
    },
    plugins: {
      legend: {
        labels: {
          color: theme.text.primary,
        },
      },
      tooltip: {
        backgroundColor: theme.background,
        titleColor: theme.text.primary,
        bodyColor: theme.text.secondary,
        borderColor: theme.grid.borderColor,
        borderWidth: 1,
      },
    },
  }),
  dependencies: [props.data.documentStructure],
});

// 감정 분석 레이더 차트 설정
const sentimentChartConfig: ChartConfigFunction<ProModeChartsProps> = (props, theme) => ({
  type: 'radar',
  dataFactory: (theme) => {
    const emotions = props.data.sentiment.emotions;
    const emotionLabels = ['기쁨', '슬픔', '분노', '두려움', '놀라움', '혐오'];
    const emotionValues = [
      emotions.joy * 100,
      emotions.sadness * 100,
      emotions.anger * 100,
      emotions.fear * 100,
      emotions.surprise * 100,
      emotions.disgust * 100,
    ];

    return {
      labels: emotionLabels,
      datasets: [{
        label: '감정 분석',
        data: emotionValues,
        backgroundColor: theme.colors.accent + '30',
        borderColor: theme.colors.accent,
        borderWidth: 2,
        pointBackgroundColor: theme.colors.accent,
        pointBorderColor: theme.background,
        pointBorderWidth: 2,
        pointRadius: 5,
      }],
    };
  },
  optionsFactory: (theme) => ({
    scales: {
      r: {
        beginAtZero: true,
        max: 100,
        ticks: {
          color: theme.text.secondary,
          stepSize: 20,
          callback: (value: string | number) => `${value}%`,
        },
        grid: {
          color: theme.grid.color,
        },
        angleLines: {
          color: theme.grid.color,
        },
        pointLabels: {
          color: theme.text.primary,
          font: {
            size: 12,
          },
        },
      },
    },
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: theme.background,
        titleColor: theme.text.primary,
        bodyColor: theme.text.secondary,
        borderColor: theme.grid.borderColor,
        borderWidth: 1,
        callbacks: {
          label: (context: TooltipItem<'radar'>) => `${context.label}: ${Math.round(context.raw as number)}%`,
        },
      },
    },
  }),
  dependencies: [props.data.sentiment],
});

// 가독성 메트릭 차트 설정
const readabilityChartConfig: ChartConfigFunction<ProModeChartsProps> = (props, theme) => ({
  type: 'bar',
  dataFactory: (theme) => {
    const readabilityLabels = ['Flesch 점수', '문장 길이', '단어 길이', '읽기 시간'];
    const readabilityValues = [
      props.data.readability.flesch,
      Math.min(props.data.readability.sentenceLength.average * 2, 100),
      Math.min(props.data.readability.wordLength.average * 10, 100),
      Math.min(props.data.readability.readingTime * 5, 100),
    ];

    const colors = readabilityValues.map(value => {
      if (value >= 80) return theme.colors.safe;
      if (value >= 60) return theme.colors.caution;
      return theme.colors.high;
    });

    return {
      labels: readabilityLabels,
      datasets: [{
        label: '가독성 메트릭',
        data: readabilityValues,
        backgroundColor: colors.map(color => color + '80'),
        borderColor: colors,
        borderWidth: 2,
      }],
    };
  },
  optionsFactory: (theme) => ({
    indexAxis: 'y' as const,
    scales: {
      x: {
        beginAtZero: true,
        max: 100,
        ticks: {
          color: theme.text.secondary,
          callback: (value: string | number) => `${value}점`,
        },
        grid: {
          color: theme.grid.color,
        },
      },
      y: {
        ticks: {
          color: theme.text.secondary,
        },
        grid: {
          color: theme.grid.color,
        },
      },
    },
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: theme.background,
        titleColor: theme.text.primary,
        bodyColor: theme.text.secondary,
        borderColor: theme.grid.borderColor,
        borderWidth: 1,
        callbacks: {
          label: (context: TooltipItem<'bar'>) => {
            const value = context.raw as number;
            const grade = value >= 80 ? '우수' : value >= 60 ? '보통' : '개선 필요';
            return `${context.label}: ${Math.round(value)}점 (${grade})`;
          },
        },
      },
    },
  }),
  dependencies: [props.data.readability],
});

// 개선 제안 우선순위 차트 설정
const recommendationsChartConfig: ChartConfigFunction<ProModeChartsProps> = (props, theme) => ({
  type: 'doughnut',
  dataFactory: (theme) => {
    const priorityData = props.data.recommendations.reduce((acc, rec) => {
      acc[rec.priority] = (acc[rec.priority] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const priorityLabels = ['낮음', '보통', '높음', '긴급'];
    const priorityKeys = ['low', 'medium', 'high', 'critical'];
    const priorityValues = priorityKeys.map(key => priorityData[key] || 0);
    const priorityColors = [
      theme.colors.safe,
      theme.colors.caution,
      theme.colors.high,
      theme.colors.critical,
    ];

    return {
      labels: priorityLabels,
      datasets: [{
        data: priorityValues,
        backgroundColor: priorityColors.map(color => color + '80'),
        borderColor: priorityColors,
        borderWidth: 2,
      }],
    };
  },
  optionsFactory: (theme) => ({
    plugins: {
      legend: {
        position: 'right',
        labels: {
          color: theme.text.primary,
          font: {
            size: 12,
          },
        },
      },
      tooltip: {
        backgroundColor: theme.background,
        titleColor: theme.text.primary,
        bodyColor: theme.text.secondary,
        borderColor: theme.grid.borderColor,
        borderWidth: 1,
        callbacks: {
          label: (context: TooltipItem<'doughnut'>) => {
            const total = context.dataset.data.reduce((sum: number, value: number) => sum + value, 0);
            const percentage = ((context.raw as number) / total * 100).toFixed(1);
            return `${context.label}: ${context.raw}개 (${percentage}%)`;
          },
        },
      },
    },
  }),
  dependencies: [props.data.recommendations],
});

// HOC로 차트 컴포넌트들 생성
const StructureChart = withChartWrapper(structureChartConfig);
const SentimentChart = withChartWrapper(sentimentChartConfig);
const ReadabilityChart = withChartWrapper(readabilityChartConfig);
const RecommendationsChart = withChartWrapper(recommendationsChartConfig);

export const ProModeCharts: React.FC<WrappedChartProps<ProModeChartsProps>> = ({
  data,
  className,
  ...wrapperProps
}) => {
  const [selectedSection, setSelectedSection] = useState<string | null>(null);

  // 전체 문서 분석 요약
  const documentSummary = {
    totalSections: data.documentStructure.sections.length,
    avgAIProbability: data.documentStructure.sections.reduce((sum, s) => sum + s.aiProbability, 0) / data.documentStructure.sections.length,
    totalRecommendations: data.recommendations.length,
    criticalIssues: data.recommendations.filter(r => r.priority === 'critical').length,
    readabilityGrade: data.readability.grade,
    sentimentTone: data.sentiment.tone,
  };

  return (
    <div className={cn('space-y-6', className)}>
      {/* 요약 카드들 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="p-4 rounded-lg bg-card border shadow-sm"
        >
          <div className="flex items-center gap-3">
            <FileText className="w-8 h-8 text-primary" />
            <div>
              <p className="text-sm text-muted-foreground">문서 구조</p>
              <p className="text-xl font-bold">{documentSummary.totalSections}개 섹션</p>
              <p className="text-xs text-muted-foreground">
                평균 AI 확률: {Math.round(documentSummary.avgAIProbability)}%
              </p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="p-4 rounded-lg bg-card border shadow-sm"
        >
          <div className="flex items-center gap-3">
            <Heart className={cn(
              'w-8 h-8',
              documentSummary.sentimentTone === 'positive' ? 'text-green-500' :
              documentSummary.sentimentTone === 'negative' ? 'text-red-500' : 'text-gray-500'
            )} />
            <div>
              <p className="text-sm text-muted-foreground">감정 톤</p>
              <p className="text-xl font-bold capitalize">{documentSummary.sentimentTone}</p>
              <p className="text-xs text-muted-foreground">
                강도: {Math.round(data.sentiment.overall.intensity * 100)}%
              </p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="p-4 rounded-lg bg-card border shadow-sm"
        >
          <div className="flex items-center gap-3">
            <BookOpen className="w-8 h-8 text-blue-500" />
            <div>
              <p className="text-sm text-muted-foreground">가독성</p>
              <p className="text-xl font-bold">{documentSummary.readabilityGrade}</p>
              <p className="text-xs text-muted-foreground">
                Flesch: {Math.round(data.readability.flesch)}점
              </p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="p-4 rounded-lg bg-card border shadow-sm"
        >
          <div className="flex items-center gap-3">
            <AlertTriangle className={cn(
              'w-8 h-8',
              documentSummary.criticalIssues > 0 ? 'text-red-500' : 'text-green-500'
            )} />
            <div>
              <p className="text-sm text-muted-foreground">개선 제안</p>
              <p className="text-xl font-bold">{documentSummary.totalRecommendations}개</p>
              <p className="text-xs text-muted-foreground">
                긴급: {documentSummary.criticalIssues}개
              </p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* 차트들 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 문서 구조 분석 */}
        <ChartContainer
          title="문서 구조 분석"
          description="섹션별 단어 수와 AI 확률"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.5 }}
            className="h-80"
          >
            <StructureChart
              data={data}
              useContainer={false}
              {...wrapperProps}
            />
          </motion.div>
        </ChartContainer>

        {/* 감정 분석 */}
        <ChartContainer
          title="감정 분석"
          description={`전체 톤: ${documentSummary.sentimentTone} | 주관성: ${Math.round(data.sentiment.overall.subjectivity * 100)}%`}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.6 }}
            className="h-80"
          >
            <SentimentChart
              data={data}
              useContainer={false}
              {...wrapperProps}
            />
          </motion.div>
        </ChartContainer>

        {/* 가독성 메트릭 */}
        <ChartContainer
          title="가독성 점수"
          description={`등급: ${documentSummary.readabilityGrade} | 읽기 시간: ${data.readability.readingTime}분`}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.7 }}
            className="h-80"
          >
            <ReadabilityChart
              data={data}
              useContainer={false}
              {...wrapperProps}
            />
          </motion.div>
        </ChartContainer>

        {/* 개선 제안 우선순위 */}
        <ChartContainer
          title="개선 제안 우선순위"
          description={`총 ${documentSummary.totalRecommendations}개 제안`}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.8 }}
            className="h-80"
          >
            <RecommendationsChart
              data={data}
              useContainer={false}
              {...wrapperProps}
            />
          </motion.div>
        </ChartContainer>
      </div>

      {/* 선택된 섹션 상세 정보 */}
      {selectedSection && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="p-4 rounded-lg bg-muted/50 border"
        >
          <h4 className="font-semibold mb-2">선택된 섹션 상세 정보</h4>
          {/* 선택된 섹션의 상세 정보 표시 */}
          <p className="text-sm text-muted-foreground">
            섹션 ID: {selectedSection}에 대한 상세 분석 결과가 여기에 표시됩니다.
          </p>
        </motion.div>
      )}
    </div>
  );
};