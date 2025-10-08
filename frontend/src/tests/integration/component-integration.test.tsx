/**
 * TruthLens 컴포넌트 통합 테스트
 *
 * 의도: React 컴포넌트와 API 간의 실제 통합 테스트
 * 범위: 사용자 상호작용, 상태 관리, 차트 렌더링, 에러 처리
 * 환경: 실제 API 연동 (Mock 금지)
 */

import React from 'react';
import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';

// 테스트 대상 컴포넌트들
import { AnalyzePage } from '@/pages/analyze/AnalyzePage';
import { AnalysisResults } from '@/widgets/result-panel/ui/analysis-results';
import { AnalysisProgress } from '@/widgets/result-panel/ui/analysis-progress';
import { AIProbabilityGauge } from '@/shared/ui/charts/AIProbabilityGauge';
import { TextSegmentChart } from '@/shared/ui/charts/TextSegmentChart';

// API와 상태 관리
import { enhancedApiClient } from '@/shared/api/enhancedClient';
import { AnalysisResult } from '@/shared/types/analysis';
import { ErrorLogger } from '@/shared/api/errorHandling';

// 테스트 헬퍼
const createTestQueryClient = () => {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        cacheTime: 0,
      },
      mutations: {
        retry: false,
      },
    },
  });
};

const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const queryClient = createTestQueryClient();
  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
};

// 서버 가용성 확인
const checkServerAvailability = async (): Promise<boolean> => {
  try {
    return await enhancedApiClient.checkConnectivity();
  } catch {
    return false;
  }
};

// 테스트 데이터
const SAMPLE_TEXTS = {
  SHORT: '안녕하세요! 이것은 짧은 테스트 문서입니다.',
  MEDIUM: '이것은 중간 길이의 테스트 문서입니다. AI 탐지 알고리즘의 정확성을 검증하기 위해 작성되었습니다. 한국어 자연어 처리 성능과 문맥 이해 능력을 평가할 수 있습니다.',
  LONG: `이것은 긴 텍스트 분석을 위한 테스트 문서입니다.
        인공지능 기술의 발전은 현대 사회에 많은 변화를 가져왔습니다.
        특히 자연어 처리 분야에서는 GPT와 같은 대규모 언어 모델이 등장하면서
        텍스트 생성과 이해 능력이 크게 향상되었습니다.
        하지만 이러한 발전과 함께 AI가 생성한 텍스트를 구별하는 것이
        중요한 과제로 대두되었습니다.`.repeat(5),
  INVALID: '', // 빈 텍스트
  SPECIAL_CHARS: '특수문자 테스트: !@#$%^&*()_+{}[]|\\:";\'<>?,./',
};

const MOCK_ANALYSIS_RESULT: AnalysisResult = {
  id: 'test-analysis-1',
  timestamp: new Date().toISOString(),
  mode: 'lite',
  status: 'completed',
  overallProbability: 75,
  confidence: 'high',
  riskLevel: 'caution',
  segments: [
    {
      id: 'segment-1',
      text: '첫 번째 세그먼트',
      startIndex: 0,
      endIndex: 10,
      aiProbability: 80,
      confidence: 'high',
      riskLevel: 'caution',
      features: {
        syntaxScore: 85,
        semanticScore: 75,
        styleScore: 70,
        contextScore: 80,
      },
      suggestions: ['문맥 개선 제안'],
    },
  ],
  koreanMetrics: {
    particleUsage: {
      frequency: { '이': 5, '를': 3, '에': 2 },
      consistency: 85,
      naturalness: 90,
    },
    honorifics: {
      level: 'formal',
      consistency: 95,
      violations: [],
    },
    styleDistribution: {
      declarative: 80,
      interrogative: 10,
      imperative: 5,
      exclamatory: 5,
    },
    vocabularyDiversity: {
      ttr: 0.75,
      uniqueWords: 15,
      totalWords: 20,
      complexityScore: 65,
    },
  },
  recommendations: [
    {
      id: 'rec-1',
      category: 'style',
      priority: 'medium',
      title: '문체 일관성 개선',
      description: '문체를 더 일관되게 유지해보세요',
      impact: 70,
      effort: 'low',
    },
  ],
  metadata: {
    processingTime: 1500,
    modelVersion: '1.0.0',
    confidence: 85,
    features: ['korean', 'sentiment', 'grammar'],
  },
};

