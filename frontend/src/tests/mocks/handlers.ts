/**
 * TruthLens MSW API 핸들러
 *
 * 의도: 실제 API와 동일한 구조의 모킹 데이터 제공
 * 전제: 한국어 텍스트 분석에 특화된 응답 데이터
 * 특징: Pro/Lite 모드별 차별화된 응답
 */

import { http, HttpResponse } from 'msw';
import { AnalysisResult } from '@/shared/types/analysis';

// 한국어 테스트 데이터
const KOREAN_SAMPLE_TEXTS = {
  FORMAL: '안녕하십니까. 저는 인공지능에 대해 연구하고 있습니다.',
  INFORMAL: '안녕! 오늘 날씨가 정말 좋다.',
  MIXED: '안녕하세요. 오늘은 좀 바쁘네요ㅠㅠ',
  BUSINESS: '본 회사는 고객 만족을 최우선으로 하여 서비스를 제공합니다.',
  ACADEMIC: '본 연구에서는 자연어 처리 기술의 발전에 따른 언어학적 변화를 고찰하였다.',
};

// 모킹 응답 데이터 생성기
const createMockAnalysisResult = (
  text: string,
  mode: 'lite' | 'pro' = 'lite'
): AnalysisResult => {
  const textLength = text.length;
  const isKorean = /[\u3131-\u3163\uac00-\ud7a3]/.test(text);

  // 한국어 텍스트 특성 분석
  const particleCount = (text.match(/[이가는을를에서의도만]/g) || []).length;
  const formalCount = (text.match(/습니다|습니까|세요|시오/g) || []).length;
  const informalCount = (text.match(/야|네|이야|어|아/g) || []).length;

  // AI 확률 계산 (실제 알고리즘 시뮬레이션)
  let aiProbability = 50;
  if (textLength > 100) aiProbability += 20;
  if (particleCount / textLength > 0.1) aiProbability -= 15; // 자연스러운 조사 사용
  if (formalCount > 0 && informalCount > 0) aiProbability += 25; // 문체 혼재

  aiProbability = Math.max(0, Math.min(100, aiProbability));

  const segments = text.split(/[.!?]/).filter(Boolean).map((segment, i) => ({
    id: `segment-${i}`,
    text: segment.trim(),
    startIndex: text.indexOf(segment),
    endIndex: text.indexOf(segment) + segment.length,
    aiProbability: aiProbability + (Math.random() - 0.5) * 20,
    confidence: aiProbability > 70 ? 'high' as const : 'medium' as const,
    riskLevel: aiProbability > 80 ? 'high' as const : 'safe' as const,
    features: {
      syntaxScore: 80 + Math.random() * 20,
      semanticScore: 70 + Math.random() * 30,
      styleScore: 60 + Math.random() * 40,
      contextScore: 75 + Math.random() * 25,
    },
    suggestions: aiProbability > 70 ? ['문체 일관성 검토 필요'] : [],
  }));

  const baseResult: AnalysisResult = {
    id: `analysis-${Date.now()}`,
    timestamp: new Date().toISOString(),
    mode,
    status: 'completed',
    overallProbability: Math.round(aiProbability),
    confidence: aiProbability > 80 ? 'high' : aiProbability > 60 ? 'medium' : 'low',
    riskLevel: aiProbability > 80 ? 'high' : aiProbability > 60 ? 'caution' : 'safe',
    segments,
    koreanMetrics: {
      particleUsage: {
        frequency: { '이': particleCount, '를': 2, '에': 1 },
        consistency: 85 - (formalCount > 0 && informalCount > 0 ? 20 : 0),
        naturalness: isKorean ? 90 : 40,
      },
      honorifics: {
        level: formalCount > informalCount ? 'formal' : 'informal',
        consistency: formalCount > 0 && informalCount > 0 ? 60 : 95,
        // ✅ Fixed: violations should be array of objects with position, expected, actual
        violations: formalCount > 0 && informalCount > 0 ? [
          {
            position: Math.floor(text.length / 2),
            expected: '습니다',
            actual: '어'
          }
        ] : [],
      },
      styleDistribution: {
        declarative: 80,
        interrogative: 10,
        imperative: 5,
        exclamatory: 5,
      },
      vocabularyDiversity: {
        ttr: Math.min(0.9, textLength / 100),
        uniqueWords: Math.floor(textLength / 5),
        totalWords: Math.floor(textLength / 3),
        complexityScore: textLength > 100 ? 75 : 45,
      },
    },
    recommendations: [
      {
        id: 'rec-1',
        category: 'style',
        priority: aiProbability > 70 ? 'high' : 'medium',
        title: '문체 일관성 개선',
        description: isKorean ? '한국어 문체를 일관되게 유지하세요' : '자연스러운 한국어 표현을 사용하세요',
        impact: Math.round(aiProbability * 0.8),
        effort: 'medium',
      },
    ],
    metadata: {
      processingTime: 800 + Math.random() * 1000,
      modelVersion: '1.2.0',
      confidence: Math.round(aiProbability),
      features: ['korean', 'syntax', 'style'],
    },
  };

  // Pro 모드 추가 기능
  if (mode === 'pro') {
    baseResult.proFeatures = {
      documentStructure: {
        // ✅ Fixed: sections should have wordCount and subsections properties
        sections: segments.map((seg, i) => ({
          id: `section-${i}`,
          title: `섹션 ${i + 1}`,
          level: 1,
          wordCount: Math.floor(seg.text.length / 3), // ✅ Added wordCount
          aiProbability: seg.aiProbability,
          subsections: [], // ✅ Added subsections array
        })),
        hierarchy: {
          depth: Math.ceil(segments.length / 3),
          balance: 75 + Math.random() * 20,
          coherence: 80 + Math.random() * 15,
        },
        flow: {
          transitions: 70 + Math.random() * 25,
          continuity: 75 + Math.random() * 20,
          progression: 80 + Math.random() * 15,
        },
      },
      sentiment: {
        overall: {
          polarity: (Math.random() - 0.5) * 2,
          subjectivity: Math.random(),
          intensity: Math.random(),
        },
        emotions: {
          joy: Math.random() * 0.5,
          sadness: Math.random() * 0.3,
          anger: Math.random() * 0.2,
          fear: Math.random() * 0.2,
          surprise: Math.random() * 0.4,
          disgust: Math.random() * 0.1,
        },
        // ✅ Fixed: tone should be 'positive' | 'neutral' | 'negative'
        tone: Math.random() > 0.6 ? 'positive' : Math.random() > 0.3 ? 'neutral' : 'negative',
      },
      readability: {
        flesch: 60 + Math.random() * 30,
        gunningFog: 8 + Math.random() * 4,
        sentenceLength: {
          average: textLength / segments.length,
          median: textLength / segments.length * 0.9,
          std: 3 + Math.random() * 2,
        },
        wordLength: {
          average: 4 + Math.random() * 2,
          median: 4,
          std: 1.5 + Math.random(),
        },
        readingTime: Math.ceil(textLength / 300), // 분 단위
        // ✅ Fixed: grade should be 'elementary' | 'middle' | 'high' | 'college' | 'graduate'
        grade: textLength > 200 ? 'high' : textLength > 100 ? 'middle' : 'elementary',
      },
    };
  }

  return baseResult;
};

