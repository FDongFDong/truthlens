/**
 * AI 작성 확률 게이지 차트 컴포넌트
 *
 * 의도: AI 작성 확률을 직관적인 게이지 형태로 시각화
 * 전제: Chart.js와 react-chartjs-2를 사용한 반원형 게이지
 * 한계: 복잡한 커스텀 디자인은 SVG로 별도 구현 필요
 * 대안: D3.js나 커스텀 SVG로 더 세밀한 제어 가능
 */

import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  ChartOptions,
  Plugin,
} from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import { motion } from 'framer-motion';
import { cn, formatPercent, getProbabilityColor } from '../lib/utils';

ChartJS.register(ArcElement, Tooltip, Legend);

interface AIProbabilityGaugeProps {
  probability: number; // 0-1 범위
  confidence: number; // 0-1 범위
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  animated?: boolean;
  showDetails?: boolean;
}

// 중앙 텍스트 표시를 위한 커스텀 플러그인
const centerTextPlugin: Plugin<'doughnut'> = {
  id: 'centerText',
  beforeDatasetsDraw(chart) {
    const { ctx, data } = chart;
    const centerX = chart.getDatasetMeta(0).data[0].x;
    const centerY = chart.getDatasetMeta(0).data[0].y;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // 확률 값 표시
    const probability = (data.datasets?.[0].data[0] as number) || 0;
    ctx.font = 'bold 24px Inter, system-ui, sans-serif';
    ctx.fillStyle = '#1f2937';
    ctx.fillText(`${Math.round(probability)}%`, centerX, centerY - 8);

    // "AI 작성 확률" 라벨
    ctx.font = '12px Inter, system-ui, sans-serif';
    ctx.fillStyle = '#6b7280';
    ctx.fillText('AI 작성 확률', centerX, centerY + 12);

    ctx.restore();
  },
};

export function AIProbabilityGauge({
  probability,
  confidence,
  size = 'md',
  className,
  animated = true,
  showDetails = true,
}: AIProbabilityGaugeProps) {
  const probabilityPercent = probability * 100;
  const confidencePercent = confidence * 100;

  // 크기별 설정
  const sizeConfig = {
    sm: { width: 200, height: 120, fontSize: '18px' },
    md: { width: 280, height: 160, fontSize: '24px' },
    lg: { width: 360, height: 200, fontSize: '32px' },
  };

  const config = sizeConfig[size];

  // 확률에 따른 색상 결정
  const getGaugeColor = (prob: number): string => {
    if (prob < 30) return '#10b981'; // green-500
    if (prob < 70) return '#f59e0b'; // amber-500
    return '#ef4444'; // red-500
  };

  const gaugeColor = getGaugeColor(probabilityPercent);

  const data = {
    datasets: [
      {
        data: [probabilityPercent, 100 - probabilityPercent],
        backgroundColor: [gaugeColor, '#f3f4f6'],
        borderWidth: 0,
        cutout: '70%',
        circumference: 180,
        rotation: 270,
      },
    ],
  };

  const options: ChartOptions<'doughnut'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        enabled: false,
      },
    },
    animation: animated ? {
      animateRotate: true,
      duration: 1500,
      easing: 'easeOutCubic',
    } : false,
  };

  return (
    <motion.div
      initial={animated ? { opacity: 0, scale: 0.8 } : {}}
      animate={animated ? { opacity: 1, scale: 1 } : {}}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      className={cn('relative flex flex-col items-center', className)}
    >
      <div
        className="relative"
        style={{ width: config.width, height: config.height }}
      >
        <Doughnut
          data={data}
          options={options}
          plugins={[centerTextPlugin]}
        />
      </div>

      {showDetails && (
        <motion.div
          initial={animated ? { opacity: 0, y: 10 } : {}}
          animate={animated ? { opacity: 1, y: 0 } : {}}
          transition={{ delay: 0.3, duration: 0.4 }}
          className="mt-4 text-center space-y-2"
        >
          <div className="flex items-center justify-center gap-4 text-sm">
            <div className="flex items-center gap-1">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: gaugeColor }}
              />
              <span className="text-muted-foreground">
                AI 작성: {formatPercent(probability)}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-3 h-3 rounded-full bg-gray-300" />
              <span className="text-muted-foreground">
                인간 작성: {formatPercent(1 - probability)}
              </span>
            </div>
          </div>

          <div className={cn('text-sm font-medium', getProbabilityColor(probability))}>
            {probability < 0.3 && '인간이 작성했을 가능성이 높습니다'}
            {probability >= 0.3 && probability < 0.7 && '판단하기 어려운 영역입니다'}
            {probability >= 0.7 && 'AI가 작성했을 가능성이 높습니다'}
          </div>

          <div className="text-xs text-muted-foreground">
            신뢰도: {formatPercent(confidence)} •
            {confidence > 0.8 ? ' 매우 높음' : confidence > 0.6 ? ' 높음' : ' 보통'}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}