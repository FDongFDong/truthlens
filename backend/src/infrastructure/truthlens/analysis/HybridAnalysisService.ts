/* eslint-disable @typescript-eslint/prefer-readonly-parameter-types */
import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';

// 필요한 타입들 import
import type {
  ITextMetrics,
  IImprovementSuggestion,
  ITextAnalysisResultProps,
  IKoreanSpecificMetrics,
} from '../../../domain/truthlens/entities/TextAnalysisResult.js';
import type { IExtendedTextMetrics } from '../../../models/TextMetrics.js';
import type { AdvancedLinguisticMetrics } from '../../../services/AdvancedLinguisticAnalyzer.js';
import { TextAnalysisResult } from '../../../domain/truthlens/entities/TextAnalysisResult.js';
import type { TextAnalysisRequest } from '../../../domain/truthlens/entities/TextAnalysisRequest.js';
import type {
  IAnalysisService,
  IAnalysisCache,
} from '../../../domain/truthlens/services/IAnalysisService.js';
import { setCacheEntry } from '../../../routes/results.js';
import { AdvancedLinguisticAnalyzer } from '../../../services/AdvancedLinguisticAnalyzer.js';
import type { IAIDetectionService } from '../../../services/contracts/IAIDetectionService.js';
import { KoreanTextProcessor } from '../../../services/KoreanTextProcessor.js';
import { createLogger } from '../../../utils/logger.js';

export interface HybridAnalysisDependencies {
  cache: IAnalysisCache;
  aiDetectionService: IAIDetectionService;
}

interface BaseStats {
  sentences: string[];
  sentenceCount: number;
  words: string[];
  wordCount: number;
  characterCount: number;
  avgSentenceLength: number;
  vocabularyDiversity: number;
  syntaxComplexity: number;
}

// ===== I-prefix 타입 별칭들 (하위 호환성) =====
export type IHybridAnalysisDependencies = HybridAnalysisDependencies;
export type IBaseStats = BaseStats;

export class HybridAnalysisService implements IAnalysisService {
  private readonly _cache: IAnalysisCache;
  private readonly _advancedAnalyzer: AdvancedLinguisticAnalyzer;
  private readonly _aiDetectionService: IAIDetectionService;
  private readonly _koreanProcessor: KoreanTextProcessor;
  private readonly _logger: ReturnType<typeof createLogger>;

  constructor({
    cache,
    aiDetectionService,
  }: Readonly<IHybridAnalysisDependencies>) {
    this._cache = cache;
    this._advancedAnalyzer = new AdvancedLinguisticAnalyzer();
    this._aiDetectionService = aiDetectionService;
    this._koreanProcessor = new KoreanTextProcessor();
    this._logger = createLogger();

    // 강화된 로깅 (로거와 console.log 둘 다 사용)
    const logMessage = '🔧 HybridAnalysisService 생성됨';
    const logData = {
      hasAIDetectionService: Boolean(aiDetectionService),
      aiDetectionServiceType:
        aiDetectionService?.constructor?.name || 'undefined',
      hasKoreanProcessor: Boolean(this._koreanProcessor),
      koreanProcessorReady: this._koreanProcessor?.isReady() || false,
      timestamp: new Date().toISOString(),
    };

    console.log(logMessage, logData);
    this._logger.info(logMessage, logData);
  }

  public async analyze(
    request: TextAnalysisRequest,
    _requestId: string
  ): Promise<TextAnalysisResult> {
    void _requestId;
    const startedAt = Date.now();
    const textHash = this._generateHash(request.text);

    // 정상 캐시 동작 복구
    const cached = this._cache.get(textHash, request.mode);
    if (cached != null) {
      console.log('💰 캐시 히트 - 기존 결과 반환', {
        textHash: textHash.substring(0, 8),
        mode: request.mode,
      });
      this._cache.addProcessingMetric(Date.now() - startedAt, true);
      return cached;
    }

    console.log('🔍 캐시 미스 - 새로운 분석 실행', {
      textHash: textHash.substring(0, 8),
      mode: request.mode,
    });

    const metrics = await this._buildMetrics(request.text, request.mode);
    await this._simulateProcessingDelay(
      request.mode,
      request.text.length,
      metrics
    );
    // Pro/Lite 모드별 차별화된 AI 확률 계산
    const aiProbability =
      request.mode === 'pro'
        ? await this._estimateAiProbabilityPro(request.text, metrics)
        : await this._estimateAiProbabilityLite(request.text, metrics);
    const result = this._composeResult({
      request,
      textHash,
      metrics,
      aiProbability,
      startedAt,
    });

    this._cache.set(textHash, request.mode, result);
    this._cache.addProcessingMetric(Date.now() - startedAt, false);

    console.log('💾 캐시 저장 완료', {
      textHash: textHash.substring(0, 8),
      mode: request.mode,
    });

    // results 캐시에도 저장 (결과 조회용) - mode 포함하여 분리 저장
    const expiresAt = Date.now() + 24 * 60 * 60 * 1000; // 24시간 후 만료
    setCacheEntry(textHash, request.mode, {
      result: result.toJSON(),
      timestamp: Date.now(),
      expiresAt,
    });

    return result;
  }

  private _generateHash(text: Readonly<string>): string {
    return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
  }

