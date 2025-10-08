/**
 * TruthLens 차트 컴포넌트 데모
 *
 * 의도: 모든 시각화 컴포넌트의 사용법을 보여주는 데모
 * 전제: 샘플 데이터를 사용한 인터랙티브 데모
 * 활용: 개발 중 컴포넌트 테스트 및 문서화 목적
 */

import { useState } from 'react';
import { motion } from 'framer-motion';
// @ts-expect-error -- Radix Tabs types are not bundled in the current build output
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@radix-ui/react-tabs';
import { Button } from '@/shared/ui/button';
// @ts-expect-error -- Slider re-exports are typed via the app build pipeline only
import { Slider } from '@/shared/ui/slider';
// @ts-expect-error -- Switch re-exports are typed via the app build pipeline only
import { Switch } from '@/shared/ui/switch';
import {
  AIProbabilityGauge,
  TextSegmentChart,
  KoreanMetricsChart,
  ProModeCharts,
  ComparisonChart,
  ChartContainer,
} from '../index';

// 샘플 데이터
const sampleSegments = [
  {
    id: '1',
    text: '오늘 날씨가 정말 좋네요. 산책하기 딱 좋은 하루입니다.',
    probability: 15,
    confidence: 'high' as const,
    position: 0,
  },
  {
    id: '2',
    text: '인공지능 기술의 발전으로 인해 다양한 분야에서 혁신이 일어나고 있습니다.',
    probability: 78,
    confidence: 'medium' as const,
    position: 1,
  },
  {
    id: '3',
    text: '한국의 전통 음식은 세계적으로 인정받는 건강식품입니다.',
    probability: 45,
    confidence: 'high' as const,
    position: 2,
  },
  {
    id: '4',
    text: '최근 연구에 따르면 규칙적인 운동이 정신 건강에 매우 긍정적인 영향을 미친다고 합니다.',
    probability: 82,
    confidence: 'low' as const,
    position: 3,
  },
  {
    id: '5',
    text: '우리 회사는 지속가능한 발전을 위해 친환경 정책을 적극적으로 도입하고 있습니다.',
    probability: 35,
    confidence: 'medium' as const,
    position: 4,
  },
];

const sampleKoreanMetrics = {
  particleUsage: {
    frequency: {
      '이/가': 15,
      '을/를': 12,
      '에': 8,
      '에서': 6,
      '으로/로': 7,
      '의': 10,
    },
    consistency: 87,
    naturalness: 92,
  },
  honorifics: {
    level: 'formal' as const,
    consistency: 95,
    violations: [
      { position: 45, expected: '습니다', actual: '해요' },
    ],
  },
  styleDistribution: {
    declarative: 0.7,
    interrogative: 0.1,
    imperative: 0.1,
    exclamatory: 0.1,
  },
  vocabularyDiversity: {
    ttr: 0.75,
    uniqueWords: 150,
    totalWords: 200,
    complexityScore: 68,
  },
};

const sampleProModeData = {
  documentStructure: {
    sections: [
      { id: '1', title: '서론', level: 1, wordCount: 150, aiProbability: 25, subsections: [] },
      { id: '2', title: '본론', level: 1, wordCount: 350, aiProbability: 65, subsections: ['2.1', '2.2'] },
      { id: '3', title: '결론', level: 1, wordCount: 100, aiProbability: 40, subsections: [] },
    ],
    hierarchy: { depth: 2, balance: 85, coherence: 78 },
    flow: { transitions: 72, continuity: 68, progression: 80 },
  },
  sentiment: {
    overall: { polarity: 0.3, subjectivity: 0.6, intensity: 0.7 },
    emotions: {
      joy: 0.4,
      sadness: 0.1,
      anger: 0.05,
      fear: 0.1,
      surprise: 0.2,
      disgust: 0.05,
    },
    tone: 'positive' as const,
  },
  readability: {
    flesch: 65,
    gunningFog: 12,
    sentenceLength: { average: 15, median: 14, std: 5 },
    wordLength: { average: 4.2, median: 4, std: 2.1 },
    readingTime: 3.5,
    grade: 'high' as const,
  },
  recommendations: [
    { id: '1', category: 'style' as const, priority: 'medium' as const, title: '문장 길이 조정', description: '일부 문장이 너무 깁니다.', impact: 70, effort: 'low' as const },
    { id: '2', category: 'clarity' as const, priority: 'high' as const, title: '전문용어 설명', description: '전문용어에 대한 설명을 추가하세요.', impact: 85, effort: 'medium' as const },
    { id: '3', category: 'structure' as const, priority: 'low' as const, title: '단락 구성', description: '단락 간 연결성을 개선하세요.', impact: 60, effort: 'high' as const },
  ],
};

