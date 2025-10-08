/**
 * TruthLens 실제 백엔드 통합 테스트 헬퍼 유틸리티
 *
 * 목적: 실제 백엔드 서버와의 통신을 위한 공통 유틸리티 함수들
 * 특징: Mock 없는 순수 백엔드 통신, 실제 API 검증, 에러 처리
 */

import { Page, expect, APIRequestContext } from '@playwright/test';

// 실제 백엔드 엔드포인트 설정
export const BACKEND_ENDPOINTS = {
  health: '/api/health',
  analyze: '/api/analyze',
  history: '/api/history',
  feedback: '/api/feedback'
};

// 실제 테스트용 텍스트 샘플
export const REAL_TEXT_SAMPLES = {
  korean: {
    human_like: [
      '오늘 아침에 카페에서 커피를 마시는데 갑자기 비가 내리기 시작했다. 우산을 안 가져와서 당황했지만, 카페 사장님이 우산을 빌려주셔서 고마웠다.',
      '어제 친구와 영화를 보러 갔는데 정말 재미있었다. 액션 장면이 많아서 몰입도가 높았고, 배우들의 연기도 훌륭했다. 다음에도 이런 영화가 나오면 또 보고 싶다.',
      '최근에 새로운 취미를 시작했다. 요리인데, 처음에는 어려웠지만 점점 익숙해지고 있다. 특히 파스타 만들기에 도전하고 있는데 생각보다 어렵더라.'
    ],
    ai_like: [
      '인공지능 기술의 발전은 현대 사회에 혁신적인 변화를 가져오고 있습니다. 특히 자연어 처리 분야에서의 발전은 다양한 산업 분야에 적용되어 효율성을 크게 향상시키고 있습니다.',
      '데이터 과학의 중요성이 점점 증가하고 있으며, 이는 기업의 의사결정 과정에서 핵심적인 역할을 담당하고 있습니다. 빅데이터 분석을 통해 얻어진 인사이트는 비즈니스 성과에 직접적인 영향을 미치고 있습니다.',
      '지속가능한 발전을 위한 녹색 기술의 개발이 전 세계적으로 주목받고 있습니다. 친환경 에너지 솔루션과 탄소 중립 기술의 도입은 환경 보호와 경제 성장을 동시에 추구하는 중요한 방안으로 인식되고 있습니다.'
    ],
    mixed: [
      '요즘 ChatGPT 같은 AI 도구들이 정말 많이 나오고 있다. 사용해보니 생각보다 유용한 경우가 많았다. 특히 번역이나 문서 작성할 때 도움이 되더라. 하지만 가끔 틀린 정보를 제공하기도 해서 검증이 필요한 것 같다.',
      '최근 인공지능 기술의 발전 속도가 정말 빠르다고 느낀다. 내 주변에서도 업무에 AI를 활용하는 사람들이 늘어나고 있고, 이런 변화에 적응하는 것이 중요할 것 같다.',
      '머신러닝과 딥러닝 기술이 발전하면서 우리 일상생활에도 많은 변화가 생기고 있다. 스마트폰 카메라의 AI 기능부터 추천 시스템까지, 정말 다양한 곳에서 활용되고 있더라.'
    ]
  },
  english: {
    human_like: [
      'I went to the new coffee shop downtown yesterday and was pleasantly surprised by their unique brewing method. The barista explained the whole process while making my order, which I found really interesting.',
      'My dog has this funny habit of stealing socks from the laundry basket. Yesterday I found a whole collection of them under his bed. I guess he thinks they\'re some kind of treasure!',
      'Been trying to learn guitar for the past few months. My fingers are finally getting used to the chord positions, though I still struggle with barre chords. Practice makes perfect, I suppose.'
    ],
    ai_like: [
      'Artificial intelligence technologies continue to advance rapidly across multiple domains, revolutionizing traditional approaches to problem-solving and decision-making processes in various industries.',
      'The implementation of machine learning algorithms has demonstrated significant improvements in efficiency and accuracy across numerous applications, from healthcare diagnostics to financial modeling.',
      'Sustainable development practices are becoming increasingly important as organizations recognize the need to balance economic growth with environmental responsibility and social impact.'
    ],
    mixed: [
      'I\'ve been experimenting with ChatGPT for my work lately and it\'s quite impressive. The AI can help with brainstorming ideas and drafting emails, though I always double-check its suggestions. It\'s like having a smart assistant that never gets tired.',
      'Machine learning is everywhere these days. From Netflix recommendations to spam filtering in email, AI algorithms are constantly working behind the scenes. Sometimes I wonder how much of my digital experience is being shaped by these systems.',
      'Started learning about prompt engineering recently. It\'s fascinating how the way you phrase a question to an AI can dramatically change the response. There\'s definitely an art to communicating effectively with these language models.'
    ]
  }
};

