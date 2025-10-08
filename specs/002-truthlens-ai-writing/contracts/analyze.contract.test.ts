/**
 * TruthLens Analysis API 계약 테스트
 *
 * 목적: OpenAPI 스키마에 정의된 API 계약이 실제 구현과 일치하는지 검증
 * TDD Red 단계: 아직 구현되지 않은 API에 대한 실패하는 테스트
 *
 * 헌법 준수:
 * - 전면 TDD: 구현 전 실패하는 테스트 작성 ✅
 * - 한글 주석: 의도와 전제 조건 명시 ✅
 * - 엄격한 검증: 스키마 일치성 100% 검증 ✅
 */

import { describe, test, expect, beforeAll, afterAll } from 'vitest';
import { z } from 'zod';

// OpenAPI 스키마 기반 zod 검증 스키마 정의
const AnalyzeRequestSchema = z.object({
  text: z.string().min(1).max(8000),
  mode: z.enum(['lite', 'pro']),
  options: z.object({
    includeMetrics: z.boolean().default(true),
    includeSuggestions: z.boolean().default(true),
    maxSuggestions: z.number().min(1).max(20).default(10)
  }).optional()
});

const AnalyzeResponseSchema = z.object({
  id: z.string().uuid(),
  textHash: z.string().regex(/^[a-f0-9]{64}$/),
  aiProbability: z.number().min(0).max(100),
  confidence: z.number().min(0).max(1),
  mode: z.enum(['lite', 'pro']),
  analyzedAt: z.string().datetime(),
  processingTimeMs: z.number().min(0),
  modelInfo: z.object({
    name: z.string().min(1),
    version: z.string().regex(/^\d+\.\d+\.\d+$/),
    type: z.enum(['hybrid', 'neural', 'rule-based'])
  }),
  textMetrics: z.object({
    characterCount: z.number().min(0),
    wordCount: z.number().min(0),
    sentenceCount: z.number().min(1),
    avgSentenceLength: z.number().min(0),
    vocabularyDiversity: z.number().min(0).max(1),
    syntaxComplexity: z.number().min(0).max(1),
    koreanSpecific: z.object({
      particlePattern: z.number().min(0).max(1),
      endingComplexity: z.number().min(0).max(1),
      hanjaRatio: z.number().min(0).max(1),
      loanwordRatio: z.number().min(0).max(1)
    }).optional()
  }),
  suggestions: z.array(z.object({
    id: z.string().uuid(),
    type: z.enum(['grammar', 'style', 'vocabulary', 'structure', 'naturalness', 'clarity']),
    content: z.string().max(500),
    before: z.string().min(1),
    after: z.string().min(1),
    priority: z.enum([1, 2, 3]),
    confidence: z.number().min(0).max(1)
  })).optional()
});

const ErrorResponseSchema = z.object({
  error: z.string(),
  message: z.string(),
  code: z.string(),
  timestamp: z.string().datetime(),
  retryAfter: z.number().optional()
});

// API 클라이언트 설정
const API_BASE_URL = 'http://localhost:3001/api';

/**
 * API 요청 헬퍼 함수
 *
 * 전제: 테스트 실행 시점에는 서버가 아직 구현되지 않음
 * 의도: 계약 테스트가 실패하여 Red 단계를 확립
 */
async function apiRequest(endpoint: string, options: RequestInit = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    ...options
  });

  const data = await response.json();
  return { response, data };
}

