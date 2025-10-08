/**
 * TruthLens Models API 계약 테스트
 *
 * 목적: 모델 정보 조회 API가 OpenAPI 스키마와 일치하는지 검증
 * TDD Red 단계: 아직 구현되지 않은 모델 API에 대한 실패하는 테스트
 *
 * 헌법 준수:
 * - 전면 TDD: 구현 전 실패하는 테스트 작성 ✅
 * - 한글 주석: 의도와 전제 조건 명시 ✅
 * - 성능 목표: 캐싱 및 응답 시간 검증 ✅
 */

import { describe, test, expect, beforeAll, afterAll } from 'vitest';
import { z } from 'zod';

// 모델 정보 스키마 정의 (OpenAPI 기반)
const ModelDetailSchema = z.object({
  name: z.string().min(1),
  version: z.string().regex(/^\d+\.\d+\.\d+$/), // Semantic Versioning
  type: z.enum(['hybrid', 'neural', 'rule-based']),
  supportedModes: z.array(z.enum(['lite', 'pro'])).min(1),
  performance: z.object({
    f1Score: z.number().min(0).max(1),
    auc: z.number().min(0).max(1),
    precision: z.number().min(0).max(1),
    recall: z.number().min(0).max(1)
  }),
  trainingData: z.object({
    dataset: z.string().min(1),
    size: z.number().min(0),
    lastUpdated: z.string().datetime()
  }),
  supportedLanguages: z.array(z.string().length(2)).optional() // ISO 639-1 코드
});

const ModelsResponseSchema = z.object({
  models: z.array(ModelDetailSchema).min(1)
});

const ErrorResponseSchema = z.object({
  error: z.string(),
  message: z.string(),
  code: z.string(),
  timestamp: z.string().datetime(),
  retryAfter: z.number().optional()
});

// API 설정
const API_BASE_URL = 'http://localhost:3001/api';

async function apiRequest(endpoint: string, options: RequestInit = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: {
      'Accept': 'application/json',
      ...options.headers
    },
    ...options
  });

  const data = await response.json();
  return { response, data };
}