// 실제 백엔드 서버 상태 확인
export async function checkBackendHealth(request: APIRequestContext, baseURL: string): Promise<boolean> {
  try {
    const response = await request.get(`${baseURL}${BACKEND_ENDPOINTS.health}`);
    const data = await response.json();

    console.log('🏥 백엔드 헬스체크:', {
      status: response.status(),
      data
    });

    return response.ok() && data.status === 'healthy';
  } catch (error) {
    console.error('❌ 백엔드 헬스체크 실패:', error);
    return false;
  }
}

// 실제 분석 API 호출
export async function callAnalysisAPI(
  request: APIRequestContext,
  baseURL: string,
  text: string,
  mode: 'lite' | 'pro' = 'lite'
): Promise<any> {
  const startTime = Date.now();

  try {
    const response = await request.post(`${baseURL}${BACKEND_ENDPOINTS.analyze}`, {
      data: {
        text,
        mode,
        language: detectLanguage(text)
      },
      headers: {
        'Content-Type': 'application/json'
      }
    });

    const endTime = Date.now();
    const responseTime = endTime - startTime;

    const responseData = await response.json();

    console.log('📡 분석 API 호출:', {
      status: response.status(),
      responseTime: `${responseTime}ms`,
      mode,
      textLength: text.length,
      success: response.ok()
    });

    if (!response.ok()) {
      throw new Error(`API 호출 실패: ${response.status()} - ${responseData.message || '알 수 없는 오류'}`);
    }

    return {
      ...responseData,
      _metadata: {
        responseTime,
        status: response.status(),
        mode,
        textLength: text.length
      }
    };
  } catch (error) {
    console.error('❌ 분석 API 호출 실패:', error);
    throw error;
  }
}

// 페이지에서 실제 분석 수행
export async function performRealAnalysis(
  page: Page,
  text: string,
  mode: 'lite' | 'pro' = 'lite',
  options: {
    timeout?: number;
    expectSuccess?: boolean;
    trackMetrics?: boolean;
  } = {}
): Promise<{
  probability: number;
  confidence: number;
  processingTime: number;
  metadata?: any;
}> {
  const {
    timeout = 15000,
    expectSuccess = true,
    trackMetrics = true
  } = options;

  // 분석 시작 전 상태 확인
  await expect(page.locator('[data-testid="text-input"]')).toBeVisible();
  await expect(page.locator('[data-testid="analyze-button"]')).toBeVisible();

  // 텍스트 입력
  await page.locator('[data-testid="text-input"]').clear();
  await page.locator('[data-testid="text-input"]').fill(text);

  // 모드 선택
  await page.locator(`[data-testid="mode-${mode}"]`).click();

  // 분석 시작 시간 측정
  const startTime = Date.now();

  // 분석 버튼 클릭
  await page.locator('[data-testid="analyze-button"]').click();

  // 로딩 상태 확인
  await expect(page.locator('[data-testid="loading-spinner"]')).toBeVisible();

  if (expectSuccess) {
    // 결과 대기
    await expect(page.locator('[data-testid="analysis-result"]')).toBeVisible({ timeout });

    const endTime = Date.now();
    const processingTime = endTime - startTime;

    // 결과 추출
    const probabilityText = await page.locator('[data-testid="ai-probability-value"]').textContent();
    const probability = parseInt(probabilityText?.replace(/[^\d]/g, '') || '0');

    const confidenceText = await page.locator('[data-testid="confidence-score"]').textContent();
    const confidence = parseFloat(confidenceText?.replace(/[^\d.]/g, '') || '0');

    // 추가 메타데이터 수집
    let metadata = {};
    if (trackMetrics) {
      metadata = await collectAnalysisMetadata(page, mode);
    }

    console.log('📊 분석 완료:', {
      probability: `${probability}%`,
      confidence: `${(confidence * 100).toFixed(1)}%`,
      processingTime: `${processingTime}ms`,
      mode,
      textLength: text.length
    });

    return {
      probability,
      confidence,
      processingTime,
      metadata
    };
  } else {
    // 에러 상황 대기
    await expect(page.locator('[data-testid="error-message"]')).toBeVisible({ timeout });

    const endTime = Date.now();
    const processingTime = endTime - startTime;

    throw new Error(`분석 실패 (${processingTime}ms)`);
  }
}