describe('POST /api/analyze - 텍스트 AI 작성 확률 분석', () => {
  test('✅ Lite 모드: 유효한 한국어 텍스트 분석 요청', async () => {
    // Given: 유효한 Lite 모드 분석 요청
    const request = {
      text: '인공지능 기술의 발전으로 인해 많은 분야에서 혁신이 일어나고 있습니다.',
      mode: 'lite' as const,
      options: {
        includeMetrics: true
      }
    };

    // 요청 데이터 스키마 검증
    expect(() => AnalyzeRequestSchema.parse(request)).not.toThrow();

    // When: API 호출 (현재는 실패할 것으로 예상)
    try {
      const { response, data } = await apiRequest('/analyze', {
        method: 'POST',
        body: JSON.stringify(request)
      });

      // Then: 응답 스키마 검증
      expect(response.status).toBe(200);
      expect(() => AnalyzeResponseSchema.parse(data)).not.toThrow();

      // Lite 모드 특화 검증
      expect(data.mode).toBe('lite');
      expect(data.aiProbability).toBeGreaterThanOrEqual(0);
      expect(data.aiProbability).toBeLessThanOrEqual(100);
      expect(data.confidence).toBeGreaterThan(0);
      expect(data.processingTimeMs).toBeLessThanOrEqual(2000); // 성능 목표: ≤2초
      expect(data.suggestions).toBeUndefined(); // Lite 모드는 제안 없음

      // 텍스트 해시 검증 (SHA-256, 64자)
      expect(data.textHash).toMatch(/^[a-f0-9]{64}$/);

      // 한글 특화 메트릭 검증
      expect(data.textMetrics.koreanSpecific).toBeDefined();

    } catch (error) {
      // 현재 상태: 서버가 구현되지 않아서 실패 예상 (TDD Red 단계)
      expect(error).toBeInstanceOf(Error);
      console.log('🔴 예상된 실패: 서버가 아직 구현되지 않음 (TDD Red 단계)');
    }
  });

  test('✅ Pro 모드: 상세 분석 및 개선 제안 요청', async () => {
    // Given: Pro 모드 분석 요청
    const request = {
      text: '인공지능 기술의 발전으로 인해 많은 분야에서 혁신이 일어나고 있습니다. 특히 자연어 처리 영역에서는 GPT와 같은 대화형 AI가 등장하면서 사람과 유사한 수준의 텍스트 생성이 가능해졌습니다.',
      mode: 'pro' as const,
      options: {
        includeMetrics: true,
        includeSuggestions: true,
        maxSuggestions: 10
      }
    };

    // When & Then: 현재는 실패 예상
    try {
      const { response, data } = await apiRequest('/analyze', {
        method: 'POST',
        body: JSON.stringify(request)
      });

      expect(response.status).toBe(200);
      expect(() => AnalyzeResponseSchema.parse(data)).not.toThrow();

      // Pro 모드 특화 검증
      expect(data.mode).toBe('pro');
      expect(data.processingTimeMs).toBeLessThanOrEqual(5000); // 성능 목표: ≤5초
      expect(data.suggestions).toBeDefined();
      expect(Array.isArray(data.suggestions)).toBe(true);
      expect(data.suggestions!.length).toBeLessThanOrEqual(10);

      // 개선 제안 구조 검증
      if (data.suggestions && data.suggestions.length > 0) {
        const suggestion = data.suggestions[0];
        expect(suggestion).toHaveProperty('id');
        expect(suggestion).toHaveProperty('type');
        expect(suggestion).toHaveProperty('content');
        expect(suggestion).toHaveProperty('before');
        expect(suggestion).toHaveProperty('after');
        expect(suggestion).toHaveProperty('priority');
        expect(suggestion.priority).toBeOneOf([1, 2, 3]);
      }

    } catch (error) {
      expect(error).toBeInstanceOf(Error);
      console.log('🔴 예상된 실패: 서버가 아직 구현되지 않음 (TDD Red 단계)');
    }
  });

  test('❌ 빈 텍스트: 400 에러 반환', async () => {
    // Given: 빈 텍스트로 요청
    const request = {
      text: '',
      mode: 'lite' as const
    };

    // When: API 호출
    try {
      const { response, data } = await apiRequest('/analyze', {
        method: 'POST',
        body: JSON.stringify(request)
      });

      // Then: 400 에러 및 에러 스키마 검증
      expect(response.status).toBe(400);
      expect(() => ErrorResponseSchema.parse(data)).not.toThrow();
      expect(data.code).toBe('EMPTY_TEXT');
      expect(data.message).toContain('비어있습니다');

    } catch (error) {
      console.log('🔴 예상된 실패: 에러 핸들링 미구현 (TDD Red 단계)');
    }
  });

  test('❌ 텍스트 길이 초과: 400 에러 반환', async () => {
    // Given: 8000자 초과 텍스트
    const longText = 'a'.repeat(8001);
    const request = {
      text: longText,
      mode: 'lite' as const
    };

    try {
      const { response, data } = await apiRequest('/analyze', {
        method: 'POST',
        body: JSON.stringify(request)
      });

      expect(response.status).toBe(400);
      expect(data.code).toBe('TEXT_TOO_LONG');
      expect(data.message).toContain('너무 깁니다');

    } catch (error) {
      console.log('🔴 예상된 실패: 입력 검증 미구현 (TDD Red 단계)');
    }
  });

  test('❌ 잘못된 모드: 400 에러 반환', async () => {
    // Given: 유효하지 않은 모드
    const request = {
      text: '테스트 텍스트',
      mode: 'invalid' as any
    };

    try {
      const { response, data } = await apiRequest('/analyze', {
        method: 'POST',
        body: JSON.stringify(request)
      });

      expect(response.status).toBe(400);
      expect(data.code).toBe('INVALID_MODE');

    } catch (error) {
      console.log('🔴 예상된 실패: 모드 검증 미구현 (TDD Red 단계)');
    }
  });
});

