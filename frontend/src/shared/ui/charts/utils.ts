/**
 * 차트 유틸리티 함수들
 *
 * 의도: 차트 데이터 처리, 내보내기, 변환 등의 공통 기능 제공
 * 전제: Chart.js와 Canvas API 활용
 */

import type { ExportOptions } from './types';

/**
 * 차트 데이터 정규화
 */
export const normalizeChartData = (value: number, min: number = 0, max: number = 100): number => {
  return Math.max(min, Math.min(max, value));
};

/**
 * 색상 변환 유틸리티
 */
export const hexToRgba = (hex: string, alpha: number = 1): string => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return `rgba(0, 0, 0, ${alpha})`;

  const r = parseInt(result[1], 16);
  const g = parseInt(result[2], 16);
  const b = parseInt(result[3], 16);

  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

/**
 * 그라디언트 생성
 */
export const createGradient = (
  ctx: CanvasRenderingContext2D,
  colors: string[],
  x0: number = 0,
  y0: number = 0,
  x1: number = 0,
  y1: number = 100
): CanvasGradient => {
  const gradient = ctx.createLinearGradient(x0, y0, x1, y1);

  colors.forEach((color, index) => {
    gradient.addColorStop(index / (colors.length - 1), color);
  });

  return gradient;
};

/**
 * 데이터 포인트 포맷팅
 */
export const formatDataPoint = (value: number, type: 'percentage' | 'decimal' | 'integer' = 'integer'): string => {
  switch (type) {
    case 'percentage':
      return `${Math.round(value)}%`;
    case 'decimal':
      return value.toFixed(2);
    case 'integer':
      return Math.round(value).toString();
    default:
      return value.toString();
  }
};

/**
 * 차트 애니메이션 이징 함수들
 */
export const easingFunctions = {
  linear: (t: number): number => t,
  easeInQuad: (t: number): number => t * t,
  easeOutQuad: (t: number): number => t * (2 - t),
  easeInOutQuad: (t: number): number => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t,
  easeInCubic: (t: number): number => t * t * t,
  easeOutCubic: (t: number): number => --t * t * t + 1,
  easeInOutCubic: (t: number): number =>
    t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1,
  smoothstep: (t: number): number => t * t * (3 - 2 * t),
};

/**
 * 통계 계산 함수들
 */
export const calculateStats = (data: number[]) => {
  if (data.length === 0) return { mean: 0, median: 0, std: 0, min: 0, max: 0 };

  const sorted = [...data].sort((a, b) => a - b);
  const sum = data.reduce((acc, val) => acc + val, 0);
  const mean = sum / data.length;

  const median = data.length % 2 === 0
    ? (sorted[data.length / 2 - 1] + sorted[data.length / 2]) / 2
    : sorted[Math.floor(data.length / 2)];

  const variance = data.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / data.length;
  const std = Math.sqrt(variance);

  return {
    mean,
    median,
    std,
    min: sorted[0],
    max: sorted[sorted.length - 1],
  };
};

/**
 * 차트 내보내기 함수들
 */
export const exportChart = async (
  element: HTMLElement,
  options: ExportOptions
): Promise<void> => {
  const { format, filename = 'chart', quality = 0.8, width, height } = options;

  try {
    switch (format) {
      case 'png':
        await exportAsPNG(element, filename, quality, width, height);
        break;
      case 'pdf':
        await exportAsPDF(element, filename, width, height);
        break;
      case 'svg':
        await exportAsSVG(element, filename);
        break;
      case 'csv':
        await exportAsCSV(element, filename);
        break;
      default:
        throw new Error(`Unsupported format: ${format}`);
    }
  } catch (error) {
    console.error('Export failed:', error);
    throw error;
  }
};

/**
 * PNG 내보내기 (브라우저 기본 기능 사용)
 */
const exportAsPNG = async (
  element: HTMLElement,
  filename: string,
  quality: number,
  width?: number,
  height?: number
): Promise<void> => {
  // html2canvas 대신 기본 Canvas API 사용
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  if (!ctx) throw new Error('Canvas context not available');

  // 기본적인 스크린샷 기능 (실제 구현은 html2canvas 라이브러리 필요)
  console.log('PNG export requested:', { filename, quality, width, height });
  console.warn('PNG 내보내기는 추후 구현 예정입니다.');
  // TODO: html2canvas 라이브러리를 사용하여 실제 PNG 내보내기 구현
};

/**
 * PDF 내보내기 (브라우저 인쇄 기능 사용)
 */
