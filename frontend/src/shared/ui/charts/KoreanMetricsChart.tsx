/**
 * 한국어 특화 메트릭 차트 컴포넌트
 *
 * 의도: 조사 사용, 높임법, 문체 분포, 어휘 다양성 등 한국어 특성을 시각화
 * 전제: Chart.js를 사용한 다양한 차트 타입 (파이, 바, 레이더 등)
 * 기능: 인터랙티브 차트, 상세 정보 표시, 다크 테마 지원
 */

import { motion } from 'framer-motion';
import { TrendingUp, BarChart3, PieChart, Target } from 'lucide-react';
import { cn } from '@/shared/utils';
import { withChartWrapper, type ChartConfigFunction, type WrappedChartProps } from './withChartWrapper';
import type { TooltipItem, ChartType } from 'chart.js';
import { ChartContainer } from './ChartContainer';
import type { MetricsChartProps } from './types';

interface KoreanMetricsChartProps {
  data: {
    particleUsage: {
      frequency: Record<string, number>;
      consistency: number;
      naturalness: number;
    };
    honorifics: {
      level: 'informal' | 'formal' | 'mixed';
      consistency: number;
      violations: Array<{
        position: number;
        expected: string;
        actual: string;
      }>;
    };
    styleDistribution: {
      declarative: number;
      interrogative: number;
      imperative: number;
      exclamatory: number;
    };
    vocabularyDiversity: {
      ttr: number;
      uniqueWords: number;
      totalWords: number;
      complexityScore: number;
    };
  };
  className?: string;
}

// 조사 사용 빈도 차트 설정
const particleChartConfig: ChartConfigFunction<KoreanMetricsChartProps> = (props, theme) => ({
  type: 'doughnut',
  dataFactory: (theme) => {
    const particleLabels = Object.keys(props.data.particleUsage.frequency);
    const particleValues = Object.values(props.data.particleUsage.frequency);

    return {
      labels: particleLabels,
      datasets: [{
        data: particleValues,
        backgroundColor: [
          theme.colors.primary,
          theme.colors.secondary,
          theme.colors.accent,
          theme.colors.safe,
          theme.colors.caution,
          theme.colors.high,
        ].slice(0, particleLabels.length),
        borderColor: theme.background,
        borderWidth: 2,
      }],
    };
  },
  optionsFactory: (theme) => ({
    plugins: {
      legend: {
        position: 'bottom',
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
            return `${context.label}: ${percentage}% (${context.raw}회)`;
          },
        },
      },
    },
  }),
  dependencies: [props.data.particleUsage],
});

// 높임법 일관성 차트 설정
const honorificsChartConfig: ChartConfigFunction<KoreanMetricsChartProps> = (props, theme) => ({
  type: 'bar',
  dataFactory: (theme) => ({
    labels: ['일관성', '자연스러움'],
    datasets: [{
      label: '높임법 분석',
      data: [props.data.honorifics.consistency, 100 - props.data.honorifics.violations.length * 5],
      backgroundColor: [
        props.data.honorifics.consistency > 80 ? theme.colors.safe :
        props.data.honorifics.consistency > 60 ? theme.colors.caution : theme.colors.high,
        100 - props.data.honorifics.violations.length * 5 > 80 ? theme.colors.safe :
        100 - props.data.honorifics.violations.length * 5 > 60 ? theme.colors.caution : theme.colors.high,
      ],
      borderColor: theme.grid.borderColor,
      borderWidth: 1,
    }],
  }),
  optionsFactory: (theme) => ({
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
        ticks: {
          color: theme.text.secondary,
          callback: (value: string | number) => `${value}%`,
        },
        grid: {
          color: theme.grid.color,
        },
      },
      x: {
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
          label: (context: TooltipItem<'bar'>) => `${context.label}: ${context.raw}%`,
        },
      },
    },
  }),
  dependencies: [props.data.honorifics],
});

// 문체 분포 차트 설정
const styleChartConfig: ChartConfigFunction<KoreanMetricsChartProps> = (props, theme) => ({
  type: 'pie',
  dataFactory: (theme) => {
    const styleLabels = ['평서문', '의문문', '명령문', '감탄문'];
    const styleValues = [
      props.data.styleDistribution.declarative,
      props.data.styleDistribution.interrogative,
      props.data.styleDistribution.imperative,
      props.data.styleDistribution.exclamatory,
    ];

    return {
      labels: styleLabels,
      datasets: [{
        data: styleValues,
        backgroundColor: [
          theme.colors.primary,
          theme.colors.secondary,
          theme.colors.accent,
          theme.colors.safe,
        ],
        borderColor: theme.background,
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
          label: (context: TooltipItem<'pie'>) => {
            const percentage = ((context.raw as number) * 100).toFixed(1);
            return `${context.label}: ${percentage}%`;
          },
        },
      },
    },
  }),
  dependencies: [props.data.styleDistribution],
});