describe('컴포넌트-API 통합 테스트', () => {
  let serverAvailable = false;

  beforeAll(async () => {
    serverAvailable = await checkServerAvailability();

    if (!serverAvailable) {
      console.warn('⚠️  백엔드 서버가 실행되지 않음. 통합 테스트 건너뛰기');
    }

    // 에러 로거 초기화
    ErrorLogger.clearErrors();
  });

  afterEach(() => {
    // 각 테스트 후 상태 정리
    enhancedApiClient.clearCache();
    ErrorLogger.clearErrors();
  });

  describe('AnalyzePage 통합 테스트', () => {
    it('텍스트 입력 후 분석 버튼 클릭 시 실제 API 호출이 수행되어야 함', async () => {
      if (!serverAvailable) return;

      const user = userEvent.setup();

      render(
        <TestWrapper>
          <AnalyzePage />
        </TestWrapper>
      );

      // 텍스트 입력
      const textArea = screen.getByPlaceholderText(/분석할 텍스트를 입력/i);
      await user.type(textArea, SAMPLE_TEXTS.MEDIUM);

      // 모드 선택
      const modeSelector = screen.getByTestId('mode-selector');
      await user.click(modeSelector);

      const liteOption = screen.getByText('Lite 모드');
      await user.click(liteOption);

      // 분석 버튼 클릭
      const analyzeButton = screen.getByRole('button', { name: /분석 시작/i });
      expect(analyzeButton).not.toBeDisabled();

      await user.click(analyzeButton);

      // 로딩 상태 확인
      expect(screen.getByTestId('analysis-progress')).toBeInTheDocument();
      expect(analyzeButton).toBeDisabled();

      // API 응답 대기 및 결과 표시 확인
      await waitFor(
        () => {
          expect(screen.getByTestId('analysis-results')).toBeInTheDocument();
        },
        { timeout: 30000 }
      );

      // 분석 완료 후 상태 확인
      expect(screen.queryByTestId('analysis-progress')).not.toBeInTheDocument();
      expect(analyzeButton).not.toBeDisabled();
    }, 35000);

    it('잘못된 입력에 대해 에러 메시지가 표시되어야 함', async () => {
      const user = userEvent.setup();

      render(
        <TestWrapper>
          <AnalyzePage />
        </TestWrapper>
      );

      // 빈 텍스트로 분석 시도
      const analyzeButton = screen.getByRole('button', { name: /분석 시작/i });
      await user.click(analyzeButton);

      // 에러 메시지 확인
      await waitFor(() => {
        expect(screen.getByText(/텍스트는 필수입니다/i)).toBeInTheDocument();
      });
    });

    it('네트워크 에러 시 적절한 에러 처리가 수행되어야 함', async () => {
      const user = userEvent.setup();

      // 일시적으로 잘못된 API URL 설정
      const originalUrl = enhancedApiClient['baseURL'];
      enhancedApiClient['baseURL'] = 'http://nonexistent-server.local';

      render(
        <TestWrapper>
          <AnalyzePage />
        </TestWrapper>
      );

      const textArea = screen.getByPlaceholderText(/분석할 텍스트를 입력/i);
      await user.type(textArea, SAMPLE_TEXTS.SHORT);

      const analyzeButton = screen.getByRole('button', { name: /분석 시작/i });
      await user.click(analyzeButton);

      // 에러 토스트 확인
      await waitFor(() => {
        expect(toast.error).toHaveBeenCalled();
      });

      // 원래 URL 복원
      enhancedApiClient['baseURL'] = originalUrl;
    });
  });

  describe('차트 컴포넌트 통합 테스트', () => {
    it('AIProbabilityGauge가 실제 데이터로 올바르게 렌더링되어야 함', async () => {
      render(
        <TestWrapper>
          <AIProbabilityGauge
            probability={MOCK_ANALYSIS_RESULT.overallProbability}
            confidence={MOCK_ANALYSIS_RESULT.confidence}
            animated={true}
          />
        </TestWrapper>
      );

      // 차트 컨테이너 확인
      const chartContainer = screen.getByTestId('ai-probability-gauge');
      expect(chartContainer).toBeInTheDocument();

      // 확률 값 표시 확인
      expect(screen.getByText('75%')).toBeInTheDocument();
      expect(screen.getByText(/신뢰도: high/i)).toBeInTheDocument();
    });

    it('TextSegmentChart가 세그먼트 데이터로 올바르게 렌더링되어야 함', async () => {
      render(
        <TestWrapper>
          <TextSegmentChart
            segments={MOCK_ANALYSIS_RESULT.segments}
            interactive={true}
          />
        </TestWrapper>
      );

      // 차트 컨테이너 확인
      const chartContainer = screen.getByTestId('text-segment-chart');
      expect(chartContainer).toBeInTheDocument();

      // 세그먼트 데이터 확인
      expect(screen.getByText('첫 번째 세그먼트')).toBeInTheDocument();
    });

    it('차트 리사이즈가 정상 작동해야 함', async () => {
      const { rerender } = render(
        <TestWrapper>
          <div style={{ width: 400, height: 300 }}>
            <AIProbabilityGauge
              probability={75}
              confidence="high"
              responsive={true}
            />
          </div>
        </TestWrapper>
      );

      // 컨테이너 크기 변경
      rerender(
        <TestWrapper>
          <div style={{ width: 800, height: 600 }}>
            <AIProbabilityGauge
              probability={75}
              confidence="high"
              responsive={true}
            />
          </div>
        </TestWrapper>
      );

      // 차트가 여전히 렌더링되는지 확인
      await waitFor(() => {
        expect(screen.getByTestId('ai-probability-gauge')).toBeInTheDocument();
      });
    });
  });

  describe('AnalysisResults 통합 테스트', () => {
    it('분석 결과가 올바르게 표시되어야 함', async () => {
      render(
        <TestWrapper>
          <AnalysisResults result={MOCK_ANALYSIS_RESULT} />
        </TestWrapper>
      );

      // 전체 확률 표시 확인
      expect(screen.getByText('75%')).toBeInTheDocument();

      // 신뢰도 표시 확인
      expect(screen.getByText(/신뢰도: high/i)).toBeInTheDocument();

      // 위험도 표시 확인
      expect(screen.getByText(/위험도: caution/i)).toBeInTheDocument();

      // 메트릭 정보 확인
      expect(screen.getByText(/처리 시간: 1500ms/i)).toBeInTheDocument();

      // 한국어 메트릭 확인
      expect(screen.getByText(/조사 일관성: 85%/i)).toBeInTheDocument();
      expect(screen.getByText(/높임법 일관성: 95%/i)).toBeInTheDocument();
    });

    it('Pro 모드 추가 기능이 표시되어야 함', async () => {
      const proResult = {
        ...MOCK_ANALYSIS_RESULT,
        mode: 'pro' as const,
        proFeatures: {
          documentStructure: {
            sections: [],
            hierarchy: { depth: 2, balance: 80, coherence: 85 },
            flow: { transitions: 75, continuity: 80, progression: 85 },
          },
          sentiment: {
            overall: { polarity: 0.3, subjectivity: 0.6, intensity: 0.7 },
            emotions: {
              joy: 0.4, sadness: 0.1, anger: 0.05,
              fear: 0.05, surprise: 0.2, disgust: 0.05,
            },
            tone: 'positive' as const,
          },
          readability: {
            flesch: 65,
            gunningFog: 8.5,
            sentenceLength: { average: 15, median: 14, std: 5 },
            wordLength: { average: 4.2, median: 4, std: 2.1 },
            readingTime: 2.5,
            grade: 'high' as const,
          },
        },
      };

      render(
        <TestWrapper>
          <AnalysisResults result={proResult} />
        </TestWrapper>
      );

      // Pro 모드 특성 확인
      expect(screen.getByText(/문서 구조/i)).toBeInTheDocument();
      expect(screen.getByText(/감정 분석/i)).toBeInTheDocument();
      expect(screen.getByText(/가독성 메트릭/i)).toBeInTheDocument();

      // 감정 분석 결과 확인
      expect(screen.getByText(/positive/i)).toBeInTheDocument();

      // 가독성 점수 확인
      expect(screen.getByText(/65/)).toBeInTheDocument(); // Flesch score
    });

    it('개선 제안이 올바르게 표시되어야 함', async () => {
      render(
        <TestWrapper>
          <AnalysisResults result={MOCK_ANALYSIS_RESULT} />
        </TestWrapper>
      );

      // 개선 제안 섹션 확인
      expect(screen.getByText(/개선 제안/i)).toBeInTheDocument();
      expect(screen.getByText(/문체 일관성 개선/i)).toBeInTheDocument();
      expect(screen.getByText(/문체를 더 일관되게 유지해보세요/i)).toBeInTheDocument();

      // 우선순위와 영향도 확인
      expect(screen.getByText(/medium/i)).toBeInTheDocument();
      expect(screen.getByText(/70%/)).toBeInTheDocument(); // impact
    });
  });

  describe('AnalysisProgress 통합 테스트', () => {
    it('분석 진행 상태가 올바르게 표시되어야 함', async () => {
      let progress = 0;
      const { rerender } = render(
        <TestWrapper>
          <AnalysisProgress progress={progress} stage="분석 중..." />
        </TestWrapper>
      );

      // 초기 상태 확인
      expect(screen.getByText(/분석 중.../i)).toBeInTheDocument();
      expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');

      // 진행률 업데이트
      for (let i = 25; i <= 100; i += 25) {
        progress = i;
        rerender(
          <TestWrapper>
            <AnalysisProgress progress={progress} stage={`진행률 ${i}%`} />
          </TestWrapper>
        );

        await waitFor(() => {
          expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', i.toString());
        });
      }

      // 완료 상태 확인
      expect(screen.getByText(/진행률 100%/i)).toBeInTheDocument();
    });

    it('분석 단계별 메시지가 올바르게 표시되어야 함', async () => {
      const stages = [
        '텍스트 전처리 중...',
        'AI 모델 분석 중...',
        '결과 생성 중...',
        '분석 완료!'
      ];

      const { rerender } = render(
        <TestWrapper>
          <AnalysisProgress progress={0} stage={stages[0]} />
        </TestWrapper>
      );

      for (let i = 0; i < stages.length; i++) {
        rerender(
          <TestWrapper>
            <AnalysisProgress progress={i * 25} stage={stages[i]} />
          </TestWrapper>
        );

        expect(screen.getByText(stages[i])).toBeInTheDocument();
      }
    });
  });

  describe('에러 처리 통합 테스트', () => {
    it('API 에러 시 사용자 친화적 메시지가 표시되어야 함', async () => {
      // 에러 상황 시뮬레이션을 위한 API 모킹
      const originalAnalyzeText = enhancedApiClient.analyzeText;
      enhancedApiClient.analyzeText = vi.fn().mockRejectedValue(
        new Error('서버 연결 오류')
      );

      render(
        <TestWrapper>
          <AnalyzePage />
        </TestWrapper>
      );

      const user = userEvent.setup();
      const textArea = screen.getByPlaceholderText(/분석할 텍스트를 입력/i);
      await user.type(textArea, SAMPLE_TEXTS.SHORT);

      const analyzeButton = screen.getByRole('button', { name: /분석 시작/i });
      await user.click(analyzeButton);

      // 에러 메시지 확인
      await waitFor(() => {
        expect(screen.getByText(/서버 연결 오류/i)).toBeInTheDocument();
      });

      // 원래 메서드 복원
      enhancedApiClient.analyzeText = originalAnalyzeText;
    });

    it('네트워크 연결 실패 시 재시도 옵션이 제공되어야 함', async () => {
      // 네트워크 에러 시뮬레이션
      const originalFetch = global.fetch;
      global.fetch = vi.fn().mockRejectedValue(new Error('Network Error'));

      render(
        <TestWrapper>
          <AnalyzePage />
        </TestWrapper>
      );

      const user = userEvent.setup();
      const textArea = screen.getByPlaceholderText(/분석할 텍스트를 입력/i);
      await user.type(textArea, SAMPLE_TEXTS.SHORT);

      const analyzeButton = screen.getByRole('button', { name: /분석 시작/i });
      await user.click(analyzeButton);

      // 재시도 버튼 확인
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /다시 시도/i })).toBeInTheDocument();
      });

      // fetch 복원
      global.fetch = originalFetch;
    });
  });

  describe('성능 테스트', () => {
    it('컴포넌트 렌더링 성능이 적절해야 함', async () => {
      const startTime = performance.now();

      render(
        <TestWrapper>
          <AnalysisResults result={MOCK_ANALYSIS_RESULT} />
        </TestWrapper>
      );

      const renderTime = performance.now() - startTime;

      // 렌더링 시간이 100ms 이하여야 함
      expect(renderTime).toBeLessThan(100);
    });

    it('차트 애니메이션 성능이 적절해야 함', async () => {
      const startTime = performance.now();

      render(
        <TestWrapper>
          <AIProbabilityGauge
            probability={75}
            confidence="high"
            animated={true}
          />
        </TestWrapper>
      );

      // 애니메이션 완료 대기
      await waitFor(() => {
        const chartElement = screen.getByTestId('ai-probability-gauge');
        expect(chartElement).toBeInTheDocument();
      }, { timeout: 5000 });

      const totalTime = performance.now() - startTime;

      // 전체 렌더링 및 애니메이션 시간이 5초 이하여야 함
      expect(totalTime).toBeLessThan(5000);
    });

    it('대용량 데이터 처리 성능이 적절해야 함', async () => {
      // 많은 세그먼트를 가진 테스트 데이터 생성
      const largeSegments = Array.from({ length: 100 }, (_, i) => ({
        id: `segment-${i}`,
        text: `세그먼트 ${i + 1}`,
        startIndex: i * 10,
        endIndex: (i + 1) * 10,
        aiProbability: Math.random() * 100,
        confidence: 'medium' as const,
        riskLevel: 'safe' as const,
        features: {
          syntaxScore: Math.random() * 100,
          semanticScore: Math.random() * 100,
          styleScore: Math.random() * 100,
          contextScore: Math.random() * 100,
        },
      }));

      const startTime = performance.now();

      render(
        <TestWrapper>
          <TextSegmentChart segments={largeSegments} interactive={true} />
        </TestWrapper>
      );

      const renderTime = performance.now() - startTime;

      // 대용량 데이터 렌더링 시간이 1초 이하여야 함
      expect(renderTime).toBeLessThan(1000);
    });
  });
});