const exportAsPDF = async (
  element: HTMLElement,
  filename: string,
  width?: number,
  height?: number
): Promise<void> => {
  // 브라우저 인쇄 기능으로 대체
  console.log('PDF export requested:', { filename, width, height });
  window.print();
};

/**
 * SVG 내보내기 (기본 구현)
 */
const exportAsSVG = async (element: HTMLElement, filename: string): Promise<void> => {
  // SVG 내보내기는 차트 라이브러리에 따라 다르게 구현 필요
  // 여기서는 기본적인 HTML을 SVG로 변환하는 방식 사용
  const serializer = new XMLSerializer();
  const svgElement = element.querySelector('svg');

  if (!svgElement) {
    throw new Error('No SVG element found');
  }

  const svgString = serializer.serializeToString(svgElement);
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });

  const link = document.createElement('a');
  link.download = `${filename}.svg`;
  link.href = URL.createObjectURL(blob);
  link.click();

  URL.revokeObjectURL(link.href);
};

/**
 * CSV 내보내기 (차트 데이터 추출 필요)
 */
const exportAsCSV = async (element: HTMLElement, filename: string): Promise<void> => {
  // 이 함수는 차트 컴포넌트에서 데이터를 전달받아 구현해야 함
  // 현재는 기본 템플릿만 제공
  const csvContent = 'Date,Value\n2024-01-01,100\n2024-01-02,200';

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
  const link = document.createElement('a');
  link.download = `${filename}.csv`;
  link.href = URL.createObjectURL(blob);
  link.click();

  URL.revokeObjectURL(link.href);
};

/**
 * 반응형 차트 크기 계산
 */
export const calculateResponsiveSize = (
  containerWidth: number,
  containerHeight: number,
  aspectRatio: number = 16 / 9,
  minWidth: number = 200,
  maxWidth: number = 800
): { width: number; height: number } => {
  let width = Math.min(Math.max(containerWidth, minWidth), maxWidth);
  let height = width / aspectRatio;

  // 컨테이너 높이 제한 확인
  if (height > containerHeight) {
    height = containerHeight;
    width = height * aspectRatio;
  }

  return { width: Math.floor(width), height: Math.floor(height) };
};

/**
 * 색상 접근성 검사
 */
export const checkColorContrast = (color1: string, color2: string): number => {
  // WCAG 색상 대비 계산 (간단한 버전)
  const getLuminance = (hex: string): number => {
    const rgb = hexToRgb(hex);
    if (!rgb) return 0;

    const { r, g, b } = rgb;
    const rsRGB = r / 255;
    const gsRGB = g / 255;
    const bsRGB = b / 255;

    const rLinear = rsRGB <= 0.03928 ? rsRGB / 12.92 : Math.pow((rsRGB + 0.055) / 1.055, 2.4);
    const gLinear = gsRGB <= 0.03928 ? gsRGB / 12.92 : Math.pow((gsRGB + 0.055) / 1.055, 2.4);
    const bLinear = bsRGB <= 0.03928 ? bsRGB / 12.92 : Math.pow((bsRGB + 0.055) / 1.055, 2.4);

    return 0.2126 * rLinear + 0.7152 * gLinear + 0.0722 * bLinear;
  };

  const l1 = getLuminance(color1);
  const l2 = getLuminance(color2);

  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};

/**
 * HEX를 RGB로 변환
 */
const hexToRgb = (hex: string): { r: number; g: number; b: number } | null => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null;
};

/**
 * 디바운스 유틸리티
 */
export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout;

  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

/**
 * 쓰로틀 유틸리티
 */
export const throttle = <T extends (...args: any[]) => any>(
  func: T,
  limit: number
): ((...args: Parameters<T>) => void) => {
  let inThrottle: boolean;

  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
};

/**
 * 로컬 스토리지에 차트 설정 저장/로드
 */
export const saveChartSettings = (chartId: string, settings: Record<string, any>): void => {
  try {
    localStorage.setItem(`truthlens-chart-${chartId}`, JSON.stringify(settings));
  } catch (error) {
    console.warn('Failed to save chart settings:', error);
  }
};

export const loadChartSettings = (chartId: string): Record<string, any> | null => {
  try {
    const saved = localStorage.getItem(`truthlens-chart-${chartId}`);
    return saved ? JSON.parse(saved) : null;
  } catch (error) {
    console.warn('Failed to load chart settings:', error);
    return null;
  }
};