// 분석 결과 메타데이터 수집
export async function collectAnalysisMetadata(page: Page, mode: string): Promise<any> {
  return await page.evaluate((analysisMode) => {
    const metadata: any = {
      mode: analysisMode,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      viewport: {
        width: window.innerWidth,
        height: window.innerHeight
      }
    };

    // 성능 메트릭 수집
    if (performance.getEntriesByType) {
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      if (navigation) {
        metadata.performance = {
          domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
          loadComplete: navigation.loadEventEnd - navigation.loadEventStart
        };
      }

      // 리소스 타이밍
      const resources = performance.getEntriesByType('resource');
      metadata.resourceCount = resources.length;
    }

    // 메모리 사용량 (지원되는 경우)
    if ((performance as any).memory) {
      metadata.memory = {
        used: (performance as any).memory.usedJSHeapSize,
        total: (performance as any).memory.totalJSHeapSize,
        limit: (performance as any).memory.jsHeapSizeLimit
      };
    }

    return metadata;
  }, mode);
}

// 실제 네트워크 지연 측정
export async function measureNetworkLatency(
  request: APIRequestContext,
  baseURL: string,
  endpoint: string = BACKEND_ENDPOINTS.health
): Promise<number> {
  const startTime = Date.now();

  try {
    const response = await request.get(`${baseURL}${endpoint}`);
    const endTime = Date.now();

    const latency = endTime - startTime;

    console.log(`📡 네트워크 지연 (${endpoint}): ${latency}ms`);

    return latency;
  } catch (error) {
    console.error('❌ 네트워크 지연 측정 실패:', error);
    return -1;
  }
}