const sampleComparisonData = {
  current: {
    overallProbability: 45,
    koreanMetrics: {
      particleConsistency: 87,
      styleConsistency: 92,
      formalityLevel: 'formal',
    },
    readability: 75,
    sentiment: 68,
  },
  previous: {
    overallProbability: 52,
    koreanMetrics: {
      particleConsistency: 82,
      styleConsistency: 88,
      formalityLevel: 'formal',
    },
    readability: 70,
    sentiment: 65,
    timestamp: '2024-01-15T10:00:00Z',
  },
  timeSeries: [
    { timestamp: '2024-01-01T00:00:00Z', overallProbability: 60, readability: 68, sentiment: 62 },
    { timestamp: '2024-01-05T00:00:00Z', overallProbability: 55, readability: 70, sentiment: 64 },
    { timestamp: '2024-01-10T00:00:00Z', overallProbability: 48, readability: 72, sentiment: 66 },
    { timestamp: '2024-01-15T00:00:00Z', overallProbability: 45, readability: 75, sentiment: 68 },
  ],
};

export const ChartsDemo: React.FC = () => {
  const [aiProbability, setAIProbability] = useState(45);
  const [confidence, setConfidence] = useState<'low' | 'medium' | 'high'>('medium');
  const [animationEnabled, setAnimationEnabled] = useState(true);
  const [darkMode, setDarkMode] = useState(false);

  const handleSegmentClick = (segmentId: string) => {
    console.log('Segment clicked:', segmentId);
  };

  const handleSegmentHover = (segmentId: string | null) => {
    console.log('Segment hovered:', segmentId);
  };

  return (
    <div className={`min-h-screen p-6 transition-colors ${darkMode ? 'dark' : ''}`}>
      <div className="max-w-7xl mx-auto space-y-8">
        {/* 헤더 */}
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold text-foreground">
            TruthLens 차트 컴포넌트 데모
          </h1>
          <p className="text-lg text-muted-foreground">
            AI 텍스트 검출 결과를 위한 시각화 컴포넌트들을 살펴보세요
          </p>
        </div>

        {/* 컨트롤 패널 */}
        <div className="flex flex-wrap gap-4 p-4 bg-card rounded-lg border">
          <div className="flex items-center gap-2">
            <label>AI 확률:</label>
            <Slider
              value={[aiProbability]}
              onValueChange={([value]: number[]) => setAIProbability(value)}
              max={100}
              step={1}
              className="w-32"
            />
            <span>{aiProbability}%</span>
          </div>

          <div className="flex items-center gap-2">
            <label>신뢰도:</label>
            <select
              value={confidence}
              onChange={(e) => setConfidence(e.target.value as typeof confidence)}
              className="px-2 py-1 border rounded"
            >
              <option value="low">낮음</option>
              <option value="medium">보통</option>
              <option value="high">높음</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Switch
              checked={animationEnabled}
              onCheckedChange={setAnimationEnabled}
            />
            <label>애니메이션</label>
          </div>

          <div className="flex items-center gap-2">
            <Switch
              checked={darkMode}
              onCheckedChange={setDarkMode}
            />
            <label>다크 모드</label>
          </div>
        </div>

        {/* 차트 데모 */}
        <Tabs defaultValue="gauge" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="gauge">게이지</TabsTrigger>
            <TabsTrigger value="segments">세그먼트</TabsTrigger>
            <TabsTrigger value="korean">한국어</TabsTrigger>
            <TabsTrigger value="pro">Pro 모드</TabsTrigger>
            <TabsTrigger value="comparison">비교</TabsTrigger>
          </TabsList>

          <TabsContent value="gauge">
            <ChartContainer
              title="AI 확률 게이지 차트"
              description="반원형 게이지로 AI 작성 확률을 시각화합니다"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 p-6">
                <AIProbabilityGauge
                  value={aiProbability}
                  label="전체 확률"
                  size="sm"
                  confidence={confidence}
                  animated={animationEnabled}
                />
                <AIProbabilityGauge
                  value={aiProbability}
                  label="전체 확률"
                  size="md"
                  confidence={confidence}
                  animated={animationEnabled}
                />
                <AIProbabilityGauge
                  value={aiProbability}
                  label="전체 확률"
                  size="lg"
                  confidence={confidence}
                  animated={animationEnabled}
                />
                <AIProbabilityGauge
                  value={aiProbability}
                  label="전체 확률"
                  size="xl"
                  confidence={confidence}
                  animated={animationEnabled}
                />
              </div>
            </ChartContainer>
          </TabsContent>

          <TabsContent value="segments">
            <ChartContainer
              title="텍스트 세그먼트 분석"
              description="문장별 AI 확률을 하이라이팅으로 표시합니다"
            >
              <TextSegmentChart
                segments={sampleSegments}
                onSegmentClick={handleSegmentClick}
                onSegmentHover={handleSegmentHover}
              />
            </ChartContainer>
          </TabsContent>

          <TabsContent value="korean">
            <ChartContainer
              title="한국어 특화 메트릭"
              description="조사, 높임법, 문체 등 한국어 특성을 분석합니다"
            >
              <KoreanMetricsChart data={sampleKoreanMetrics} />
            </ChartContainer>
          </TabsContent>

          <TabsContent value="pro">
            <ChartContainer
              title="Pro 모드 고급 분석"
              description="문서 구조, 감정, 가독성 등을 종합적으로 분석합니다"
            >
              <ProModeCharts data={sampleProModeData} />
            </ChartContainer>
          </TabsContent>

          <TabsContent value="comparison">
            <ChartContainer
              title="비교 분석"
              description="이전 분석과의 비교 및 시간별 변화를 보여줍니다"
            >
              <ComparisonChart
                data={sampleComparisonData}
                title="분석 결과 비교"
              />
            </ChartContainer>
          </TabsContent>
        </Tabs>

        {/* 기능 설명 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          <div className="p-6 bg-card rounded-lg border">
            <h3 className="text-lg font-semibold mb-3">반응형 디자인</h3>
            <p className="text-sm text-muted-foreground">
              모든 차트는 화면 크기에 따라 자동으로 크기가 조정됩니다.
              모바일부터 데스크톱까지 최적화된 경험을 제공합니다.
            </p>
          </div>

          <div className="p-6 bg-card rounded-lg border">
            <h3 className="text-lg font-semibold mb-3">접근성 지원</h3>
            <p className="text-sm text-muted-foreground">
              WCAG 2.1 AA 표준을 준수하며, 키보드 네비게이션과
              스크린 리더를 완전히 지원합니다.
            </p>
          </div>

          <div className="p-6 bg-card rounded-lg border">
            <h3 className="text-lg font-semibold mb-3">테마 지원</h3>
            <p className="text-sm text-muted-foreground">
              라이트/다크 테마를 자동으로 감지하고 적용합니다.
              색상 대비도 WCAG 기준에 맞춰 최적화됩니다.
            </p>
          </div>

          <div className="p-6 bg-card rounded-lg border">
            <h3 className="text-lg font-semibold mb-3">애니메이션</h3>
            <p className="text-sm text-muted-foreground">
              부드러운 애니메이션으로 데이터 변화를 시각적으로 표현합니다.
              성능 최적화와 접근성을 모두 고려합니다.
            </p>
          </div>

          <div className="p-6 bg-card rounded-lg border">
            <h3 className="text-lg font-semibold mb-3">인터랙션</h3>
            <p className="text-sm text-muted-foreground">
              호버, 클릭, 확대/축소 등 다양한 인터랙션을 지원합니다.
              상세 정보는 툴팁으로 제공됩니다.
            </p>
          </div>

          <div className="p-6 bg-card rounded-lg border">
            <h3 className="text-lg font-semibold mb-3">내보내기</h3>
            <p className="text-sm text-muted-foreground">
              PNG, PDF, SVG 형식으로 차트를 내보낼 수 있습니다.
              고해상도 출력을 지원합니다.
            </p>
          </div>
        </motion.div>

        {/* 푸터 */}
        <div className="text-center text-muted-foreground">
          <p>TruthLens v1.0 - AI 텍스트 검출 시각화 컴포넌트</p>
        </div>
      </div>
    </div>
  );
};