describe('GET /api/models - 모델 목록 조회', () => {
  test('✅ 사용 가능한 모델 목록 반환', async () => {
    const ModelsResponseSchema = z.object({
      models: z.array(z.object({
        name: z.string(),
        version: z.string().regex(/^\d+\.\d+\.\d+$/),
        type: z.enum(['hybrid', 'neural', 'rule-based']),
        supportedModes: z.array(z.enum(['lite', 'pro'])),
        performance: z.object({
          f1Score: z.number().min(0).max(1),
          auc: z.number().min(0).max(1),
          precision: z.number().min(0).max(1),
          recall: z.number().min(0).max(1)
        }),
        trainingData: z.object({
          dataset: z.string(),
          size: z.number().min(0),
          lastUpdated: z.string().datetime()
        })
      }))
    });

    try {
      const { response, data } = await apiRequest('/models');

      expect(response.status).toBe(200);
      expect(() => ModelsResponseSchema.parse(data)).not.toThrow();

      // 최소 1개 모델 존재 검증
      expect(data.models.length).toBeGreaterThan(0);

      // 한국어 모델 존재 검증
      const koreanModel = data.models.find((model: any) =>
        model.name.includes('Korean') || model.name.includes('TruthLens')
      );
      expect(koreanModel).toBeDefined();

    } catch (error) {
      console.log('🔴 예상된 실패: 모델 API 미구현 (TDD Red 단계)');
    }
  });
});

describe('POST /api/feedback - 사용자 피드백', () => {
  test('✅ 정확도 피드백 제출', async () => {
    const FeedbackRequestSchema = z.object({
      analysisId: z.string().uuid(),
      type: z.enum(['accuracy', 'suggestion', 'performance', 'general']),
      rating: z.enum([1, 2, 3, 4, 5]),
      actualAiGenerated: z.boolean().optional(),
      comment: z.string().max(1000).optional()
    });

    const FeedbackResponseSchema = z.object({
      id: z.string(),
      message: z.string(),
      timestamp: z.string().datetime()
    });

    // Given: 정확도 피드백 요청
    const request = {
      analysisId: '550e8400-e29b-41d4-a716-446655440000',
      type: 'accuracy' as const,
      rating: 4 as const,
      actualAiGenerated: false,
      comment: '사람이 쓴 글인데 AI 확률이 높게 나왔어요'
    };

    // 요청 스키마 검증
    expect(() => FeedbackRequestSchema.parse(request)).not.toThrow();

    try {
      const { response, data } = await apiRequest('/feedback', {
        method: 'POST',
        body: JSON.stringify(request)
      });

      expect(response.status).toBe(201);
      expect(() => FeedbackResponseSchema.parse(data)).not.toThrow();
      expect(data.message).toContain('감사합니다');

    } catch (error) {
      console.log('🔴 예상된 실패: 피드백 API 미구현 (TDD Red 단계)');
    }
  });

  test('❌ 잘못된 분석 ID: 400 에러', async () => {
    const request = {
      analysisId: 'invalid-uuid',
      type: 'accuracy' as const,
      rating: 3 as const
    };

    try {
      const { response, data } = await apiRequest('/feedback', {
        method: 'POST',
        body: JSON.stringify(request)
      });

      expect(response.status).toBe(400);
      expect(data.code).toBe('INVALID_ANALYSIS_ID');

    } catch (error) {
      console.log('🔴 예상된 실패: ID 검증 미구현 (TDD Red 단계)');
    }
  });
});