// 실제 부하 테스트
export async function performLoadTest(
  request: APIRequestContext,
  baseURL: string,
  concurrency: number = 5,
  requests: number = 20
): Promise<{
  successCount: number;
  errorCount: number;
  averageResponseTime: number;
  errors: string[];
}> {
  if (!baseURL) {
    throw new Error('baseURL is required');
  }
  console.log(`🔄 부하 테스트 시작: ${concurrency}개 동시 연결, ${requests}개 요청`);

  const results: Array<{ success: boolean; responseTime: number; error?: string }> = [];
  const testTexts = Object.values(REAL_TEXT_SAMPLES.korean.human_like);

  // 동시 요청 생성
  const batches = [];
  for (let i = 0; i < requests; i += concurrency) {
    const batchPromises = [];

    for (let j = 0; j < concurrency && (i + j) < requests; j++) {
      const text = testTexts[(i + j) % testTexts.length];
      batchPromises.push(performSingleLoadTestRequest(request, baseURL, text, i + j));
    }

    batches.push(Promise.allSettled(batchPromises));
  }

  // 배치별로 실행
  for (const batch of batches) {
    const batchResults = await batch;

    batchResults.forEach(result => {
      if (result.status === 'fulfilled') {
        results.push(result.value);
      } else {
        results.push({
          success: false,
          responseTime: 0,
          error: result.reason?.message || '알 수 없는 오류'
        });
      }
    });

    // 배치 간 잠시 대기
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  // 결과 분석
  const successCount = results.filter(r => r.success).length;
  const errorCount = results.filter(r => !r.success).length;
  const averageResponseTime = results
    .filter(r => r.success)
    .reduce((sum, r) => sum + r.responseTime, 0) / successCount;

  const errors = results
    .filter(r => !r.success && r.error)
    .map(r => r.error!)
    .filter((error, index, arr) => arr.indexOf(error) === index); // 중복 제거

  console.log(`📊 부하 테스트 결과:`, {
    successCount,
    errorCount,
    successRate: `${((successCount / results.length) * 100).toFixed(1)}%`,
    averageResponseTime: `${averageResponseTime.toFixed(0)}ms`,
    errorTypes: errors.length
  });

  return {
    successCount,
    errorCount,
    averageResponseTime,
    errors
  };
}

// 단일 부하 테스트 요청
async function performSingleLoadTestRequest(
  request: APIRequestContext,
  baseURL: string,
  text: string,
  requestId: number
): Promise<{ success: boolean; responseTime: number; error?: string }> {
  const startTime = Date.now();

  try {
    const response = await request.post(`${baseURL}${BACKEND_ENDPOINTS.analyze}`, {
      data: {
        text,
        mode: 'lite',
        language: detectLanguage(text)
      },
      headers: {
        'Content-Type': 'application/json'
      }
    });

    const responseTime = Date.now() - startTime;

    if (!response.ok()) {
      const errorData = await response.json().catch(() => ({}));
      return {
        success: false,
        responseTime,
        error: `HTTP ${response.status()}: ${errorData.message || '알 수 없는 오류'}`
      };
    }

    await response.json(); // 응답 데이터 소비

    return {
      success: true,
      responseTime
    };
  } catch (error: any) {
    return {
      success: false,
      responseTime: Date.now() - startTime,
      error: error.message || '네트워크 오류'
    };
  }
}

// 언어 감지 유틸리티
export function detectLanguage(text: string): 'ko' | 'en' {
  const koreanCharPattern = /[ㄱ-ㅎ|ㅏ-ㅣ|가-힣]/;
  return koreanCharPattern.test(text) ? 'ko' : 'en';
}

// 실제 텍스트 샘플 랜덤 선택
export function getRandomTextSample(
  language: 'korean' | 'english' = 'korean',
  category: 'human_like' | 'ai_like' | 'mixed' = 'human_like'
): string {
  const samples = REAL_TEXT_SAMPLES[language][category];
  return samples[Math.floor(Math.random() * samples.length)];
}

// 분석 결과 검증
export function validateAnalysisResult(
  result: any,
  expectedRange?: [number, number],
  tolerance: number = 10
): {
  isValid: boolean;
  issues: string[];
} {
  const issues: string[] = [];

  // 기본 필드 검증
  if (typeof result.probability !== 'number' || result.probability < 0 || result.probability > 100) {
    issues.push('Invalid probability value');
  }

  if (typeof result.confidence !== 'number' || result.confidence < 0 || result.confidence > 1) {
    issues.push('Invalid confidence value');
  }

  if (typeof result.processingTime !== 'number' || result.processingTime < 0) {
    issues.push('Invalid processing time');
  }

  // 예상 범위 검증
  if (expectedRange) {
    const [minExpected, maxExpected] = expectedRange;
    if (result.probability < minExpected - tolerance || result.probability > maxExpected + tolerance) {
      issues.push(`Probability ${result.probability}% outside expected range ${minExpected}-${maxExpected}% (±${tolerance}%)`);
    }
  }

  return {
    isValid: issues.length === 0,
    issues
  };
}

// 백엔드 응답 시간 벤치마크
export async function benchmarkBackendPerformance(
  request: APIRequestContext,
  baseURL: string,
  iterations: number = 10
): Promise<{
  averageResponseTime: number;
  minResponseTime: number;
  maxResponseTime: number;
  p95ResponseTime: number;
  successRate: number;
}> {
  console.log(`⏱️ 백엔드 성능 벤치마크 시작 (${iterations}회 반복)`);

  const responseTimes: number[] = [];
  const errors: string[] = [];

  const testText = getRandomTextSample('korean', 'human_like');

  for (let i = 0; i < iterations; i++) {
    try {
      const result = await callAnalysisAPI(request, baseURL, testText, 'lite');
      responseTimes.push(result._metadata.responseTime);
    } catch (error: any) {
      errors.push(error.message);
      console.log(`❌ 벤치마크 ${i + 1} 실패:`, error.message);
    }

    // 서버 과부하 방지를 위한 잠시 대기
    if (i < iterations - 1) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  if (responseTimes.length === 0) {
    throw new Error('모든 벤치마크 요청이 실패했습니다.');
  }

  // 통계 계산
  responseTimes.sort((a, b) => a - b);

  const averageResponseTime = responseTimes.length > 0 ? responseTimes.reduce((sum, time) => sum + time, 0) / responseTimes.length : 0;
  const minResponseTime = responseTimes.length > 0 ? responseTimes[0]! : 0;
  const maxResponseTime = responseTimes.length > 0 ? responseTimes[responseTimes.length - 1]! : 0;
  const p95ResponseTime = responseTimes.length > 0 ? responseTimes[Math.floor(responseTimes.length * 0.95)]! : 0;
  const successRate = (responseTimes.length / iterations) * 100;

  const benchmark = {
    averageResponseTime: Math.round(averageResponseTime),
    minResponseTime,
    maxResponseTime,
    p95ResponseTime,
    successRate: Math.round(successRate * 100) / 100
  };

  console.log(`📊 벤치마크 결과:`, benchmark);

  return benchmark;
}