  private async _buildMetrics(
    text: Readonly<string>,
    mode: 'lite' | 'pro'
  ): Promise<ITextMetrics> {
    try {
      // KoreanTextProcessor를 사용한 고급 분석 (19개 메트릭 포함)
      console.log('🔬 KoreanTextProcessor로 고급 분석 시작', {
        textLength: text.length,
        mode,
      });

      const koreanMetrics = await this._koreanProcessor.calculateMetrics({
        text,
        options: {
          includeReadability: true,
          includeSentiment: true,
          includeComplexity: true,
          includeStructural: true,
          includeGrammar: mode === 'pro', // Pro 모드에서만 문법 분석
        },
      });

      console.log('✅ KoreanTextProcessor 분석 완료', {
        vocabularyDiversity: koreanMetrics.vocabularyDiversity,
        syntaxComplexity: koreanMetrics.syntaxComplexity,
        hanjaRatio: koreanMetrics.koreanSpecific?.hanjaRatio,
        loanwordRatio: koreanMetrics.koreanSpecific?.loanwordRatio,
      });

      // Mode별 차별화된 분석
      // 🔧 FIX: Lite 모드에서도 advancedMetrics 계산하여 AI 탐지 정확도 향상
      const advancedMetrics = await this._getOrComputeAdvancedMetrics(text);

      return {
        ...koreanMetrics,
        // 모든 모드에서 고급 언어학적 메트릭 제공 (캐싱으로 성능 최적화)
        advancedLinguistics: advancedMetrics,
      };
    } catch (error) {
      // Fallback: 기존 방식으로 분석
      this._logger.warn('⚠️ KoreanTextProcessor 실패 - fallback 사용', {
        error: error instanceof Error ? error.message : String(error),
        textLength: text.length,
      });

      const baseStats = this._computeBaseStats(text);
      const koreanSpecific = this._computeKoreanMetrics(text, baseStats);
      const qualityMetrics = this._calculateQualityMetrics(
        text,
        baseStats,
        mode
      );

      // 🔧 FIX: Fallback에서도 모든 모드에서 advancedMetrics 계산
      const advancedMetrics = await this._getOrComputeAdvancedMetrics(text);

      return {
        characterCount: baseStats.characterCount,
        wordCount: baseStats.wordCount,
        sentenceCount: baseStats.sentenceCount,
        avgSentenceLength: baseStats.avgSentenceLength,
        vocabularyDiversity: baseStats.vocabularyDiversity,
        syntaxComplexity: baseStats.syntaxComplexity,
        koreanSpecific,
        advancedLinguistics: advancedMetrics,
        readabilityScore: qualityMetrics.readabilityScore,
        grammarScore: qualityMetrics.grammarScore,
        structuralScore: qualityMetrics.structuralScore,
      };
    }
  }

  /**
   * 고급 언어학적 메트릭 캐싱 시스템
   * AdvancedLinguisticMetrics를 캐시하여 중복 계산 방지
   */
  private async _getOrComputeAdvancedMetrics(
    text: string
  ): Promise<AdvancedLinguisticMetrics> {
    const textHash = this._generateHash(text);

    // 1. 캐시에서 확인
    const cachedMetrics = this._cache.getMetrics(textHash);
    if (cachedMetrics != null) {
      console.log('🎯 고급 메트릭 캐시 히트', {
        textHash: textHash.substring(0, 8),
      });
      return cachedMetrics;
    }

    console.log('🔬 고급 메트릭 캐시 미스 - 새로운 분석 실행', {
      textHash: textHash.substring(0, 8),
    });

    // 2. 캐시 미스 시 새로 계산
    const startTime = Date.now();
    const advancedMetrics = this._advancedAnalyzer.analyzeText(text);
    const computeTime = Date.now() - startTime;

    console.log('💾 고급 메트릭 캐시 저장', {
      textHash: textHash.substring(0, 8),
      computeTime: `${computeTime}ms`,
    });

    // 3. 캐시에 저장
    this._cache.setMetrics(textHash, advancedMetrics);

    return advancedMetrics;
  }

  private _computeBaseStats(text: Readonly<string>): IBaseStats {
    const sentences = text
      .split(/[.!?]+/)
      .filter(sentence => sentence.trim().length > 0);
    const sentenceCount = Math.max(1, sentences.length);

    const words = text
      .replace(/[^\w\s가-힣]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 0);
    const wordCount = words.length;

    const characterCount = text.length;
    const avgSentenceLength =
      sentenceCount > 0 ? characterCount / sentenceCount : 0;
    const uniqueWords = new Set(words.map(word => word.toLowerCase()));
    const vocabularyDiversity =
      wordCount > 0 ? uniqueWords.size / wordCount : 0;
    const syntaxComplexity = Math.min(
      1,
      (avgSentenceLength / 100) * 0.5 + vocabularyDiversity * 0.5
    );

    return {
      sentences,
      sentenceCount,
      words,
      wordCount,
      characterCount,
      avgSentenceLength: Math.round(avgSentenceLength * 10) / 10,
      vocabularyDiversity: Math.round(vocabularyDiversity * 100) / 100,
      syntaxComplexity: Math.round(syntaxComplexity * 100) / 100,
    };
  }

  private _computeKoreanMetrics(
    text: string,
    baseStats: IBaseStats
  ): IKoreanSpecificMetrics {
    const hanjaMatches = text.match(/[\u4e00-\u9fff]/g) ?? [];
    const hanjaRatio =
      baseStats.characterCount === 0
        ? 0
        : hanjaMatches.length / baseStats.characterCount;

    const loanwordMatches = text.match(/[a-zA-Z]+/g) ?? [];
    const loanwordRatio =
      baseStats.characterCount === 0
        ? 0
        : loanwordMatches.join('').length / baseStats.characterCount;

    const particleMatches =
      text.match(/은|는|이|가|을|를|에|의|로|와|과/g) ?? [];
    const particlePattern =
      baseStats.wordCount === 0
        ? 0
        : Math.min(1, particleMatches.length / baseStats.wordCount);

    const formalEndings = text.match(/습니다|입니다|합니다|됩니다/g) ?? [];
    const informalEndings = text.match(/해요|해|이야|야|지/g) ?? [];
    const totalEndings = formalEndings.length + informalEndings.length;
    const endingComplexity =
      totalEndings === 0
        ? 0
        : Math.min(1, totalEndings / baseStats.sentenceCount);

    return {
      particlePattern: Math.round(particlePattern * 100) / 100,
      endingComplexity: Math.round(endingComplexity * 100) / 100,
      hanjaRatio: Math.round(hanjaRatio * 100) / 100,
      loanwordRatio: Math.round(loanwordRatio * 100) / 100,
    };
  }

