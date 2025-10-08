/**
 * 비교 분석 차트 컴포넌트
 *
 * 의도: 이전 분석과의 비교, 시간별 변화 추이, 성능 비교를 시각화
 * 전제: 현재/이전/베이스라인 데이터를 비교 분석
 * 기능: 트렌드 라인, 개선/악화 표시, 통계적 유의성 표시
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus, Calendar, BarChart, Users } from 'lucide-react';
import { cn } from '@/shared/utils';
import { withChartWrapper, type ChartConfigFunction, type WrappedChartProps } from './withChartWrapper';
import { ChartContainer } from './ChartContainer';
import type { ComparisonChartProps } from './types';

interface ExtendedComparisonChartProps {
  data: {
    current: {
      overallProbability: number;
      koreanMetrics: {
        particleConsistency: number;
        styleConsistency: number;
        formalityLevel: string;
      };
      readability: number;
      sentiment: number;
    };
    previous?: {
      overallProbability: number;
      koreanMetrics: {
        particleConsistency: number;
        styleConsistency: number;
        formalityLevel: string;
      };
      readability: number;
      sentiment: number;
      timestamp: string;
    };
    baseline?: {
      overallProbability: number;
      koreanMetrics: {
        particleConsistency: number;
        styleConsistency: number;
        formalityLevel: string;
      };
      readability: number;
      sentiment: number;
    };
    timeSeries?: Array<{
      timestamp: string;
      overallProbability: number;
      readability: number;
      sentiment: number;
    }>;
  };
  comparisonType?: 'previous' | 'baseline' | 'trend';
}

// 개요 비교 차트 설정
const overviewChartConfig: ChartConfigFunction<ExtendedComparisonChartProps> = (props, theme) => ({
  type: 'radar',
  dataFactory: (theme) => {
    const { data } = props;
    const labels = ['AI 확률', '조사 일관성', '문체 일관성', '가독성', '감정 점수'];

    const datasets = [];

    // 현재 데이터
    datasets.push({
      label: '현재',
      data: [
        100 - data.current.overallProbability,
        data.current.koreanMetrics.particleConsistency,
        data.current.koreanMetrics.styleConsistency,
        data.current.readability,
        data.current.sentiment,
      ],
      backgroundColor: theme.colors.primary + '30',
      borderColor: theme.colors.primary,
      borderWidth: 2,
      pointBackgroundColor: theme.colors.primary,
      pointBorderColor: theme.background,
      pointBorderWidth: 2,
      pointRadius: 5,
    });

    // 이전 데이터 (있는 경우)
    if (data.previous) {
      datasets.push({
        label: '이전',
        data: [
          100 - data.previous.overallProbability,
          data.previous.koreanMetrics.particleConsistency,
          data.previous.koreanMetrics.styleConsistency,
          data.previous.readability,
          data.previous.sentiment,
        ],
        backgroundColor: theme.colors.secondary + '20',
        borderColor: theme.colors.secondary,
        borderWidth: 2,
        borderDash: [5, 5],
        pointBackgroundColor: theme.colors.secondary,
        pointBorderColor: theme.background,
        pointBorderWidth: 2,
        pointRadius: 4,
      });
    }

    // 베이스라인 데이터 (있는 경우)
    if (data.baseline) {
      datasets.push({
        label: '베이스라인',
        data: [
          100 - data.baseline.overallProbability,
          data.baseline.koreanMetrics.particleConsistency,
          data.baseline.koreanMetrics.styleConsistency,
          data.baseline.readability,
          data.baseline.sentiment,
        ],
        backgroundColor: theme.colors.accent + '20',
        borderColor: theme.colors.accent,
        borderWidth: 1,
        borderDash: [10, 5],
        pointBackgroundColor: theme.colors.accent,
        pointBorderColor: theme.background,
        pointBorderWidth: 1,
        pointRadius: 3,
      });
    }

    return { labels, datasets };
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
        callbacks: {
          label: (context: any) => `${context.dataset.label}: ${Math.round(context.raw as number)}점`,
        },
      },
    },
  }),
  dependencies: [props.data],
});

// 트렌드 차트 설정
const trendsChartConfig: ChartConfigFunction<ExtendedComparisonChartProps> = (props, theme) => ({
  type: 'line',
  dataFactory: (theme) => {
    const { data } = props;
    if (!data.timeSeries) return { labels: [], datasets: [] };

    const labels = data.timeSeries.map(item =>
      new Date(item.timestamp).toLocaleDateString('ko-KR', {
        month: 'short',
        day: 'numeric'
      })
    );

    return {
      labels,
      datasets: [
        {
          label: 'AI 확률 (%)',
          data: data.timeSeries.map(item => item.overallProbability),
          borderColor: theme.colors.high,
          backgroundColor: theme.colors.high + '30',
          borderWidth: 2,
          tension: 0.4,
          yAxisID: 'y',
        },
        {
          label: '가독성',
          data: data.timeSeries.map(item => item.readability),
          borderColor: theme.colors.primary,
          backgroundColor: theme.colors.primary + '30',
          borderWidth: 2,
          tension: 0.4,
          yAxisID: 'y1',
        },
        {
          label: '감정 점수',
          data: data.timeSeries.map(item => item.sentiment),
          borderColor: theme.colors.accent,
          backgroundColor: theme.colors.accent + '30',
          borderWidth: 2,
          tension: 0.4,
          yAxisID: 'y1',
        },
      ],
    };
  },
  optionsFactory: (theme) => ({
    interaction: {
      mode: 'index',
      intersect: false,
    },
    scales: {
      x: {
        ticks: {
          color: theme.text.secondary,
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
        max: 100,
        ticks: {
          color: theme.text.secondary,
          callback: (value: any) => `${value}%`,
        },
        grid: {
          color: theme.grid.color,
        },
        title: {
          display: true,
          text: 'AI 확률 (%)',
          color: theme.colors.high,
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
        },
        grid: {
          drawOnChartArea: false,
        },
        title: {
          display: true,
          text: '점수',
          color: theme.text.primary,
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
  dependencies: [props.data.timeSeries],
});

// 메트릭 상세 비교 차트 설정
const metricsChartConfig: ChartConfigFunction<ExtendedComparisonChartProps> = (props, theme) => ({
  type: 'bar',
  dataFactory: (theme) => {
    const { data } = props;
    const labels = ['AI 확률 (낮을수록 좋음)', '조사 일관성', '문체 일관성', '가독성', '감정 점수'];
    const currentData = [
      100 - data.current.overallProbability,
      data.current.koreanMetrics.particleConsistency,
      data.current.koreanMetrics.styleConsistency,
      data.current.readability,
      data.current.sentiment,
    ];

    const datasets = [{
      label: '현재',
      data: currentData,
      backgroundColor: theme.colors.primary + '80',
      borderColor: theme.colors.primary,
      borderWidth: 1,
    }];

    if (data.previous) {
      datasets.push({
        label: '이전',
        data: [
          100 - data.previous.overallProbability,
          data.previous.koreanMetrics.particleConsistency,
          data.previous.koreanMetrics.styleConsistency,
          data.previous.readability,
          data.previous.sentiment,
        ],
        backgroundColor: theme.colors.secondary + '80',
        borderColor: theme.colors.secondary,
        borderWidth: 1,
      });
    }

    return { labels, datasets };
  },
  optionsFactory: (theme) => ({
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
        beginAtZero: true,
        max: 100,
        ticks: {
          color: theme.text.secondary,
          callback: (value: any) => `${value}점`,
        },
        grid: {
          color: theme.grid.color,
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
  dependencies: [props.data],
});

// HOC로 차트 컴포넌트들 생성
const OverviewChart = withChartWrapper(overviewChartConfig);
const TrendsChart = withChartWrapper(trendsChartConfig);
const MetricsChart = withChartWrapper(metricsChartConfig);

export const ComparisonChart: React.FC<WrappedChartProps<ExtendedComparisonChartProps>> = ({
  data,
  title = "분석 비교",
  comparisonType = 'previous',
  className,
  ...wrapperProps
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'trends' | 'metrics'>('overview');

  // 변화량 계산
  const calculateChange = (current: number, previous?: number) => {
    if (!previous) return null;
    const change = current - previous;
    const percentage = (change / previous) * 100;
    return { absolute: change, percentage, direction: change > 0 ? 'up' : change < 0 ? 'down' : 'same' };
  };

  const changes = data.previous ? {
    overallProbability: calculateChange(data.current.overallProbability, data.previous.overallProbability),
    readability: calculateChange(data.current.readability, data.previous.readability),
    sentiment: calculateChange(data.current.sentiment, data.previous.sentiment),
    particleConsistency: calculateChange(data.current.koreanMetrics.particleConsistency, data.previous.koreanMetrics.particleConsistency),
    styleConsistency: calculateChange(data.current.koreanMetrics.styleConsistency, data.previous.koreanMetrics.styleConsistency),
  } : null;


  // 변화 표시 컴포넌트
  const ChangeIndicator: React.FC<{ change: { absolute: number; percentage: number; direction: string } | null; label: string }> = ({ change, label }) => {
    if (!change) return null;

    const Icon = change.direction === 'up' ? TrendingUp : change.direction === 'down' ? TrendingDown : Minus;
    const colorClass = change.direction === 'up' ? 'text-green-600' : change.direction === 'down' ? 'text-red-600' : 'text-gray-600';

    return (
      <div className="flex items-center gap-2 text-sm">
        <Icon className={cn('w-4 h-4', colorClass)} />
        <span className={colorClass}>
          {Math.abs(change.percentage).toFixed(1)}%
        </span>
        <span className="text-muted-foreground">{label}</span>
      </div>
    );
  };

  return (
    <div className={cn('space-y-6', className)}>
      {/* 탭 네비게이션 */}
      <div className="flex items-center gap-4">
        <div className="flex rounded-lg bg-muted p-1">
          {[
            { id: 'overview', label: '개요', icon: BarChart },
            { id: 'trends', label: '트렌드', icon: Calendar },
            { id: 'metrics', label: '상세', icon: Users },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id as typeof activeTab)}
              className={cn(
                'flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                activeTab === id
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 변화 요약 (이전 데이터가 있는 경우) */}
      {changes && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4"
        >
          <div className="p-4 rounded-lg bg-card border">
            <div className="text-sm font-medium mb-2">AI 확률</div>
            <ChangeIndicator change={changes.overallProbability} label="변화" />
          </div>
          <div className="p-4 rounded-lg bg-card border">
            <div className="text-sm font-medium mb-2">가독성</div>
            <ChangeIndicator change={changes.readability} label="변화" />
          </div>
          <div className="p-4 rounded-lg bg-card border">
            <div className="text-sm font-medium mb-2">감정</div>
            <ChangeIndicator change={changes.sentiment} label="변화" />
          </div>
          <div className="p-4 rounded-lg bg-card border">
            <div className="text-sm font-medium mb-2">조사 일관성</div>
            <ChangeIndicator change={changes.particleConsistency} label="변화" />
          </div>
          <div className="p-4 rounded-lg bg-card border">
            <div className="text-sm font-medium mb-2">문체 일관성</div>
            <ChangeIndicator change={changes.styleConsistency} label="변화" />
          </div>
        </motion.div>
      )}

      {/* 차트 영역 */}
      <ChartContainer
        title={title}
        description={
          activeTab === 'overview' ? '전체 메트릭 비교' :
          activeTab === 'trends' ? '시간별 변화 추이' :
          '상세 메트릭 비교'
        }
      >
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          className="h-96"
        >
          <AnimatePresence mode="wait">
            {activeTab === 'overview' && (
              <OverviewChart
                key="overview"
                data={data}
                comparisonType={comparisonType}
                useContainer={false}
                {...wrapperProps}
              />
            )}
            {activeTab === 'trends' && data.timeSeries && (
              <TrendsChart
                key="trends"
                data={data}
                comparisonType={comparisonType}
                useContainer={false}
                {...wrapperProps}
              />
            )}
            {activeTab === 'metrics' && (
              <MetricsChart
                key="metrics"
                data={data}
                comparisonType={comparisonType}
                useContainer={false}
                {...wrapperProps}
              />
            )}
          </AnimatePresence>
        </motion.div>
      </ChartContainer>

      {/* 추가 인사이트 */}
      {data.previous && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="p-4 rounded-lg bg-muted/50 border"
        >
          <h4 className="font-semibold mb-3">분석 인사이트</h4>
          <div className="space-y-2 text-sm">
            {changes?.overallProbability && Math.abs(changes.overallProbability.percentage) > 5 && (
              <p>
                AI 작성 확률이 {Math.abs(changes.overallProbability.percentage).toFixed(1)}%{' '}
                {changes.overallProbability.direction === 'up' ? '증가' : '감소'}했습니다.
              </p>
            )}
            {changes?.readability && Math.abs(changes.readability.percentage) > 5 && (
              <p>
                가독성이 {Math.abs(changes.readability.percentage).toFixed(1)}%{' '}
                {changes.readability.direction === 'up' ? '향상' : '악화'}되었습니다.
              </p>
            )}
            {!changes?.overallProbability || Math.abs(changes.overallProbability.percentage) <= 5 && (
              <p>이전 분석과 큰 차이가 없습니다. 일관된 품질을 유지하고 있습니다.</p>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
};