// MSW 핸들러 정의
export const handlers = [
  // 텍스트 분석 API
  http.post('/api/analyze', async ({ request }) => {
    const body = await request.json() as {
      text: string;
      mode: 'lite' | 'pro';
      options?: Record<string, any>;
    };

    // 입력 검증
    if (!body.text || body.text.trim().length === 0) {
      return HttpResponse.json(
        {
          success: false,
          error: '텍스트는 필수입니다.',
          errorCode: 'EMPTY_TEXT'
        },
        { status: 400 }
      );
    }

    if (body.text.length > 10000) {
      return HttpResponse.json(
        {
          success: false,
          error: '텍스트가 너무 깁니다. (최대 10,000자)',
          errorCode: 'TEXT_TOO_LONG'
        },
        { status: 400 }
      );
    }

    // 처리 지연 시뮬레이션
    await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 1000));

    // 가끔 에러 시뮬레이션 (10% 확률)
    if (Math.random() < 0.1) {
      return HttpResponse.json(
        {
          success: false,
          error: '일시적인 서버 오류가 발생했습니다.',
          errorCode: 'INTERNAL_ERROR'
        },
        { status: 500 }
      );
    }

    const result = createMockAnalysisResult(body.text, body.mode);

    return HttpResponse.json({
      success: true,
      data: result,
    });
  }),

  // 연결성 확인 API
  http.get('/api/health', () => {
    return HttpResponse.json({
      success: true,
      data: {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        version: '1.2.0',
      },
    });
  }),

  // 사용자 세션 API
  http.get('/api/sessions/:sessionId', ({ params }) => {
    return HttpResponse.json({
      success: true,
      data: {
        id: params.sessionId,
        analyses: [],
        createdAt: new Date().toISOString(),
        lastActivity: new Date().toISOString(),
      },
    });
  }),

  // 분석 히스토리 API
  http.get('/api/history', ({ request }) => {
    const url = new URL(request.url);
    const limit = parseInt(url.searchParams.get('limit') || '10');

    const mockHistory = Array.from({ length: Math.min(limit, 20) }, (_, i) => ({
      id: `history-${i}`,
      text: Object.values(KOREAN_SAMPLE_TEXTS)[i % Object.values(KOREAN_SAMPLE_TEXTS).length],
      timestamp: new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString(),
      overallProbability: Math.round(Math.random() * 100),
      mode: i % 2 === 0 ? 'lite' : 'pro',
    }));

    return HttpResponse.json({
      success: true,
      data: mockHistory,
    });
  }),

  // 네트워크 에러 시뮬레이션 (테스트 목적)
  http.post('/api/analyze-error', () => {
    return HttpResponse.error();
  }),

  // 긴 처리 시간 시뮬레이션 (테스트 목적)
  http.post('/api/analyze-slow', async ({ request }) => {
    const body = await request.json() as { text: string; mode: 'lite' | 'pro' };
    await new Promise(resolve => setTimeout(resolve, 5000)); // 5초 지연

    const result = createMockAnalysisResult(body.text, body.mode);
    return HttpResponse.json({ success: true, data: result });
  }),
];

// ✅ Fixed: 테스트별 핸들러 오버라이드 유틸리티 - removed problematic handler indexing
export const createTestHandlers = (overrides: Array<any> = []) => {
  return [...handlers, ...overrides];
};

// 한국어 텍스트별 예상 결과 매핑
export const EXPECTED_RESULTS = {
  [KOREAN_SAMPLE_TEXTS.FORMAL]: {
    aiProbability: { min: 20, max: 40 },
    confidence: 'high',
    riskLevel: 'safe',
    koreanMetrics: {
      honorifics: { level: 'formal', consistency: 95 },
    },
  },
  [KOREAN_SAMPLE_TEXTS.INFORMAL]: {
    aiProbability: { min: 30, max: 50 },
    confidence: 'medium',
    riskLevel: 'safe',
    koreanMetrics: {
      honorifics: { level: 'informal', consistency: 90 },
    },
  },
  [KOREAN_SAMPLE_TEXTS.MIXED]: {
    aiProbability: { min: 60, max: 80 },
    confidence: 'medium',
    riskLevel: 'caution',
    koreanMetrics: {
      honorifics: {
        consistency: 60,
        violations: [
          {
            position: 15,
            expected: '습니다',
            actual: '어'
          }
        ]
      },
    },
  },
} as const;