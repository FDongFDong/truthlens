/**
 * AI 확률 게이지 차트 컴포넌트
 *
 * 의도: AI 작성 확률을 반원형 게이지로 시각화
 * 전제: 0-100% 값을 색상 구간별로 표시 (녹색/노랑/빨강)
 * 기능: 애니메이션, 신뢰도 표시, 접근성 지원
 */

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/shared/utils';
import { useChartTheme } from './hooks/useChartTheme';
import { useAnimatedValue } from './hooks/useChartAnimation';
import { useChartResize } from './hooks/useChartResize';
import { getRiskColor, getRiskGradient, getConfidenceOpacity } from './config';
import type { GaugeChartProps } from './types';

export const AIProbabilityGauge: React.FC<GaugeChartProps> = ({
  value,
  label,
  size = 'md',
  showValue = true,
  animated = true,
  confidence = 'medium',
  className,
  onValueChange,
}) => {
  const theme = useChartTheme();
  const { dimensions } = useChartResize({ baseSize: size, responsive: true });
  const animatedValue = useAnimatedValue(animated ? value : value, animated ? 1500 : 0);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isHovered, setIsHovered] = useState(false);

  // 게이지 설정
  const centerX = dimensions.width / 2;
  const centerY = dimensions.height * 0.8; // 하단에서 20% 위치
  const radius = Math.min(dimensions.width, dimensions.height) * 0.35;
  const strokeWidth = radius * 0.15;

  const startAngle = Math.PI; // 180도 (왼쪽)
  const endAngle = 0; // 0도 (오른쪽)
  const valueAngle = startAngle + (endAngle - startAngle) * (animatedValue / 100);

  // 위험도 계산
  const riskLevel = value <= 30 ? 'safe' : value <= 70 ? 'caution' : 'critical';
  const gaugeColor = getRiskColor(value, theme);
  const gradient = getRiskGradient(value, theme);
  const opacity = getConfidenceOpacity(confidence);

  // 캔버스 그리기
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 고해상도 지원
    const pixelRatio = window.devicePixelRatio || 1;
    canvas.width = dimensions.width * pixelRatio;
    canvas.height = dimensions.height * pixelRatio;
    ctx.scale(pixelRatio, pixelRatio);

    // 캔버스 클리어
    ctx.clearRect(0, 0, dimensions.width, dimensions.height);

    // 배경 호 그리기
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, startAngle, endAngle);
    ctx.strokeStyle = theme.grid.color;
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = 'round';
    ctx.stroke();

    // 그라디언트 생성
    const gradientFill = ctx.createLinearGradient(
      centerX - radius, centerY,
      centerX + radius, centerY
    );
    gradientFill.addColorStop(0, gradient[0]);
    gradientFill.addColorStop(1, gradient[1]);

    // 값 호 그리기
    if (animatedValue > 0) {
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, startAngle, valueAngle);
      ctx.strokeStyle = gradientFill;
      ctx.lineWidth = strokeWidth;
      ctx.lineCap = 'round';
      ctx.globalAlpha = opacity;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 구간별 마커 그리기
    const markers = [30, 70, 90];
    markers.forEach(markerValue => {
      const markerAngle = startAngle + (endAngle - startAngle) * (markerValue / 100);
      const innerRadius = radius - strokeWidth / 2 - 5;
      const outerRadius = radius + strokeWidth / 2 + 5;

      ctx.beginPath();
      ctx.moveTo(
        centerX + Math.cos(markerAngle) * innerRadius,
        centerY + Math.sin(markerAngle) * innerRadius
      );
      ctx.lineTo(
        centerX + Math.cos(markerAngle) * outerRadius,
        centerY + Math.sin(markerAngle) * outerRadius
      );
      ctx.strokeStyle = theme.text.secondary;
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // 중심점 그리기
    ctx.beginPath();
    ctx.arc(centerX, centerY, 6, 0, 2 * Math.PI);
    ctx.fillStyle = theme.text.primary;
    ctx.fill();

    // 포인터 그리기
    if (animatedValue > 0) {
      const pointerLength = radius - strokeWidth / 2;
      const pointerX = centerX + Math.cos(valueAngle) * pointerLength;
      const pointerY = centerY + Math.sin(valueAngle) * pointerLength;

      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.lineTo(pointerX, pointerY);
      ctx.strokeStyle = theme.text.primary;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();

      // 포인터 끝 점
      ctx.beginPath();
      ctx.arc(pointerX, pointerY, 4, 0, 2 * Math.PI);
      ctx.fillStyle = gaugeColor;
      ctx.fill();
    }
  }, [animatedValue, dimensions, theme, gradient, opacity, centerX, centerY, radius, strokeWidth, valueAngle, startAngle, endAngle, gaugeColor]);

  // 신뢰도 표시 컴포넌트
  const ConfidenceIndicator = () => (
    <div className="flex items-center gap-1 text-xs text-muted-foreground">
      <span>신뢰도:</span>
      <div className="flex gap-1">
        {[1, 2, 3].map(level => (
          <div
            key={level}
            className={cn(
              'h-2 w-2 rounded-full',
              level <= (confidence === 'high' ? 3 : confidence === 'medium' ? 2 : 1)
                ? 'bg-current'
                : 'bg-current/30'
            )}
          />
        ))}
      </div>
    </div>
  );

  return (
    <motion.div
      className={cn('relative flex flex-col items-center', className)}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      whileHover={{ scale: isHovered ? 1.02 : 1 }}
      transition={{ duration: 0.2 }}
    >
      {/* 캔버스 */}
      <canvas
        ref={canvasRef}
        width={dimensions.width}
        height={dimensions.height}
        className="cursor-pointer"
        style={{
          width: dimensions.width,
          height: dimensions.height,
          filter: isHovered ? 'drop-shadow(0 4px 8px rgba(0,0,0,0.15))' : undefined,
        }}
        onClick={() => onValueChange?.(value)}
        role="img"
        aria-label={`AI 작성 확률: ${Math.round(animatedValue)}%, 신뢰도: ${confidence}`}
      />

      {/* 값 표시 */}
      {showValue && (
        <motion.div
          className="absolute flex flex-col items-center"
          style={{
            top: centerY + strokeWidth,
            left: '50%',
            transform: 'translateX(-50%)'
          }}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: animated ? 0.5 : 0 }}
        >
          <span className="text-3xl font-bold" style={{ color: gaugeColor }}>
            {Math.round(animatedValue)}%
          </span>
          {label && (
            <span className="text-sm text-muted-foreground font-medium">
              {label}
            </span>
          )}
        </motion.div>
      )}

      {/* 구간 레이블 */}
      <div className="mt-4 flex justify-between w-full text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-green-500" />
          안전 (0-30%)
        </span>
        <span className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-orange-500" />
          주의 (30-70%)
        </span>
        <span className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-red-500" />
          위험 (70-100%)
        </span>
      </div>

      {/* 신뢰도 표시기 */}
      <div className="mt-2">
        <ConfidenceIndicator />
      </div>

      {/* 스크린 리더용 상세 정보 */}
      <div className="sr-only">
        AI 작성 확률 게이지. 현재 값: {Math.round(animatedValue)}퍼센트.
        위험도: {riskLevel === 'safe' ? '안전' : riskLevel === 'caution' ? '주의' : '위험'}.
        신뢰도: {confidence === 'high' ? '높음' : confidence === 'medium' ? '보통' : '낮음'}.
      </div>
    </motion.div>
  );
};