  private async _simulateProcessingDelay(
    mode: 'lite' | 'pro',
    textLength: number,
    metrics: ITextMetrics
  ): Promise<void> {
    const baseDelay = mode === 'pro' ? 400 : 220;
    const lengthDelay = Math.min(600, Math.floor(textLength / 40));
    const complexityDelay = Math.min(
      250,
      Math.round(metrics.syntaxComplexity * 220)
    );
    const endingComplexity = metrics.koreanSpecific?.endingComplexity ?? 0;
    const koreanSpecificDelay = Math.min(
      180,
      Math.round(endingComplexity * 180)
    );
    const jitterSeed =
      textLength +
      Math.round(metrics.syntaxComplexity * 100) +
      Math.round(endingComplexity * 100);
    const jitter = jitterSeed % 120;

    const delay =
      baseDelay + lengthDelay + complexityDelay + koreanSpecificDelay + jitter;
    await new Promise(resolve => setTimeout(resolve, delay));
  }

  /**
   * 공통 AI 확률 계산 로직 (Lite/Pro 모드 공통)
   * 기본 AIDetectionService 호출을 담당
   */
  private async _estimateAiProbabilityBase(
    text: string,
    metrics: ITextMetrics
  ): Promise<number> {
    console.log('🔍 DEBUG: _estimateAiProbabilityBase 호출됨', {
      textLength: text.length,
      hasAdvancedMetrics: Boolean(metrics.advancedLinguistics),
      advancedMetricsType: typeof metrics.advancedLinguistics,
    });

    try {
      this._logger.info(
        '🤖 AIDetectionService 호출 시작 (고급 분석 데이터 포함)',
        {
          textLength: text.length,
          textPreview: `${text.substring(0, 50)}...`,
          hasAdvancedMetrics: Boolean(metrics.advancedLinguistics),
        }
      );

      console.log('🔍 DEBUG: AIDetectionService 호출 직전');

      // 고급 분석 데이터를 AIDetectionService에 전달
      const detectionResult =
        await this._aiDetectionService.detectWithAdvancedMetrics({
          text,
          language: 'ko',
          model: 'advanced',
          threshold: 0.5,
          advancedMetrics: metrics.advancedLinguistics,
        });

      console.log('🔍 DEBUG: AIDetectionService 호출 완료', {
        probability: detectionResult.probability,
      });

      this._logger.info('✅ AIDetectionService 호출 성공', {
        probability: detectionResult.probability,
        confidence: detectionResult.confidence,
        method: 'advanced-metrics',
      });

      return detectionResult.probability;
    } catch (error) {
      console.log('🔍 DEBUG: AIDetectionService 에러 발생', {
        errorMessage: error instanceof Error ? error.message : String(error),
        errorStack: error instanceof Error ? error.stack : undefined,
      });

      this._logger.error('❌ AIDetectionService 호출 실패 - fallback 사용', {
        error: error instanceof Error ? error.message : String(error),
        textLength: text.length,
      });

      // Fallback: 기본 휴리스틱 기반 확률 계산
      return this._fallbackProbabilityCalculation(text, metrics);
    }
  }

  private async _estimateAiProbabilityLite(
    text: string,
    metrics: ITextMetrics
  ): Promise<number> {
    // Lite 모드: 기본 AI 검출 로직만 사용
    return await this._estimateAiProbabilityBase(text, metrics);
  }

