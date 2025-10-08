/**
 * AI 검출 결과 컴포넌트
 * AI 작성 확률과 신뢰도를 시각적으로 표시
 */

import { motion } from 'framer-motion';
import { Brain, TrendingUp, Shield, Info } from 'lucide-react';
import { Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  ChartOptions
} from 'chart.js';

// Chart.js 등록
ChartJS.register(ArcElement, Tooltip, Legend);

interface AIDetectionResultProps {
  aiDetection: {
    probability: number;
    confidence: number;
    modelInfo: {
      name: string;
      version: string;
      accuracy: number;
    };
  };
  mode: 'lite' | 'pro';
}

export const AIDetectionResult = ({ aiDetection, mode }: AIDetectionResultProps) => {
  const { probability, confidence, modelInfo } = aiDetection;
  
  // 차트 데이터 설정
  const chartData = {
    labels: ['AI 작성', '인간 작성'],
    datasets: [
      {
        data: [probability * 100, (1 - probability) * 100],
        backgroundColor: [
          probability > 0.7 ? '#ef4444' : probability > 0.3 ? '#f59e0b' : '#10b981',
          '#e5e7eb'
        ],
        borderColor: [
          probability > 0.7 ? '#dc2626' : probability > 0.3 ? '#d97706' : '#059669',
          '#d1d5db'
        ],
        borderWidth: 2,
      }
    ]
  };
  
  const chartOptions: ChartOptions<'doughnut'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          padding: 20,
          usePointStyle: true,
          font: {
            size: 12,
            family: 'Pretendard, sans-serif'
          }
        }
      },
      tooltip: {
        callbacks: {
          label: function(context) {
            return `${context.label}: ${context.parsed.toFixed(1)}%`;
          }
        }
      }
    },
    cutout: '60%',
  };
  
  const getProbabilityLevel = () => {
    if (probability < 0.3) return { level: 'low', label: '낮음', color: 'text-green-600' };
    if (probability < 0.7) return { level: 'medium', label: '중간', color: 'text-yellow-600' };
    return { level: 'high', label: '높음', color: 'text-red-600' };
  };
  
  const getConfidenceLevel = () => {
    if (confidence < 0.6) return { level: 'low', label: '낮음', color: 'text-red-600' };
    if (confidence < 0.8) return { level: 'medium', label: '중간', color: 'text-yellow-600' };
    return { level: 'high', label: '높음', color: 'text-green-600' };
  };
  
  const probabilityLevel = getProbabilityLevel();
  const confidenceLevel = getConfidenceLevel();
  
  return (
    <div className="bg-white rounded-xl border border-neutral-200 p-6 space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
          <Brain className="w-5 h-5 text-blue-600" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-neutral-900">
            AI 검출 결과
          </h3>
          <p className="text-sm text-neutral-600">
            인공지능 작성 가능성 분석
          </p>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* 왼쪽: 차트 */}
        <div className="space-y-4">
          <div className="relative h-48">
            <Doughnut data={chartData} options={chartOptions} />
            
            {/* 차트 중앙 정보 */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <div className={`text-2xl font-bold ${probabilityLevel.color}`}>
                  {(probability * 100).toFixed(1)}%
                </div>
                <div className="text-xs text-neutral-500 mt-1">
                  AI 작성 확률
                </div>
              </div>
            </div>
          </div>
        </div>
        
        {/* 오른쪽: 상세 정보 */}
        <div className="space-y-4">
          {/* AI 작성 확률 */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-neutral-700">
                AI 작성 확률
              </span>
              <span className={`text-sm font-bold ${probabilityLevel.color}`}>
                {probabilityLevel.label}
              </span>
            </div>
            
            <div className="w-full bg-neutral-200 rounded-full h-2">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${probability * 100}%` }}
                transition={{ duration: 1, ease: 'easeOut' }}
                className={`h-2 rounded-full ${
                  probability > 0.7 
                    ? 'bg-red-500' 
                    : probability > 0.3 
                      ? 'bg-yellow-500' 
                      : 'bg-green-500'
                }`}
              />
            </div>
            
            <div className="text-xs text-neutral-500">
              {(probability * 100).toFixed(1)}% 확률로 AI가 작성했을 것으로 추정
            </div>
          </div>
          
          {/* 신뢰도 */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-neutral-700">
                  분석 신뢰도
                </span>
                <Info className="w-4 h-4 text-neutral-400" />
              </div>
              <span className={`text-sm font-bold ${confidenceLevel.color}`}>
                {confidenceLevel.label}
              </span>
            </div>
            
            <div className="w-full bg-neutral-200 rounded-full h-2">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${confidence * 100}%` }}
                transition={{ duration: 1, delay: 0.5, ease: 'easeOut' }}
                className={`h-2 rounded-full ${
                  confidence > 0.8 
                    ? 'bg-green-500' 
                    : confidence > 0.6 
                      ? 'bg-yellow-500' 
                      : 'bg-red-500'
                }`}
              />
            </div>
            
            <div className="text-xs text-neutral-500">
              {(confidence * 100).toFixed(1)}% 신뢰도로 분석 결과를 신뢰할 수 있음
            </div>
          </div>
          
          {/* 모델 정보 */}
          <div className="pt-4 border-t border-neutral-200">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-blue-600" />
                <span className="text-sm font-medium text-neutral-700">
                  검출 모델 정보
                </span>
              </div>
              
              <div className="space-y-1 text-xs text-neutral-600">
                <div className="flex justify-between">
                  <span>모델:</span>
                  <span className="font-medium">{modelInfo.name}</span>
                </div>
                <div className="flex justify-between">
                  <span>버전:</span>
                  <span className="font-medium">{modelInfo.version}</span>
                </div>
                <div className="flex justify-between">
                  <span>정확도:</span>
                  <span className="font-medium">{(modelInfo.accuracy * 100).toFixed(1)}%</span>
                </div>
              </div>
            </div>
          </div>
          
          {/* Pro 모드 추가 정보 */}
          {mode === 'pro' && (
            <div className="pt-4 border-t border-neutral-200">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4 text-purple-600" />
                <span className="text-sm font-medium text-neutral-700">
                  Pro 모드 분석
                </span>
              </div>
              
              <div className="bg-purple-50 rounded-lg p-3">
                <div className="text-xs text-purple-700 space-y-1">
                  <div>✓ 고급 AI 모델 사용</div>
                  <div>✓ 문체 및 감정 분석</div>
                  <div>✓ 상세 개선 제안 제공</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* 해석 가이드 */}
      <div className="bg-neutral-50 rounded-lg p-4">
        <h4 className="text-sm font-semibold text-neutral-900 mb-2">
          결과 해석 가이드
        </h4>
        
        <div className="space-y-1 text-xs text-neutral-600">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-green-500 rounded-full" />
            <span>0-30%: 인간이 작성했을 가능성이 높음</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-yellow-500 rounded-full" />
            <span>30-70%: AI와 인간이 함께 작성했을 가능성</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-red-500 rounded-full" />
            <span>70-100%: AI가 작성했을 가능성이 높음</span>
          </div>
        </div>
      </div>
    </div>
  );
};