// 어휘 다양성 차트 설정
const vocabularyChartConfig: ChartConfigFunction<KoreanMetricsChartProps> = (props, theme) => ({
  type: 'radar',
  dataFactory: (theme) => {
    const vocabularyScore = {
      ttr: props.data.vocabularyDiversity.ttr * 100,
      uniqueness: (props.data.vocabularyDiversity.uniqueWords / props.data.vocabularyDiversity.totalWords) * 100,
      complexity: props.data.vocabularyDiversity.complexityScore,
      richness: Math.min((props.data.vocabularyDiversity.uniqueWords / 100) * 100, 100),
      variety: Math.min(props.data.vocabularyDiversity.ttr * 150, 100),
    };

    return {
      labels: ['TTR', '고유성', '복잡도', '풍부함', '다양성'],
      datasets: [{
        label: '어휘 다양성',
        data: Object.values(vocabularyScore),
        backgroundColor: `${theme.colors.primary}30`,
        borderColor: theme.colors.primary,
        borderWidth: 2,
        pointBackgroundColor: theme.colors.primary,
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
          label: (context: TooltipItem<'radar'>) => `${context.label}: ${Math.round(context.raw as number)}점`,
        },
      },
    },
  }),
  dependencies: [props.data.vocabularyDiversity],
});

// HOC로 차트 컴포넌트들 생성
const ParticleChart = withChartWrapper(particleChartConfig);
const HonorificsChart = withChartWrapper(honorificsChartConfig);
const StyleChart = withChartWrapper(styleChartConfig);
const VocabularyChart = withChartWrapper(vocabularyChartConfig);

export const KoreanMetricsChart: React.FC<WrappedChartProps<KoreanMetricsChartProps>> = ({
  data,
  className,
  ...wrapperProps
}) => {


  return (
    <div className={cn('grid grid-cols-1 md:grid-cols-2 gap-6', className)}>
      {/* 조사 사용 패턴 */}
      <ChartContainer
        title="조사 사용 패턴"
        description={`일관성: ${data.particleUsage.consistency}% | 자연스러움: ${data.particleUsage.naturalness}%`}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="relative h-64"
        >
          <ParticleChart
            data={data}
            useContainer={false}
            {...wrapperProps}
          />
          <div className="absolute top-2 right-2">
            <PieChart className="w-5 h-5 text-muted-foreground" />
          </div>
        </motion.div>
      </ChartContainer>

      {/* 높임법 일관성 */}
      <ChartContainer
        title="높임법 분석"
        description={`레벨: ${data.honorifics.level === 'formal' ? '존댓말' : data.honorifics.level === 'informal' ? '반말' : '혼용'} | 오류: ${data.honorifics.violations.length}개`}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="relative h-64"
        >
          <HonorificsChart
            data={data}
            useContainer={false}
            {...wrapperProps}
          />
          <div className="absolute top-2 right-2">
            <BarChart3 className="w-5 h-5 text-muted-foreground" />
          </div>
        </motion.div>
      </ChartContainer>

      {/* 문체 분포 */}
      <ChartContainer
        title="문체 분포"
        description="문장 유형별 사용 비율"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
          className="relative h-64"
        >
          <StyleChart
            data={data}
            useContainer={false}
            {...wrapperProps}
          />
          <div className="absolute top-2 right-2">
            <TrendingUp className="w-5 h-5 text-muted-foreground" />
          </div>
        </motion.div>
      </ChartContainer>

      {/* 어휘 다양성 */}
      <ChartContainer
        title="어휘 다양성"
        description={`TTR: ${(data.vocabularyDiversity.ttr * 100).toFixed(1)}% | 고유어: ${data.vocabularyDiversity.uniqueWords}/${data.vocabularyDiversity.totalWords}`}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4 }}
          className="relative h-64"
        >
          <VocabularyChart
            data={data}
            useContainer={false}
            {...wrapperProps}
          />
          <div className="absolute top-2 right-2">
            <Target className="w-5 h-5 text-muted-foreground" />
          </div>
        </motion.div>
      </ChartContainer>
    </div>
  );
};