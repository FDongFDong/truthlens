/**
 * 로딩 상태 컴포넌트
 * 분석 결과를 불러오는 동안의 로딩 상태 표시
 */

import { motion } from 'framer-motion';
import { Loader2, FileSearch, Brain, Target } from 'lucide-react';
import { StateIndicator } from '../../../shared/ui/state-indicator';

const loadingSteps = [
  {
    icon: FileSearch,
    label: '결과 찾는 중...',
    description: '캐시된 분석 결과를 찾고 있습니다',
  },
  {
    icon: Brain,
    label: '데이터 처리 중...',
    description: '분석 데이터를 처리하고 있습니다',
  },
  {
    icon: Target,
    label: '결과 준비 중...',
    description: '화면에 표시할 결과를 준비하고 있습니다',
  },
];

export const LoadingState = () => {
  return (
    <div className="max-w-4xl mx-auto">
      <div className="min-h-[60vh] flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center space-y-8"
        >
          {/* 메인 로더 */}
          <StateIndicator
            state="loading"
            message="결과를 불러오고 있습니다"
            description="잠시만 기다려주세요..."
            size="xl"
            layout="centered"
            animation="spin"
          />
          
          {/* 단계별 진행 상황 */}
          <div className="space-y-4">
            {loadingSteps.map((step, index) => (
              <motion.div
                key={step.label}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.3 }}
              >
                <StateIndicator
                  state="loading"
                  message={step.label}
                  description={step.description}
                  customIcon={step.icon}
                  showBackground
                  size="md"
                  layout="horizontal"
                  animation="pulse"
                  className="shadow-sm"
                />
              </motion.div>
            ))}
          </div>
          
          {/* 하단 메시지 */}
          <StateIndicator
            state="info"
            message="프라이버시 보장"
            description="원본 텍스트는 서버에 저장되지 않으며, 해시된 결과만을 안전하게 불러오고 있습니다."
            showBackground
            size="md"
            layout="vertical"
            className="bg-blue-50 border-blue-200"
          />
        </motion.div>
      </div>
    </div>
  );
};