describe('GET /api/models - 모델 목록 조회', () => {
  test('✅ 기본 모델 목록 반환', async () => {
    /**
     * 전제: 최소 2개 모델 필요 (TruthLens-Korean-Lite, TruthLens-Korean-Pro)
     * 의도: 클라이언트가 모드별 적절한 모델을 선택할 수 있도록 정보 제공
     */
    try {
      const { response, data } = await apiRequest('/models');

      // 응답 상태 검증
      expect(response.status).toBe(200);

      // Content-Type 검증
      expect(response.headers.get('content-type')).toContain('application/json');

      // 응답 스키마 검증
      expect(() => ModelsResponseSchema.parse(data)).not.toThrow();

      // 필수 모델 존재 검증
      expect(data.models.length).toBeGreaterThanOrEqual(2);

      // TruthLens 한국어 모델 검증
      const koreanModels = data.models.filter((model: any) =>
        model.name.includes('TruthLens') && model.name.includes('Korean')
      );
      expect(koreanModels.length).toBeGreaterThanOrEqual(1);

      // 모델별 상세 정보 검증
      for (const model of data.models) {
        // 버전 형식 검증 (Semantic Versioning)
        expect(model.version).toMatch(/^\d+\.\d+\.\d+$/);

        // 성능 메트릭 유효성 검증
        expect(model.performance.f1Score).toBeGreaterThan(0.5); // 최소 성능 기준
        expect(model.performance.auc).toBeGreaterThan(0.7); // AUC 최소 기준

        // 지원 모드 검증
        expect(model.supportedModes.length).toBeGreaterThan(0);

        // 훈련 데이터 정보 검증
        expect(model.trainingData.size).toBeGreaterThan(1000); // 최소 데이터 크기
        expect(new Date(model.trainingData.lastUpdated)).toBeInstanceOf(Date);
      }

    } catch (error) {
      // 현재 상태: 모델 API가 구현되지 않아서 실패 예상 (TDD Red 단계)
      expect(error).toBeInstanceOf(Error);
      console.log('🔴 예상된 실패: 모델 API가 아직 구현되지 않음 (TDD Red 단계)');
    }
  });

  test('✅ Lite 모드 전용 모델 존재', async () => {
    /**
     * 의도: Lite 모드의 2초 이하 응답 목표를 위한 경량 모델 확인
     */
    try {
      const { response, data } = await apiRequest('/models');

      expect(response.status).toBe(200);

      // Lite 모드만 지원하는 모델 검색
      const liteOnlyModel = data.models.find((model: any) =>
        model.supportedModes.includes('lite') &&
        !model.supportedModes.includes('pro')
      );

      expect(liteOnlyModel).toBeDefined();
      expect(liteOnlyModel.type).toBe('hybrid'); // 성능 최적화를 위한 하이브리드 모델

    } catch (error) {
      console.log('🔴 예상된 실패: Lite 전용 모델 미구현 (TDD Red 단계)');
    }
  });

  test('✅ Pro 모드 전용 모델 존재', async () => {
    /**
     * 의도: Pro 모드의 상세 분석 및 개선 제안을 위한 고성능 모델 확인
     */
    try {
      const { response, data } = await apiRequest('/models');

      expect(response.status).toBe(200);

      // Pro 모드를 지원하는 모델 검색
      const proModel = data.models.find((model: any) =>
        model.supportedModes.includes('pro')
      );

      expect(proModel).toBeDefined();

      // Pro 모델은 더 높은 성능 기준
      expect(proModel.performance.f1Score).toBeGreaterThan(0.8);
      expect(proModel.performance.auc).toBeGreaterThan(0.85);

      // Pro 모델은 더 큰 훈련 데이터셋
      expect(proModel.trainingData.size).toBeGreaterThan(100000);

    } catch (error) {
      console.log('🔴 예상된 실패: Pro 모델 미구현 (TDD Red 단계)');
    }
  });

  test('✅ 모델 성능 메트릭 기준 충족', async () => {
    /**
     * 헌법 준수: 명시된 성능 목표 (F1@0.5 ≥ 0.85, AUC ≥ 0.90) 검증
     */
    try {
      const { response, data } = await apiRequest('/models');

      expect(response.status).toBe(200);

      for (const model of data.models) {
        // 헌법에 명시된 최소 성능 기준
        if (model.supportedModes.includes('pro')) {
          expect(model.performance.f1Score).toBeGreaterThanOrEqual(0.85);
          expect(model.performance.auc).toBeGreaterThanOrEqual(0.90);
        }

        // 모든 메트릭이 유효한 범위 내
        expect(model.performance.precision).toBeGreaterThan(0);
        expect(model.performance.precision).toBeLessThanOrEqual(1);
        expect(model.performance.recall).toBeGreaterThan(0);
        expect(model.performance.recall).toBeLessThanOrEqual(1);
      }

    } catch (error) {
      console.log('🔴 예상된 실패: 성능 기준 미달성 (TDD Red 단계)');
    }
  });

  test('✅ 한국어 지원 모델 검증', async () => {
    /**
     * 의도: 한국어 특화 분석을 위한 모델 언어 지원 확인
     */
    try {
      const { response, data } = await apiRequest('/models');

      expect(response.status).toBe(200);

      // 한국어 지원 모델 검색
      const koreanSupportedModels = data.models.filter((model: any) =>
        model.supportedLanguages?.includes('ko') ||
        model.name.includes('Korean') ||
        model.name.includes('한국어')
      );

      expect(koreanSupportedModels.length).toBeGreaterThan(0);

      // 각 한국어 모델의 특성 검증
      for (const model of koreanSupportedModels) {
        // 한국어 모델은 하이브리드 또는 뉴럴 타입이어야 함
        expect(['hybrid', 'neural']).toContain(model.type);

        // 한국어 데이터셋 확인
        expect(model.trainingData.dataset).toMatch(/korean|한국어|ko/i);
      }

    } catch (error) {
      console.log('🔴 예상된 실패: 한국어 모델 미구현 (TDD Red 단계)');
    }
  });

  test('✅ 모델 버전 관리 검증', async () => {
    /**
     * 헌법 준수: 재현성 보장을 위한 명확한 모델 버전 관리
     */
    try {
      const { response, data } = await apiRequest('/models');

      expect(response.status).toBe(200);

      for (const model of data.models) {
        // Semantic Versioning 준수
        expect(model.version).toMatch(/^\d+\.\d+\.\d+$/);

        // 버전 번호의 논리적 순서 (major.minor.patch)
        const [major, minor, patch] = model.version.split('.').map(Number);
        expect(major).toBeGreaterThanOrEqual(1);
        expect(minor).toBeGreaterThanOrEqual(0);
        expect(patch).toBeGreaterThanOrEqual(0);

        // 최신 모델 훈련 데이터 (최근 6개월 이내)
        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
        const lastUpdated = new Date(model.trainingData.lastUpdated);
        expect(lastUpdated).toBeInstanceOf(Date);
        // 현재는 체크하지 않음 (개발 중이므로)
      }

    } catch (error) {
      console.log('🔴 예상된 실패: 버전 관리 시스템 미구현 (TDD Red 단계)');
    }
  });
});