  private _fallbackProbabilityCalculation(
    text: string,
    metrics: ITextMetrics
  ): number {
    let probability = 0.35; // 기본값

    console.log('🔄 Data-driven fallback 분석 시작', {
      textLength: text.length,
      vocabDiversity: metrics.vocabularyDiversity,
      syntaxComplexity: metrics.syntaxComplexity,
    });

    // 1. 언어학적 데이터 분석: 문장 구조 복잡도
    const avgSentenceLength = metrics.avgSentenceLength ?? 0;

    // AI는 일정한 문장 길이를 선호하는 경향 (통계적 분석)
    const lengthFactor = Math.abs(avgSentenceLength - 45); // 45자가 AI 선호 길이
    if (lengthFactor < 10) {
      probability += 0.12; // AI 선호 길이대
    } else if (avgSentenceLength > 60) {
      probability += 0.08; // 매우 긴 문장도 AI 특성
    }

    // 2. 어휘 다양성 데이터 분석 (TTR 기반)
    const vocabDiversity = metrics.vocabularyDiversity ?? 0;
    if (vocabDiversity < 0.4) {
      probability += 0.18; // 낮은 어휘 다양성 = AI 특성
    } else if (vocabDiversity > 0.8) {
      probability -= 0.12; // 높은 어휘 다양성 = 인간 특성
    }

    // 3. 문장 구조 복잡도 데이터 분석
    const syntaxComplexity = metrics.syntaxComplexity ?? 0;
    if (syntaxComplexity < 0.3) {
      probability += 0.15; // 단순한 구조 = AI 특성
    } else if (syntaxComplexity > 0.7) {
      probability -= 0.1; // 복잡한 구조 = 인간 특성
    }

    // 4. 한국어 특화 언어학적 분석
    if (metrics.koreanSpecific != null) {
      const { hanjaRatio, loanwordRatio, particlePattern, endingComplexity } =
        metrics.koreanSpecific;

      // 한자 사용률 분석 (AI는 한자를 과도하게 사용하거나 전혀 사용하지 않는 경향)
      if (hanjaRatio > 0.15 || hanjaRatio === 0) {
        probability += 0.08;
      }

      // 외래어 사용 패턴 (AI는 외래어를 일관성 있게 사용)
      if (loanwordRatio > 0.1 && loanwordRatio < 0.3) {
        probability += 0.06;
      }

      // 조사 사용 패턴 (AI는 조사 사용이 과도하게 정확함)
      if (particlePattern > 0.8) {
        probability += 0.07;
      }

      // 어미 복잡도 (AI는 일관된 어미 사용)
      if (endingComplexity > 0.7 || endingComplexity < 0.2) {
        probability += 0.05;
      }
    }

    // 5. 문장 길이 분산 분석 (AI는 균일한 문장 길이 선호)
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    if (sentences.length > 1) {
      const lengthVariance = this._calculateVariance(
        sentences.map(s => s.trim().length)
      );

      // 낮은 분산 = AI 특성 (균일한 문장 길이)
      if (lengthVariance < 100) {
        probability += 0.1;
      } else if (lengthVariance > 400) {
        probability -= 0.08; // 높은 분산 = 인간 특성
      }
    }

    const finalProbability = Math.min(
      1,
      Math.max(0, Math.round(probability * 100) / 100)
    );

    console.log('✅ Data-driven fallback 분석 완료', {
      finalProbability,
      factors: {
        lengthFactor: Math.round(lengthFactor),
        vocabDiversity,
        syntaxComplexity,
        hanjaRatio: metrics.koreanSpecific?.hanjaRatio,
        loanwordRatio: metrics.koreanSpecific?.loanwordRatio,
      },
    });

    return finalProbability;
  }

  // Pro 모드 전용: 27개 메트릭을 종합한 정교한 AI 확률 계산
  // eslint-disable-next-line complexity
  private async _estimateAiProbabilityPro(
    text: string,
    metrics: ITextMetrics
  ): Promise<number> {
    // 1. 기본 확률 (공통 기반 로직 사용 - Lite 의존성 제거)
    let probability = await this._estimateAiProbabilityBase(text, metrics);

    // 2. Pro 모드 전용: 고급 메트릭이 있는 경우에만 추가 분석
    if (metrics.advancedLinguistics != null) {
      const advanced = metrics.advancedLinguistics as Record<string, unknown>;

      // === v2 AI 검출 메트릭 (4개) ===
      if (
        advanced['aiDetectionV2'] != null &&
        typeof advanced['aiDetectionV2'] === 'object'
      ) {
        const v2 = advanced['aiDetectionV2'] as Record<string, unknown>;

        // POS 전이확률이 너무 규칙적이면 AI 가능성 증가
        if (
          typeof v2['posTransitionProbability'] === 'number' &&
          v2['posTransitionProbability'] > 0.7
        ) {
          probability += 0.15;
        }

        // 문단 길이가 너무 균일하면 AI 가능성 증가
        if (
          typeof v2['paragraphLengthVariance'] === 'number' &&
          v2['paragraphLengthVariance'] < 0.1
        ) {
          probability += 0.12;
        }

        // 어미 패턴이 단조로우면 AI 가능성 증가
        if (
          typeof v2['particlePatternDiversity'] === 'number' &&
          v2['particlePatternDiversity'] < 0.05
        ) {
          probability += 0.08;
        }

        // 문장 간 유사도가 너무 높으면 AI 가능성 증가
        if (
          typeof v2['semanticSimilarityVariance'] === 'number' &&
          v2['semanticSimilarityVariance'] < 0.1
        ) {
          probability += 0.12;
        }
      }

      // === 고급 언어학적 메트릭 (23개) ===

      // 어휘 다양성 분석
      if (advanced['vocabularyDiversity'] != null) {
        const vocab = advanced['vocabularyDiversity'] as Record<
          string,
          unknown
        >;
        // TTR이 너무 낮으면 어휘 반복 → AI 가능성 증가
        if (typeof vocab['ttr'] === 'number' && vocab['ttr'] < 0.3) {
          probability += 0.08;
        }
        // Hapax ratio가 너무 낮으면 → AI 가능성 증가
        if (
          typeof vocab['hapaxRatio'] === 'number' &&
          vocab['hapaxRatio'] < 0.2
        ) {
          probability += 0.06;
        }
      }

      // 언어 모델 분석
      if (advanced['languageModel'] != null) {
        const lm = advanced['languageModel'] as Record<string, unknown>;
        // Perplexity가 너무 낮으면 예측 가능한 텍스트 → AI 가능성 증가
        if (
          typeof lm['avgPerplexity'] === 'number' &&
          lm['avgPerplexity'] < 5.0
        ) {
          probability += 0.12;
        }
      }

      // 문장 리듬 분석
      if (advanced['sentenceRhythm'] != null) {
        const rhythm = advanced['sentenceRhythm'] as Record<string, unknown>;
        // 문장 길이 변화가 너무 규칙적이면 → AI 가능성 증가
        if (
          typeof rhythm['coefficientVariation'] === 'number' &&
          rhythm['coefficientVariation'] < 0.1
        ) {
          probability += 0.08;
        }
      }

      // 구두점 패턴 분석
      if (advanced['punctuationPattern'] != null) {
        const punct = advanced['punctuationPattern'] as Record<string, unknown>;
        // 구두점 패턴이 너무 단조로우면 → AI 가능성 증가
        if (
          typeof punct['punctuationBigramEntropy'] === 'number' &&
          punct['punctuationBigramEntropy'] < 1.0
        ) {
          probability += 0.06;
        }
      }

      // 문장 응집성 분석
      if (advanced['sentenceCoherence'] != null) {
        const coherence = advanced['sentenceCoherence'] as Record<
          string,
          unknown
        >;
        // 문장 간 유사도가 너무 높으면 → AI 가능성 증가
        if (
          typeof coherence['meanCosineSimilarity'] === 'number' &&
          coherence['meanCosineSimilarity'] > 0.8
        ) {
          probability += 0.1;
        }
      }

      // 주제 변화 분석
      if (advanced['topicDrift'] != null) {
        const topic = advanced['topicDrift'] as Record<string, unknown>;
        // 주제 일관성이 너무 높으면 → AI 가능성 증가
        if (
          typeof topic['topicConsistency'] === 'number' &&
          topic['topicConsistency'] > 0.95
        ) {
          probability += 0.08;
        }
      }

      // 문자 분석
      if (advanced['characterAnalysis'] != null) {
        const char = advanced['characterAnalysis'] as Record<string, unknown>;
        // 반복 부분 문자열 비율이 높으면 → AI 가능성 증가
        if (
          typeof char['repeatedSubstringRatio'] === 'number' &&
          char['repeatedSubstringRatio'] > 0.1
        ) {
          probability += 0.07;
        }
      }
    }

    return Math.min(1, Math.max(0, Math.round(probability * 100) / 100));
  }

