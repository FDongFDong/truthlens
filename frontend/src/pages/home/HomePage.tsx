/**
 * TruthLens 홈페이지 컴포넌트
 * 랜딩 페이지와 서비스 소개
 */

import {
  BarChart3,
  Shield,
  Zap,
  Clock,
  Target
} from 'lucide-react';
import { Button } from '../../shared/ui/button';
import { AnalyzeButton } from '../../shared/ui/navigation-button';
import { motion } from 'framer-motion';

const features = [
  {
    icon: Shield,
    title: '프라이버시 우선',
    description: '원본 텍스트는 저장하지 않고 SHA-256 해시만 사용하여 개인정보를 보호합니다.',
    color: 'text-green-600',
    bg: 'bg-green-50',
  },
  {
    icon: Zap,
    title: '빠른 분석',
    description: 'Lite 모드 2초, Pro 모드 5초 이내로 정확한 분석 결과를 제공합니다.',
    color: 'text-yellow-600',
    bg: 'bg-yellow-50',
  },
  {
    icon: Target,
    title: '한국어 특화',
    description: '한국어의 조사, 높임법, 문체 등을 고려한 정밀한 AI 텍스트 검출을 제공합니다.',
    color: 'text-blue-600',
    bg: 'bg-blue-50',
  },
];

const stats = [
  {
    value: '99.2%',
    label: '정확도',
    description: 'AI 검출 정확도',
  },
  {
    value: '<2초',
    label: '응답시간',
    description: 'Lite 모드 평균',
  },
  {
    value: '100%',
    label: '프라이버시',
    description: '원본 비저장',
  },
];

export const HomePage = () => {
  return (
    <div className="space-y-16">
      {/* 히어로 섹션 */}
      <section className="text-center py-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-4xl mx-auto"
        >
          <div className="mb-8">
            <div className="inline-flex items-center gap-2 bg-primary-50 text-primary-700 px-4 py-2 rounded-full text-sm font-medium mb-6">
              <BarChart3 className="w-4 h-4" />
              한국어 AI 텍스트 검출 서비스
            </div>

            <h1 className="text-5xl md:text-6xl font-bold text-neutral-900 mb-6 break-keep">
              AI가 작성한
              <span className="text-primary-600">한국어</span>를 <br />
              정확히 찾아냅니다
            </h1>

            <p className="text-xl text-neutral-600 mb-8 break-keep leading-relaxed">
              고도화된 AI 모델로 한국어 텍스트의 AI 작성 확률을 분석하고,<br />
              더욱 자연스러운 글쓰기를 위한 개선 제안을 제공합니다.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <AnalyzeButton
              mode="lite"
              size="lg"
              text="분석 시작하기"
              className="px-8 py-4 text-lg"
            />

            <Button
              variant="outline"
              size="lg"
              className="px-8 py-4 text-lg"
              onClick={() => {
                document.getElementById('features')?.scrollIntoView({
                  behavior: 'smooth'
                });
              }}
            >
              서비스 소개
            </Button>
          </div>
        </motion.div>
      </section>

      {/* 통계 섹션 */}
      <section className="bg-white rounded-2xl p-8 shadow-sm border border-neutral-200">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              className="text-center"
            >
              <div className="text-4xl font-bold text-primary-600 mb-2">
                {stat.value}
              </div>
              <div className="text-lg font-semibold text-neutral-900 mb-1">
                {stat.label}
              </div>
              <div className="text-sm text-neutral-500">
                {stat.description}
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 기능 소개 */}
      <section id="features" className="py-16">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-neutral-900 mb-4">
            왜 TruthLens를 선택해야 할까요?
          </h2>
          <p className="text-lg text-neutral-600 break-keep">
            프라이버시를 보호하면서 정확한 분석을 제공하는 3가지 이유
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.2 }}
                className="bg-white rounded-xl p-6 shadow-sm border border-neutral-200 hover:shadow-md transition-shadow"
              >
                <div className={`inline-flex items-center justify-center w-12 h-12 rounded-lg ${feature.bg} mb-4`}>
                  <Icon className={`w-6 h-6 ${feature.color}`} />
                </div>

                <h3 className="text-xl font-semibold text-neutral-900 mb-3">
                  {feature.title}
                </h3>

                <p className="text-neutral-600 leading-relaxed break-keep">
                  {feature.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* CTA 섹션 */}
      <section className="bg-primary-50 rounded-2xl p-8 md:p-12 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <h3 className="text-2xl md:text-3xl font-bold text-neutral-900 mb-4">
            지금 바로 텍스트를 분석해보세요
          </h3>

          <p className="text-lg text-neutral-600 mb-8 break-keep">
            간단한 클릭으로 AI 작성 확률을 확인하고 글쓰기 능력을 향상시키세요.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <AnalyzeButton
              mode="lite"
              icon={Clock}
              text="Lite 모드 (2초)"
              size="lg"
              className="px-8 py-4"
            />

            <AnalyzeButton
              mode="pro"
              icon={Target}
              text="Pro 모드 (5초)"
              variant="outline"
              size="lg"
              className="px-8 py-4"
            />
          </div>

          <p className="text-sm text-neutral-500 mt-4">
            ✨ 무료로 이용하실 수 있습니다
          </p>
        </motion.div>
      </section>
    </div>
  );
};

export default HomePage;