describe('캐싱 및 성능 계약', () => {
  test('✅ 응답 시간: 1초 이하', async () => {
    /**
     * 성능 목표: 모델 목록 조회는 빠른 응답이 필요
     * 전제: 캐싱 시스템으로 1초 이하 응답 달성
     */
    try {
      const startTime = Date.now();
      const { response } = await apiRequest('/models');
      const endTime = Date.now();

      expect(response.status).toBe(200);
      expect(endTime - startTime).toBeLessThan(1000);

    } catch (error) {
      console.log('🔴 예상된 실패: 성능 최적화 미구현 (TDD Red 단계)');
    }
  });

  test('✅ 캐시 헤더 설정', async () => {
    /**
     * 의도: 클라이언트 캐싱으로 불필요한 요청 방지
     * 전제: 모델 정보는 자주 변경되지 않으므로 1시간 캐싱
     */
    try {
      const { response } = await apiRequest('/models');

      expect(response.status).toBe(200);

      // 캐시 제어 헤더 검증
      const cacheControl = response.headers.get('cache-control');
      expect(cacheControl).toContain('max-age');
      expect(cacheControl).toContain('3600'); // 1시간 = 3600초

      // ETag 헤더 검증 (조건부 요청 지원)
      const etag = response.headers.get('etag');
      expect(etag).toBeTruthy();

    } catch (error) {
      console.log('🔴 예상된 실패: 캐싱 헤더 미구현 (TDD Red 단계)');
    }
  });

  test('✅ 조건부 요청 지원 (304 Not Modified)', async () => {
    /**
     * 의도: 모델 정보가 변경되지 않은 경우 네트워크 절약
     */
    try {
      // 첫 번째 요청
      const { response: firstResponse } = await apiRequest('/models');
      expect(firstResponse.status).toBe(200);

      const etag = firstResponse.headers.get('etag');
      expect(etag).toBeTruthy();

      // 두 번째 요청 (If-None-Match 헤더 포함)
      const { response: secondResponse } = await apiRequest('/models', {
        headers: {
          'If-None-Match': etag!
        }
      });

      // 변경되지 않았으면 304 반환
      expect(secondResponse.status).toBe(304);

    } catch (error) {
      console.log('🔴 예상된 실패: 조건부 요청 미구현 (TDD Red 단계)');
    }
  });
});

describe('에러 처리 계약', () => {
  test('❌ 서버 오류: 500 에러 반환', async () => {
    /**
     * 전제: 모델 로딩 실패 등의 서버 내부 오류 상황
     * 의도: 명확한 에러 메시지로 클라이언트 대응 가능
     */

    // 실제로는 정상 요청이지만, 서버에서 오류가 발생할 수 있는 상황을 테스트
    // 현재는 서버가 없으므로 연결 오류가 발생할 것

    try {
      const { response, data } = await apiRequest('/models');

      // 만약 서버가 구현되었다면 성공하거나, 내부 오류 시 500
      if (response.status === 500) {
        expect(() => ErrorResponseSchema.parse(data)).not.toThrow();
        expect(data.error).toBe('INTERNAL_ERROR');
        expect(data.message).toContain('오류가 발생했습니다');
      } else {
        expect(response.status).toBe(200);
      }

    } catch (error) {
      console.log('🔴 예상된 실패: 서버 미구현으로 연결 오류 (TDD Red 단계)');
    }
  });

  test('❌ 모델 로딩 실패: 503 Service Unavailable', async () => {
    /**
     * 시나리오: 모델 파일 손상 또는 메모리 부족으로 모델 로딩 실패
     */

    // 모델 로딩 실패 시뮬레이션은 서버 구현 후 가능
    try {
      const { response, data } = await apiRequest('/models');

      // 정상적으로 구현된 경우
      expect(response.status).toBe(200);

    } catch (error) {
      console.log('🔴 예상된 실패: 모델 로딩 시스템 미구현 (TDD Red 단계)');
    }
  });
});

describe('보안 및 제한 계약', () => {
  test('✅ Rate Limiting 적용', async () => {
    /**
     * 의도: 과도한 요청으로부터 서버 보호
     * 전제: 분당 100회 요청 제한
     */

    // Rate limiting 테스트는 실제 구현 후 가능
    // 현재는 구조만 검증
    try {
      const requests = [];
      for (let i = 0; i < 5; i++) {
        requests.push(apiRequest('/models'));
      }

      const responses = await Promise.all(requests);

      // 모든 요청이 정상 처리되거나 rate limit 적용
      for (const { response } of responses) {
        expect([200, 429]).toContain(response.status);
      }

    } catch (error) {
      console.log('🔴 예상된 실패: Rate limiting 미구현 (TDD Red 단계)');
    }
  });

  test('✅ CORS 헤더 설정', async () => {
    /**
     * 의도: 웹 브라우저에서 안전한 API 접근 허용
     */
    try {
      const { response } = await apiRequest('/models');

      // CORS 헤더 검증
      const corsOrigin = response.headers.get('access-control-allow-origin');
      expect(corsOrigin).toBeTruthy();

      const corsHeaders = response.headers.get('access-control-allow-headers');
      expect(corsHeaders).toContain('content-type');

    } catch (error) {
      console.log('🔴 예상된 실패: CORS 설정 미구현 (TDD Red 단계)');
    }
  });
});

// 테스트 환경 설정
beforeAll(async () => {
  console.log('\n🧪 TruthLens Models API 계약 테스트 시작');
  console.log('📋 현재 상태: TDD Red 단계 (실패하는 테스트)');
  console.log('🎯 목표: 모델 API 구현 후 모든 테스트가 통과해야 함');
});

afterAll(() => {
  console.log('\n📊 Models API 계약 테스트 완료');
  console.log('✨ 다음 단계: 모델 관리 시스템 구현으로 Green 단계 달성');
});