  private _countWords(text: Readonly<string>): Map<string, number> {
    const words = text.split(/\s+/);
    const counts = new Map<string, number>();
    words.forEach(word => {
      if (word.length > 3) {
        counts.set(word, (counts.get(word) ?? 0) + 1);
      }
    });
    return counts;
  }

  private _calculateVariance(values: Readonly<number[]>): number {
    if (values.length === 0) {
      return 0;
    }
    const mean =
      values.reduce((total, value) => total + value, 0) / values.length;
    return (
      values.reduce((sum, value) => sum + (value - mean) ** 2, 0) /
      values.length
    );
  }

  private _composeResult(params: {
    request: TextAnalysisRequest;
    textHash: string;
    metrics: ITextMetrics;
    aiProbability: number;
    startedAt: number;
  }): TextAnalysisResult {
    const { request, textHash, metrics, aiProbability, startedAt } = params;
    const processingTimeMs = Date.now() - startedAt;
    const suggestions = this._generateSuggestions(
      request,
      metrics,
      aiProbability
    );

    const resultProps: ITextAnalysisResultProps = {
      id: uuidv4(),
      textHash,
      aiProbability: Math.round(aiProbability * 10000) / 10000,
      confidence: this._calculateConfidence(aiProbability, metrics),
      mode: request.mode,
      analyzedAt: new Date().toISOString(),
      processingTimeMs,
      modelInfo: {
        name: 'TruthLens-Korean-Hybrid',
        version: '1.0.0',
        type: 'hybrid',
      },
      textMetrics:
        request.options?.includeMetrics === false ? undefined : metrics,
      suggestions:
        request.mode === 'pro' && request.options?.includeSuggestions !== false
          ? suggestions
          : undefined,
    };

    return TextAnalysisResult.create(resultProps);
  }

  // eslint-disable-next-line max-lines-per-function
  private _generateSuggestions(
    request: TextAnalysisRequest,
    metrics: ITextMetrics | IExtendedTextMetrics,
    aiProbability: number
  ): IImprovementSuggestion[] {
    const prefix =
      request.text.length > 50
        ? `${request.text.slice(0, 50)}...`
        : request.text;
    const endingComplexity =
      'koreanSpecific' in metrics
        ? (metrics.koreanSpecific?.endingComplexity ?? 0)
        : 0;

    const candidates: Array<{
      condition: boolean;
      suggestion: Omit<IImprovementSuggestion, 'id'>;
    }> = [
      {
        condition: aiProbability > 0.7,
        suggestion: {
          type: 'style',
          priority: 1,
          content:
            '문장에 개인적인 경험이나 감정 표현을 추가하여 자연스러움을 높여보세요.',
          before: prefix,
          after: '',
          confidence: 0.85,
        },
      },
      {
        condition: aiProbability > 0.7,
        suggestion: {
          type: 'vocabulary',
          priority: 2,
          content: '어휘를 더 다양하게 사용하여 표현력을 향상시키세요.',
          before: prefix,
          after: '',
          confidence: 0.75,
        },
      },
      {
        condition:
          ('avgSentenceLength' in metrics ? metrics.avgSentenceLength : 0) > 30,
        suggestion: {
          type: 'structure',
          priority: 2,
          content: '문장이 너무 길어 읽기 어려울 수 있습니다.',
          before: prefix,
          after: '',
          confidence: 0.9,
        },
      },
      {
        condition: endingComplexity > 0.8,
        suggestion: {
          type: 'style',
          priority: 3,
          content: '지나치게 격식 있는 어조입니다.',
          before: prefix,
          after: '',
          confidence: 0.7,
        },
      },
      {
        condition:
          'lexicalDiversity' in metrics
            ? (metrics as IExtendedTextMetrics).lexicalDiversity.ttr < 0.3
            : 'vocabularyDiversity' in metrics
              ? (metrics as ITextMetrics).vocabularyDiversity < 0.3
              : false,
        suggestion: {
          type: 'vocabulary',
          priority: 2,
          content: '어휘 사용이 단조롭습니다.',
          before: prefix,
          after: '',
          confidence: 0.8,
        },
      },
      {
        condition:
          'languageModel' in metrics
            ? (metrics as IExtendedTextMetrics).languageModel.ngramPerplexity >
              50
            : 'syntaxComplexity' in metrics
              ? (metrics as ITextMetrics).syntaxComplexity < 0.5
              : false,
        suggestion: {
          type: 'clarity',
          priority: 1,
          content: '문장 구조를 개선하여 가독성을 높이세요.',
          before: prefix,
          after: '',
          confidence: 0.9,
        },
      },
    ];

    return candidates
      .filter(candidate => candidate.condition)
      .map(candidate => ({ id: uuidv4(), ...candidate.suggestion }));
  }