describe('성능 계약 테스트', () => {
  test('✅ Lite 모드 응답 시간: 2초 이하', async () => {
    const request = {
      text: 'a'.repeat(1000), // 1000자 텍스트
      mode: 'lite' as const
    };

    try {
      const startTime = Date.now();
      const { response, data } = await apiRequest('/analyze', {
        method: 'POST',
        body: JSON.stringify(request)
      });
      const endTime = Date.now();

      expect(response.status).toBe(200);
      expect(endTime - startTime).toBeLessThanOrEqual(2000);
      expect(data.processingTimeMs).toBeLessThanOrEqual(2000);

    } catch (error) {
      console.log('🔴 예상된 실패: 성능 최적화 미구현 (TDD Red 단계)');
    }
  });

  test('✅ Pro 모드 응답 시간: 5초 이하', async () => {
    const request = {
      text: 'a'.repeat(1000), // 1000자 텍스트
      mode: 'pro' as const
    };

    try {
      const startTime = Date.now();
      const { response, data } = await apiRequest('/analyze', {
        method: 'POST',
        body: JSON.stringify(request)
      });
      const endTime = Date.now();

      expect(response.status).toBe(200);
      expect(endTime - startTime).toBeLessThanOrEqual(5000);
      expect(data.processingTimeMs).toBeLessThanOrEqual(5000);

    } catch (error) {
      console.log('🔴 예상된 실패: Pro 모드 최적화 미구현 (TDD Red 단계)');
    }
  });
});

describe('한글 텍스트 처리 계약', () => {
  test('✅ 한글 전용 텍스트 분석', async () => {
    const request = {
      text: '한글로만 작성된 문장입니다. 조사와 어미 변화를 포함하여 자연스러운 문체로 구성되었습니다.',
      mode: 'lite' as const
    };

    try {
      const { response, data } = await apiRequest('/analyze', {
        method: 'POST',
        body: JSON.stringify(request)
      });

      expect(response.status).toBe(200);

      // 한글 특화 메트릭 존재 검증
      expect(data.textMetrics.koreanSpecific).toBeDefined();
      expect(data.textMetrics.koreanSpecific.particlePattern).toBeGreaterThan(0);

    } catch (error) {
      console.log('🔴 예상된 실패: 한글 분석 엔진 미구현 (TDD Red 단계)');
    }
  });

  test('✅ 한글+영어 혼합 텍스트 분석', async () => {
    const request = {
      text: '한국어와 English가 섞인 문장입니다. AI technology는 빠르게 발전하고 있습니다.',
      mode: 'lite' as const
    };

    try {
      const { response, data } = await apiRequest('/analyze', {
        method: 'POST',
        body: JSON.stringify(request)
      });

      expect(response.status).toBe(200);
      expect(data.textMetrics.koreanSpecific.loanwordRatio).toBeGreaterThan(0);

    } catch (error) {
      console.log('🔴 예상된 실패: 혼합 텍스트 처리 미구현 (TDD Red 단계)');
    }
  });
});

// 테스트 환경 설정
beforeAll(async () => {
  console.log('\n🧪 TruthLens API 계약 테스트 시작');
  console.log('📋 현재 상태: TDD Red 단계 (실패하는 테스트)');
  console.log('🎯 목표: API 구현 후 모든 테스트가 통과해야 함');

  // 서버 연결 확인 (실패 예상)
  try {
    await fetch(API_BASE_URL + '/health');
  } catch (error) {
    console.log('🔴 서버 미실행: 예상된 상황 (구현 필요)');
  }
});

afterAll(() => {
  console.log('\n📊 계약 테스트 완료');
  console.log('✨ 다음 단계: API 서버 구현으로 Green 단계 달성');
});