  private _calculateConfidence(
    aiProbability: number,
    metrics: ITextMetrics
  ): number {
    const probabilityFactor = aiProbability * 0.3;
    const diversityFactor = metrics.vocabularyDiversity * 0.15;
    const complexityFactor = metrics.syntaxComplexity * 0.25;
    const sentenceLengthFactor =
      Math.min(1, metrics.avgSentenceLength / 60) * 0.1;
    const koreanSpecificFactor =
      metrics.koreanSpecific != null
        ? (metrics.koreanSpecific.particlePattern +
            metrics.koreanSpecific.endingComplexity) *
          0.1
        : 0.06;

    const rawScore =
      0.55 +
      probabilityFactor +
      diversityFactor +
      complexityFactor +
      sentenceLengthFactor +
      koreanSpecificFactor;

    return Math.min(0.95, Math.round(Math.max(0.55, rawScore) * 1000) / 1000);
  }

  private _calculateQualityMetrics(
    text: Readonly<string>,
    baseStats: BaseStats,
    mode: 'lite' | 'pro'
  ): {
    readabilityScore: number;
    grammarScore: number;
    structuralScore: number;
  } {
    if (mode === 'lite') {
      // Lite 모드: 빠른 기본 분석
      const readabilityScore = this._calculateReadabilityScore(text, baseStats);
      const grammarScore = this._calculateGrammarScore(text, baseStats);
      const structuralScore = this._calculateStructuralScore(text, baseStats);

      return {
        readabilityScore: Math.round(readabilityScore * 1000) / 1000,
        grammarScore: Math.round(grammarScore * 1000) / 1000,
        structuralScore: Math.round(structuralScore * 1000) / 1000,
      };
    } else {
      // Pro 모드: 고급 정밀 분석
      const readabilityScore = this._calculateReadabilityScorePro(
        text,
        baseStats
      );
      const grammarScore = this._calculateGrammarScorePro(text, baseStats);
      const structuralScore = this._calculateStructuralScorePro(
        text,
        baseStats
      );

      return {
        readabilityScore: Math.round(readabilityScore * 1000) / 1000,
        grammarScore: Math.round(grammarScore * 1000) / 1000,
        structuralScore: Math.round(structuralScore * 1000) / 1000,
      };
    }
  }

  private _calculateReadabilityScore(
    text: Readonly<string>,
    baseStats: BaseStats
  ): number {
    // 기본 가독성 점수
    let readability = 0.7;

    // 평균 문장 길이 고려 (적정 길이: 15-25 단어)
    const idealLength = 20;
    const lengthDeviation =
      Math.abs(baseStats.avgSentenceLength - idealLength) / idealLength;
    const lengthPenalty = Math.min(0.3, lengthDeviation * 0.5);
    readability -= lengthPenalty;

    // 어휘 다양성 고려 (다양성이 높을수록 읽기 어려울 수 있음)
    const diversityFactor = Math.min(0.2, baseStats.vocabularyDiversity * 0.3);
    readability += diversityFactor;

    // 한글 특수 패턴 고려
    const hanjaCount = (text.match(/[一-龯]/g) ?? []).length;
    const hanjaRatio =
      baseStats.characterCount > 0 ? hanjaCount / baseStats.characterCount : 0;
    const hanjaPenalty = Math.min(0.15, hanjaRatio * 0.5); // 한자가 많으면 가독성 하락
    readability -= hanjaPenalty;

    // 복잡한 문장 구조 패널티
    const complexPatterns = text.match(/(?:[.,].*){3,}/g) ?? [];
    const complexityPenalty = Math.min(
      0.1,
      (complexPatterns.length / baseStats.sentenceCount) * 0.2
    );
    readability -= complexityPenalty;

    return Math.max(0.1, Math.min(0.95, readability));
  }

  private _calculateGrammarScore(
    text: Readonly<string>,
    baseStats: BaseStats
  ): number {
    // 기본 문법 점수
    let grammar = 0.85;

    // 조사 사용 패턴 분석 (한국어 문법의 핵심)
    const particles = text.match(/[가-힣]+[은는이가을를에의로와과]/g) ?? [];
    const properParticleRatio = particles.length / baseStats.wordCount;
    if (properParticleRatio < 0.1) {
      grammar -= 0.15; // 조사 사용이 부족하면 문법성 하락
    } else if (properParticleRatio > 0.4) {
      grammar -= 0.1; // 조사가 과도하면 부자연스러움
    }

    // 어미 일관성 검사
    const formalEndings = text.match(/습니다|입니다|합니다|됩니다/g) ?? [];
    const informalEndings = text.match(/해요|해|이야|야|지/g) ?? [];
    const totalEndings = formalEndings.length + informalEndings.length;

    if (totalEndings > 0) {
      const formalRatio = formalEndings.length / totalEndings;
      // 일관성 있게 격식체 또는 비격식체 사용 시 가산점
      if (formalRatio > 0.8 || formalRatio < 0.2) {
        grammar += 0.05;
      } else {
        // 격식체와 비격식체가 혼재하면 감점
        grammar -= 0.1;
      }
    }

    // 문장 부호 사용 적절성
    const punctuationMarks = text.match(/[.!?]/g) ?? [];
    const punctuationRatio = punctuationMarks.length / baseStats.sentenceCount;
    if (punctuationRatio < 0.8) {
      grammar -= 0.05; // 문장 부호 부족
    }

    // 띄어쓰기 오류 추정 (단순한 패턴 기반)
    const spacingErrors =
      text.match(/[가-힣][0-9]|[0-9][가-힣]|[가-힣]{10,}/g) ?? [];
    const spacingPenalty = Math.min(
      0.2,
      (spacingErrors.length / baseStats.wordCount) * 0.5
    );
    grammar -= spacingPenalty;

    return Math.max(0.1, Math.min(0.95, grammar));
  }

  private _calculateStructuralScore(
    text: Readonly<string>,
    baseStats: BaseStats
  ): number {
    // 기본 구조 점수
    let structure = 0.75;

    // 문장 길이의 일관성 (표준편차 기반)
    const sentenceLengths = baseStats.sentences
      .map(s => s.trim().length)
      .filter(len => len > 0);
    if (sentenceLengths.length > 1) {
      const mean =
        sentenceLengths.reduce((sum, len) => sum + len, 0) /
        sentenceLengths.length;
      const variance =
        sentenceLengths.reduce((sum, len) => sum + Math.pow(len - mean, 2), 0) /
        sentenceLengths.length;
      const stdDev = Math.sqrt(variance);
      const consistency = 1 - Math.min(1, stdDev / mean);
      structure += consistency * 0.15;
    }

    // 접속사 및 전환어 사용 (논리적 구조)
    const transitionWords = [
      '그러나',
      '하지만',
      '따라서',
      '그러므로',
      '또한',
      '게다가',
      '한편',
      '반면',
      '결국',
      '결론적으로',
      '요약하면',
      '먼저',
      '다음으로',
      '마지막으로',
      '첫째',
      '둘째',
      '셋째',
    ];

    const transitionCount = transitionWords.reduce(
      (count, word) => count + (text.includes(word) ? 1 : 0),
      0
    );

    const transitionRatio = transitionCount / baseStats.sentenceCount;
    if (transitionRatio > 0.1 && transitionRatio < 0.4) {
      structure += 0.1; // 적절한 전환어 사용
    } else if (transitionRatio > 0.5) {
      structure -= 0.05; // 과도한 전환어 사용
    }

    // 문단 구조 추정 (줄바꿈 기반)
    const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 0);
    if (paragraphs.length > 1) {
      const avgParagraphLength = text.length / paragraphs.length;
      // 적절한 문단 길이 (100-500 문자)
      if (avgParagraphLength >= 100 && avgParagraphLength <= 500) {
        structure += 0.1;
      }
    }

    // 어휘 복잡도와 구조의 균형
    const complexityStructureBalance =
      1 - Math.abs(baseStats.syntaxComplexity - 0.6);
    structure += complexityStructureBalance * 0.05;

    return Math.max(0.1, Math.min(0.95, structure));
  }

  // ===== PRO 모드 전용 고급 품질 분석 메서드들 =====

  private _calculateReadabilityScorePro(
    text: Readonly<string>,
    baseStats: BaseStats
  ): number {
    // 기본 가독성 점수 (더 정밀하게)
    let readability = this._calculateReadabilityScore(text, baseStats);

    // Pro 모드 추가 분석 요소들

    // 1. 문장 구조 복잡도 분석 (심화)
    const complexSentencePatterns =
      text.match(/[^.!?]*[,;][^.!?]*[,;][^.!?]*[.!?]/g) ?? [];
    const complexSentenceRatio =
      complexSentencePatterns.length / baseStats.sentenceCount;
    if (complexSentenceRatio > 0.3) {
      readability -= Math.min(0.15, complexSentenceRatio * 0.3); // 복잡한 문장이 많으면 가독성 하락
    }

    // 2. 전문용어 밀도 분석
    const technicalTerms =
      text.match(
        /[가-힣]{4,}(?:성|도|율|치|법|학|론|계|화|적|의|과|업|체|기|물|술|제)/g
      ) ?? [];
    const technicalTermRatio = technicalTerms.length / baseStats.wordCount;
    if (technicalTermRatio > 0.2) {
      readability -= Math.min(0.2, technicalTermRatio * 0.4); // 전문용어가 많으면 가독성 하락
    }

    // 3. 수사 표현 및 관용구 분석 (긍정적 요소)
    const rhetoricalExpressions =
      text.match(/그러나|하지만|따라서|즉|결국|한편|또한|물론|사실|실제로/g) ??
      [];
    const rhetoricalRatio =
      rhetoricalExpressions.length / baseStats.sentenceCount;
    if (rhetoricalRatio > 0.1 && rhetoricalRatio < 0.4) {
      readability += Math.min(0.1, rhetoricalRatio * 0.2); // 적절한 수사 표현은 가독성 향상
    }

    // 4. 문장 간 연결성 분석
    const connectionWords =
      text.match(/그런데|그래서|그러면|이에|이로써|따라서|그러므로|결국/g) ??
      [];
    const connectionRatio = connectionWords.length / baseStats.sentenceCount;
    if (connectionRatio > 0.05 && connectionRatio < 0.3) {
      readability += Math.min(0.08, connectionRatio * 0.25); // 문장 간 연결성이 좋으면 가독성 향상
    }

    return Math.max(0.05, Math.min(0.98, readability));
  }

  private _calculateGrammarScorePro(
    text: Readonly<string>,
    baseStats: BaseStats
  ): number {
    // 기본 문법 점수
    let grammar = this._calculateGrammarScore(text, baseStats);

    // Pro 모드 추가 문법 분석

    // 1. 복합 조사 사용 정확성
    const complexParticles =
      text.match(
        /[가-힣]+(?:에서부터|로부터|까지|조차|마저|라도|이라도|에다가)/g
      ) ?? [];
    const complexParticleRatio = complexParticles.length / baseStats.wordCount;
    if (complexParticleRatio > 0.05 && complexParticleRatio < 0.2) {
      grammar += 0.05; // 복합 조사 적절 사용시 가산점
    }

    // 2. 높임법 일관성 검사 (심화)
    const honorificVerbs =
      text.match(/[가-힣]*(?:시|세요|십니다|하신|되신|계신)/g) ?? [];
    const totalVerbs =
      text.match(/[가-힣]*(?:다|요|해|해요|합니다|했습니다|됩니다)/g) ?? [];
    if (totalVerbs.length > 0) {
      const honorificRatio = honorificVerbs.length / totalVerbs.length;
      // 높임법 사용이 일관적이면 가산점
      if (
        (honorificRatio > 0.8 && honorificRatio <= 1) ||
        honorificRatio === 0
      ) {
        grammar += 0.03;
      } else if (honorificRatio > 0.1 && honorificRatio < 0.8) {
        grammar -= 0.05; // 높임법 혼재 사용시 감점
      }
    }

    // 3. 어순 및 수식 관계 분석
    const modifierPatterns =
      text.match(
        /[가-힣]+(?:는|은|가|이)\s+[가-힣]+(?:한|된|인|을|를)\s+[가-힣]+/g
      ) ?? [];
    const modifierRatio = modifierPatterns.length / baseStats.sentenceCount;
    if (modifierRatio > 0.3 && modifierRatio < 0.8) {
      grammar += Math.min(0.05, modifierRatio * 0.1); // 적절한 수식 관계
    }

    // 4. 문장 부호 정확성 (고급)
    const quotationMarks = (text.match(/["'「」『』]/g) ?? []).length;
    const parentheses = (text.match(/[()（）]/g) ?? []).length;
    if (quotationMarks % 2 === 0 && parentheses % 2 === 0) {
      grammar += 0.02; // 문장 부호 쌍 맞음
    } else {
      grammar -= 0.03; // 문장 부호 불일치
    }

    return Math.max(0.05, Math.min(0.98, grammar));
  }

  private _calculateStructuralScorePro(
    text: Readonly<string>,
    baseStats: BaseStats
  ): number {
    // 기본 구조 점수
    let structure = this._calculateStructuralScore(text, baseStats);

    // Pro 모드 추가 구조 분석

    // 1. 논리적 전개 패턴 분석
    const argumentativeMarkers = [
      '첫째',
      '둘째',
      '셋째',
      '마지막으로',
      '결론적으로',
      '요약하면',
      '예를 들어',
      '구체적으로',
      '반면에',
      '그러나',
      '하지만',
      '따라서',
    ];
    const markerCount = argumentativeMarkers.reduce(
      (count, marker) => count + (text.includes(marker) ? 1 : 0),
      0
    );
    const logicalStructureBonus = Math.min(
      0.15,
      (markerCount / baseStats.sentenceCount) * 0.3
    );
    structure += logicalStructureBonus;

    // 2. 문단 구조 심화 분석
    const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 0);
    if (paragraphs.length > 1) {
      const paragraphLengths = paragraphs.map(p => p.length);
      const avgLength =
        paragraphLengths.reduce((sum, len) => sum + len, 0) /
        paragraphLengths.length;
      const variance =
        paragraphLengths.reduce(
          (sum, len) => sum + Math.pow(len - avgLength, 2),
          0
        ) / paragraphLengths.length;
      const consistency = 1 - Math.min(1, Math.sqrt(variance) / avgLength);
      structure += consistency * 0.1; // 문단 길이 일관성
    }

    // 3. 주제 응집성 분석 (키워드 반복 패턴)
    const words = baseStats.words.filter(word => word.length >= 2);
    const wordFrequencies = new Map<string, number>();
    words.forEach(word => {
      wordFrequencies.set(word, (wordFrequencies.get(word) ?? 0) + 1);
    });

    // 주요 키워드(2회 이상 등장) 비율
    const keywordCount = Array.from(wordFrequencies.values()).filter(
      freq => freq >= 2
    ).length;
    const keywordRatio = keywordCount / wordFrequencies.size;
    if (keywordRatio > 0.1 && keywordRatio < 0.4) {
      structure += Math.min(0.08, keywordRatio * 0.2); // 적절한 주제 응집성
    }

    // 4. 문체 일관성 분석
    const formalPatterns = text.match(/습니다|입니다|됩니다|했습니다/g) ?? [];
    const informalPatterns = text.match(/해요|해|이야|네요|죠/g) ?? [];
    const totalStyleMarkers = formalPatterns.length + informalPatterns.length;

    if (totalStyleMarkers > 0) {
      const styleConsistency =
        Math.abs(formalPatterns.length - informalPatterns.length) /
        totalStyleMarkers;
      structure += styleConsistency * 0.06; // 문체 일관성 보너스
    }

    return Math.max(0.05, Math.min(0.98, structure));
  }
}
