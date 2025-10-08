/**
 * 고급 언어학적 분석기 - 19개 전문 지표 구현
 * AI 텍스트 검출을 위한 정교한 언어학적 특성 분석
 * mathjs와 ml-matrix 라이브러리를 활용한 정확한 수학적 계산
 */

import { create, all, type MathJsInstance } from 'mathjs';
import { Matrix } from 'ml-matrix';

// mathjs 인스턴스 생성
const math: MathJsInstance = create(all ?? {});

// 어휘 다양성 확장 지표 인터페이스
export interface VocabularyDiversityMetrics {
  ttr: number; // Type-Token Ratio
  mattr: number; // Moving Average TTR
  hapaxRatio: number; // Hapax legomena 비율
  dislegomenaRatio: number; // Dis-legomena 비율
  yulesK: number; // Yule's K
  brunetsW: number; // Brunet's W
  honoresR: number; // Honoré's R
  guiraudsR: number; // Guiraud's R
  herdanC: number; // Herdan C
  maasA2: number; // Maas a²
}

// 문장 리듬·버스티니스 지표
export interface SentenceRhythmMetrics {
  meanLength: number; // 평균 문장 길이
  stdDevLength: number; // 표준편차
  coefficientVariation: number; // 변동계수 (CV)
  fanoFactor: number; // Fano factor
  allanFactor: number; // Allan factor
  lag1Correlation: number; // Lag-1 자기상관
}

// 문자·문장부호 분포 지표
export interface PunctuationPatternMetrics {
  periodFreq: number; // 마침표 상대빈도
  commaFreq: number; // 쉼표 상대빈도
  quotationFreq: number; // 따옴표 상대빈도
  ellipsisFreq: number; // 말줄임표 상대빈도
  punctuationBigramEntropy: number; // 구두점 bigram 패턴 엔트로피
}

// 기능어 벡터 지표
export interface FunctionalWordMetrics {
  conjunctionFreq: number; // 접속사 빈도
  interjectionFreq: number; // 감탄사 빈도
  styleProfile: number; // 스타일 프로파일 점수
}

// TF-IDF 문장 연결성 지표
export interface SentenceCoherenceMetrics {
  meanCosineSimilarity: number; // 인접 문장 코사인 유사도 평균
  similarityVariance: number; // 유사도 분산
}

// 주제 드리프트 감지 지표
export interface TopicDriftMetrics {
  jsDivergence: number; // Jensen-Shannon Divergence
  topicConsistency: number; // 주제 일관성 점수
}

// 고급 n-그램 언어모델 지표
export interface LanguageModelMetrics {
  trigramPerplexity: number; // 3-gram Perplexity
  fourgramPerplexity: number; // 4-gram Perplexity
  fivegramPerplexity: number; // 5-gram Perplexity
  avgPerplexity: number; // 평균 Perplexity
}

// 문자 단위 엔트로피·반복 지표
export interface CharacterAnalysisMetrics {
  charEntropy: number; // 문자 엔트로피
  repeatedSubstringRatio: number; // 반복 서브스트링 비율
  charBigramKL: number; // 문자 bigram KL divergence
}

// v2 AI 검출 지표 (4개 고급 메트릭)
export interface AIDetectionV2Metrics {
  posTransitionProbability: number; // POS 전이확률 분석
  paragraphLengthVariance: number; // 문단 길이 편차 분석
  particlePatternDiversity: number; // 어미 패턴 다양성 분석
  semanticSimilarityVariance: number; // 문장 임베딩 기반 유사도 분산
}

// 전체 고급 분석 결과 (v2 확장)
export interface AdvancedLinguisticMetrics {
  vocabularyDiversity: VocabularyDiversityMetrics;
  sentenceRhythm: SentenceRhythmMetrics;
  punctuationPattern: PunctuationPatternMetrics;
  functionalWords: FunctionalWordMetrics;
  sentenceCoherence: SentenceCoherenceMetrics;
  topicDrift: TopicDriftMetrics;
  languageModel: LanguageModelMetrics;
  characterAnalysis: CharacterAnalysisMetrics;
  aiDetectionV2: AIDetectionV2Metrics; // v2 AI 검출 메트릭 추가
}

export class AdvancedLinguisticAnalyzer {
  /**
   * 전체 고급 언어학적 분석 수행
   */
  public analyzeText(text: string): AdvancedLinguisticMetrics {
    // 전처리: 토큰화 및 문장 분리
    const tokens = this.tokenizeText(text);
    const sentences = this.extractSentences(text);
    const words = tokens.filter(token => /^[가-힣a-zA-Z]+$/.test(token));

    return {
      vocabularyDiversity: this.calculateVocabularyDiversity(words),
      sentenceRhythm: this.calculateSentenceRhythm(sentences),
      punctuationPattern: this.calculatePunctuationPattern(text),
      functionalWords: this.calculateFunctionalWordMetrics(tokens),
      sentenceCoherence: this.calculateSentenceCoherence(sentences),
      topicDrift: this.calculateTopicDrift(sentences),
      languageModel: this.calculateLanguageModelMetrics(tokens),
      characterAnalysis: this.calculateCharacterAnalysis(text),
      aiDetectionV2: this.calculateAIDetectionV2(text, tokens, sentences), // v2 AI 검출 메트릭
    };
  }

  /**
   * Phase 1: 어휘 다양성 확장 지표 계산 (10개)
   */
  private calculateVocabularyDiversity(
    words: string[]
  ): VocabularyDiversityMetrics {
    const N = words.length; // 총 토큰 수
    const types = new Set(words.map(w => w.toLowerCase()));
    const V = types.size; // 타입 수

    // 빈도 분포 계산
    const freqMap = new Map<string, number>();
    words.forEach(word => {
      const key = word.toLowerCase();
      freqMap.set(key, (freqMap.get(key) ?? 0) + 1);
    });

    const frequencies = Array.from(freqMap.values());
    const hapaxCount = frequencies.filter(f => f === 1).length; // 1회 출현
    const dislegomenaCount = frequencies.filter(f => f === 2).length; // 2회 출현

    // 1. TTR (Type-Token Ratio)
    const ttr = N > 0 ? V / N : 0;

    // 2. MATTR (Moving Average TTR) - 50 토큰 윈도우
    const windowSize = Math.min(50, N);
    const mattr = this.calculateMATTR(words, windowSize);

    // 3. Hapax legomena 비율
    const hapaxRatio = V > 0 ? hapaxCount / V : 0;

    // 4. Dis-legomena 비율
    const dislegomenaRatio = V > 0 ? dislegomenaCount / V : 0;

    // 5. Yule's K (mathjs를 사용한 정확한 계산)
    const yulesK =
      N > 0
        ? (math.evaluate('10000 * (sum - N) / (N * N)', {
            sum: frequencies.reduce((sum, f) => sum + f * f, 0),
            N,
          }) as number)
        : 0;

    // 6. Brunet's W (mathjs pow 함수 사용)
    const brunetsW =
      N > 0 && V > 0
        ? (math.evaluate('N^(V^(-0.172))', { N, V }) as number)
        : 0;

    // 7. Honoré's R (mathjs log 함수 사용)
    const honoresR =
      N > 0 && hapaxCount < N
        ? (math.evaluate('100 * log(N) / (1 - hapax / N)', {
            N,
            hapax: hapaxCount,
          }) as number)
        : 0;

    // 8. Guiraud's R (mathjs sqrt 함수 사용)
    const guiraudsR =
      N > 0 ? (math.evaluate('V / sqrt(N)', { V, N }) as number) : 0;

    // 9. Herdan C (mathjs log 함수 사용)
    const herdanC =
      N > 0 && V > 0
        ? (math.evaluate('log(V) / log(N)', { V, N }) as number)
        : 0;

    // 10. Maas a² (mathjs 표현식 사용)
    const maasA2 =
      N > 0 && V > 0
        ? (math.evaluate('(log(N) - log(V)) / log(N)^2', {
            N,
            V,
          }) as number)
        : 0;

    return {
      ttr: this.round(ttr, 4),
      mattr: this.round(mattr, 4),
      hapaxRatio: this.round(hapaxRatio, 4),
      dislegomenaRatio: this.round(dislegomenaRatio, 4),
      yulesK: this.round(yulesK, 2),
      brunetsW: this.round(brunetsW, 4),
      honoresR: this.round(honoresR, 2),
      guiraudsR: this.round(guiraudsR, 4),
      herdanC: this.round(herdanC, 4),
      maasA2: this.round(maasA2, 6),
    };
  }

  /**
   * MATTR (Moving Average TTR) 계산
   */
  private calculateMATTR(words: string[], windowSize: number): number {
    if (words.length < windowSize) {
      return this.calculateTTR(words);
    }

    let totalTTR = 0;
    const iterations = words.length - windowSize + 1;

    for (let i = 0; i < iterations; i++) {
      const window = words.slice(i, i + windowSize);
      totalTTR += this.calculateTTR(window);
    }

    return totalTTR / iterations;
  }

  private calculateTTR(words: string[]): number {
    if (words.length === 0) return 0;
    const types = new Set(words.map(w => w.toLowerCase()));
    return types.size / words.length;
  }

  /**
   * Phase 2: 문장 리듬·버스티니스 분석 (6개)
   */
  private calculateSentenceRhythm(sentences: string[]): SentenceRhythmMetrics {
    if (sentences.length === 0) {
      return {
        meanLength: 0,
        stdDevLength: 0,
        coefficientVariation: 0,
        fanoFactor: 0,
        allanFactor: 0,
        lag1Correlation: 0,
      };
    }

    const lengths = sentences.map(s => s.trim().length);
    const mean = this.calculateMean(lengths);
    const variance = this.calculateVariance(lengths, mean);
    const stdDev = Math.sqrt(variance);

    // 1. 평균 문장 길이
    const meanLength = mean;

    // 2. 표준편차
    const stdDevLength = stdDev;

    // 3. 변동계수 (CV)
    const coefficientVariation = mean > 0 ? stdDev / mean : 0;

    // 4. Fano factor (분산/평균)
    const fanoFactor = mean > 0 ? variance / mean : 0;

    // 5. Allan factor (시계열 분석용 - 간소화)
    const allanFactor = this.calculateAllanFactor(lengths);

    // 6. Lag-1 자기상관
    const lag1Correlation = this.calculateLag1Correlation(lengths);

    return {
      meanLength: this.round(meanLength, 2),
      stdDevLength: this.round(stdDevLength, 2),
      coefficientVariation: this.round(coefficientVariation, 4),
      fanoFactor: this.round(fanoFactor, 4),
      allanFactor: this.round(allanFactor, 4),
      lag1Correlation: this.round(lag1Correlation, 4),
    };
  }

  /**
   * Phase 3: 문자·문장부호 분포 (5개)
   */
  private calculatePunctuationPattern(text: string): PunctuationPatternMetrics {
    const totalChars = text.length;

    // 문장부호 빈도 계산
    const periodCount = (text.match(/\./g) ?? []).length;
    const commaCount = (text.match(/,/g) ?? []).length;
    const quotationCount = (text.match(/["""'']/g) ?? []).length;
    const ellipsisCount = (text.match(/\.\.\./g) ?? []).length;

    // 구두점 bigram 패턴 엔트로피
    const punctuationBigramEntropy =
      this.calculatePunctuationBigramEntropy(text);

    return {
      periodFreq: this.round(periodCount / totalChars, 6),
      commaFreq: this.round(commaCount / totalChars, 6),
      quotationFreq: this.round(quotationCount / totalChars, 6),
      ellipsisFreq: this.round(ellipsisCount / totalChars, 6),
      punctuationBigramEntropy: this.round(punctuationBigramEntropy, 4),
    };
  }

  /**
   * Phase 4: 기능어 벡터 (3개)
   */
  private calculateFunctionalWordMetrics(
    tokens: string[]
  ): FunctionalWordMetrics {
    const totalTokens = tokens.length;

    // 한국어 접속사
    const conjunctions = [
      '그리고',
      '하지만',
      '그러나',
      '따라서',
      '또한',
      '그래서',
      '그런데',
      '왜냐하면',
    ];
    const conjunctionCount = tokens.filter(token =>
      conjunctions.includes(token.toLowerCase())
    ).length;

    // 한국어 감탄사
    const interjections = [
      '아',
      '어',
      '오',
      '와',
      '이런',
      '저런',
      '음',
      '으음',
    ];
    const interjectionCount = tokens.filter(token =>
      interjections.includes(token.toLowerCase())
    ).length;

    // 스타일 프로파일 (접속사와 감탄사의 조합)
    const styleProfile =
      totalTokens > 0
        ? (conjunctionCount + interjectionCount) / totalTokens
        : 0;

    return {
      conjunctionFreq: this.round(
        totalTokens > 0 ? conjunctionCount / totalTokens : 0,
        6
      ),
      interjectionFreq: this.round(
        totalTokens > 0 ? interjectionCount / totalTokens : 0,
        6
      ),
      styleProfile: this.round(styleProfile, 6),
    };
  }

  /**
   * Phase 5: TF-IDF 문장 연결성 (2개)
   */
  private calculateSentenceCoherence(
    sentences: string[]
  ): SentenceCoherenceMetrics {
    if (sentences.length < 2) {
      return { meanCosineSimilarity: 0, similarityVariance: 0 };
    }

    // 각 문장의 TF-IDF 벡터 계산
    const tfidfVectors = this.calculateTFIDFVectors(sentences);

    // 인접 문장간 코사인 유사도 계산
    const similarities: number[] = [];
    for (let i = 0; i < tfidfVectors.length - 1; i++) {
      const vectorA = tfidfVectors[i];
      const vectorB = tfidfVectors[i + 1];
      if (vectorA && vectorB) {
        const similarity = this.calculateCosineSimilarity(vectorA, vectorB);
        similarities.push(similarity);
      }
    }

    const meanSimilarity = this.calculateMean(similarities);
    const similarityVariance = this.calculateVariance(
      similarities,
      meanSimilarity
    );

    return {
      meanCosineSimilarity: this.round(meanSimilarity, 4),
      similarityVariance: this.round(similarityVariance, 6),
    };
  }

  /**
   * Phase 6: 주제 드리프트 감지 (2개)
   */
  private calculateTopicDrift(sentences: string[]): TopicDriftMetrics {
    if (sentences.length < 4) {
      return { jsDivergence: 0, topicConsistency: 1 };
    }

    // 문단을 앞/뒤로 나누어 토큰 분포 비교
    const midPoint = Math.floor(sentences.length / 2);
    const firstHalf = sentences.slice(0, midPoint).join(' ');
    const secondHalf = sentences.slice(midPoint).join(' ');

    const firstTokens = this.tokenizeText(firstHalf);
    const secondTokens = this.tokenizeText(secondHalf);

    // JS Divergence 계산
    const jsDivergence = this.calculateJSDivergence(firstTokens, secondTokens);

    // 주제 일관성 (1 - JS Divergence)
    const topicConsistency = 1 - Math.min(jsDivergence, 1);

    return {
      jsDivergence: this.round(jsDivergence, 6),
      topicConsistency: this.round(topicConsistency, 6),
    };
  }

  /**
   * Phase 7: 고급 n-그램 언어모델 PPL (4개)
   */
  private calculateLanguageModelMetrics(
    tokens: string[]
  ): LanguageModelMetrics {
    const trigramPerplexity = this.calculateNGramPerplexity(tokens, 3);
    const fourgramPerplexity = this.calculateNGramPerplexity(tokens, 4);
    const fivegramPerplexity = this.calculateNGramPerplexity(tokens, 5);
    const avgPerplexity =
      (trigramPerplexity + fourgramPerplexity + fivegramPerplexity) / 3;

    return {
      trigramPerplexity: this.round(trigramPerplexity, 2),
      fourgramPerplexity: this.round(fourgramPerplexity, 2),
      fivegramPerplexity: this.round(fivegramPerplexity, 2),
      avgPerplexity: this.round(avgPerplexity, 2),
    };
  }

  /**
   * Phase 8: 문자 단위 엔트로피·반복 (3개)
   */
  private calculateCharacterAnalysis(text: string): CharacterAnalysisMetrics {
    // 1. 문자 엔트로피
    const charEntropy = this.calculateCharacterEntropy(text);

    // 2. 반복 서브스트링 비율
    const repeatedSubstringRatio = this.calculateRepeatedSubstringRatio(text);

    // 3. 문자 bigram KL divergence
    const charBigramKL = this.calculateCharBigramKL(text);

    return {
      charEntropy: this.round(charEntropy, 4),
      repeatedSubstringRatio: this.round(repeatedSubstringRatio, 6),
      charBigramKL: this.round(charBigramKL, 6),
    };
  }

  /**
   * Phase 9: v2 AI 검출 메트릭 (4개)
   * POS 전이확률, 문단 길이 편차, 어미 패턴 다양성, 문장 임베딩 기반 유사도 분산
   */
  private calculateAIDetectionV2(
    text: string,
    tokens: string[],
    sentences: string[]
  ): AIDetectionV2Metrics {
    return {
      posTransitionProbability: this.calculatePOSTransitionProbability(tokens),
      paragraphLengthVariance: this.calculateParagraphLengthVariance(text),
      particlePatternDiversity: this.calculateParticlePatternDiversity(text),
      semanticSimilarityVariance:
        this.calculateSemanticSimilarityVariance(sentences),
    };
  }

  /**
   * v2-1: POS 전이확률 계산
   * 한국어 품사 패턴의 전이확률을 분석하여 AI 생성 패턴 감지
   */
  private calculatePOSTransitionProbability(tokens: string[]): number {
    if (tokens.length < 2) return 0;

    // 간소화된 한국어 POS 태깅 (어미 패턴 기반)
    const posTags = tokens.map(token => this.getSimplePOSTag(token));

    // POS bigram 전이 패턴 계산
    const transitions = new Map<string, number>();
    const posCount = new Map<string, number>();

    for (let i = 0; i < posTags.length - 1; i++) {
      const current = posTags[i];
      const next = posTags[i + 1];
      if (current != null && next != null) {
        const transition = `${current}->${next}`;
        transitions.set(transition, (transitions.get(transition) ?? 0) + 1);
        posCount.set(current, (posCount.get(current) ?? 0) + 1);
      }
    }

    // 전이확률 계산 및 엔트로피 기반 다양성 측정
    let entropy = 0;
    let totalTransitions = 0;

    for (const [, count] of transitions) {
      const probability = count / Math.max(1, posTags.length - 1);
      if (probability > 0) {
        entropy -= probability * Math.log2(probability);
        totalTransitions += count;
      }
    }

    // AI는 더 균등한 POS 전이 패턴을 보이는 경향 (높은 엔트로피 = 낮은 AI 확률)
    const normalizedEntropy =
      totalTransitions > 0 ? entropy / Math.log2(totalTransitions) : 0;

    // 낮은 엔트로피일수록 AI 패턴에 가까움 (0~1 스케일)
    return this.round(Math.max(0, 1 - normalizedEntropy), 4);
  }

  /**
   * v2-2: 문단 길이 편차 분석
   * AI는 일관된 문단 길이를 생성하는 경향
   */
  private calculateParagraphLengthVariance(text: string): number {
    const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 0);

    if (paragraphs.length < 2) return 0;

    const lengths = paragraphs.map(p => p.trim().length);
    const mean = this.calculateMean(lengths);
    const variance = this.calculateVariance(lengths, mean);
    const stdDev = Math.sqrt(variance);

    // 변동계수 (CV) 계산 - 낮을수록 AI 패턴
    const coefficientVariation = mean > 0 ? stdDev / mean : 0;

    // CV가 낮을수록 AI 확률 높음 (역수 관계)
    const normalizedCV = Math.min(1, coefficientVariation * 2); // 0.5를 기준으로 정규화

    return this.round(Math.max(0, 1 - normalizedCV), 4);
  }

  /**
   * v2-3: 어미 패턴 다양성 분석 (확장)
   * 한국어 조사/어미 사용의 다양성을 분석
   */
  private calculateParticlePatternDiversity(text: string): number {
    // 확장된 한국어 조사/어미 리스트
    const particles = [
      // 격조사
      '이',
      '가',
      '을',
      '를',
      '의',
      '에',
      '에서',
      '으로',
      '로',
      '와',
      '과',
      '하고',
      // 보조사
      '은',
      '는',
      '도',
      '만',
      '까지',
      '부터',
      '조차',
      '마저',
      '뿐',
      '라도',
      '나마',
      // 어미 (종결)
      '다',
      '요',
      '죠',
      '네',
      '지',
      '야',
      '어',
      '아',
      '지요',
      '습니다',
      '입니다',
      // 어미 (연결)
      '고',
      '어서',
      '아서',
      '면',
      '으면',
      '는데',
      '지만',
      '하지만',
      '그러나',
      '때문에',
    ];

    const particleCounts = new Map<string, number>();
    let totalParticles = 0;

    // 각 조사/어미의 출현 빈도 계산
    particles.forEach(particle => {
      const regex = new RegExp(particle, 'g');
      const matches = text.match(regex) ?? [];
      if (matches.length > 0) {
        particleCounts.set(particle, matches.length);
        totalParticles += matches.length;
      }
    });

    if (totalParticles === 0) return 0;

    // Shannon 엔트로피 계산
    let entropy = 0;
    for (const count of particleCounts.values()) {
      const probability = count / totalParticles;
      entropy -= probability * Math.log2(probability);
    }

    // 정규화 (최대 엔트로피로 나누기)
    const maxEntropy = Math.log2(particleCounts.size);
    const normalizedEntropy = maxEntropy > 0 ? entropy / maxEntropy : 0;

    // 높은 엔트로피 = 높은 다양성 = 낮은 AI 확률
    return this.round(Math.max(0, 1 - normalizedEntropy), 4);
  }

  /**
   * v2-4: 문장 임베딩 기반 유사도 분산
   * 문장간 의미적 유사도의 분산을 측정하여 AI의 반복적 패턴 감지
   */
  private calculateSemanticSimilarityVariance(sentences: string[]): number {
    if (sentences.length < 3) return 0;

    // TF-IDF 벡터 재사용 (기존 메서드 활용)
    const tfidfVectors = this.calculateTFIDFVectors(sentences);

    // 모든 문장 쌍의 코사인 유사도 계산
    const similarities: number[] = [];

    for (let i = 0; i < tfidfVectors.length; i++) {
      for (let j = i + 1; j < tfidfVectors.length; j++) {
        const vectorA = tfidfVectors[i];
        const vectorB = tfidfVectors[j];
        if (vectorA && vectorB) {
          const similarity = this.calculateCosineSimilarity(vectorA, vectorB);
          similarities.push(similarity);
        }
      }
    }

    if (similarities.length === 0) return 0;

    // 유사도 분산 계산
    const mean = this.calculateMean(similarities);
    const variance = this.calculateVariance(similarities, mean);

    // 낮은 분산 = 일관된 유사도 = AI 패턴
    // 분산을 0~1 범위로 정규화 (경험적 최대값 0.25 사용)
    const normalizedVariance = Math.min(1, variance * 4);

    return this.round(Math.max(0, 1 - normalizedVariance), 4);
  }

  /**
   * 간소화된 한국어 POS 태거
   */
  private getSimplePOSTag(token: string): string {
    // 한국어 어미 패턴 기반 품사 추정
    if (/[가-힣]/.test(token)) {
      // 용언 어미
      if (/.*[다요지네야어아]$/.test(token)) return 'V'; // 동사/형용사
      // 체언 (명사류)
      if (/.*[이가을를의에서와과]$/.test(token)) return 'N'; // 명사
      // 수식언
      if (/.*[게히로]$/.test(token)) return 'M'; // 부사
      // 관계언 (조사)
      if (/^(이|가|을|를|의|에|에서|와|과|하고|은|는|도|만)$/.test(token))
        return 'P'; // 조사
      // 기본값: 명사
      return 'N';
    } else {
      // 영어/숫자/기호
      if (/^[A-Za-z]+$/.test(token)) return 'F'; // 외국어
      if (/^[0-9]+$/.test(token)) return 'NUM'; // 숫자
      return 'SYM'; // 기호
    }
  }

  // ============= 유틸리티 메서드들 =============

  private tokenizeText(text: string): string[] {
    return text
      .replace(/[^\w\s가-힣]/g, ' ')
      .split(/\s+/)
      .filter(token => token.length > 0);
  }

  private extractSentences(text: string): string[] {
    return text
      .split(/[.!?]+/)
      .map(s => s.trim())
      .filter(s => s.length > 0);
  }

  private calculateMean(values: number[]): number {
    return values.length > 0
      ? values.reduce((sum, v) => sum + v, 0) / values.length
      : 0;
  }

  private calculateVariance(values: number[], mean?: number): number {
    if (values.length === 0) return 0;
    const m = mean ?? this.calculateMean(values);
    return (
      values.reduce((sum, v) => sum + Math.pow(v - m, 2), 0) / values.length
    );
  }

  private calculateAllanFactor(values: number[]): number {
    // 간소화된 Allan factor 계산
    if (values.length < 3) return 0;
    const differences = values.slice(1).map((v, i) => v - (values[i] ?? 0));
    const variance = this.calculateVariance(differences);
    const mean = this.calculateMean(values);
    return mean > 0 ? variance / mean : 0;
  }

  private calculateLag1Correlation(values: number[]): number {
    if (values.length < 2) return 0;

    const x = values.slice(0, -1);
    const y = values.slice(1);
    const meanX = this.calculateMean(x);
    const meanY = this.calculateMean(y);

    let numerator = 0;
    let denominatorX = 0;
    let denominatorY = 0;

    for (let i = 0; i < x.length; i++) {
      const diffX = (x[i] ?? 0) - meanX;
      const diffY = (y[i] ?? 0) - meanY;
      numerator += diffX * diffY;
      denominatorX += diffX * diffX;
      denominatorY += diffY * diffY;
    }

    const denominator = Math.sqrt(denominatorX * denominatorY);
    return denominator > 0 ? numerator / denominator : 0;
  }

  private calculatePunctuationBigramEntropy(text: string): number {
    const punctuation = text.match(/[.,;:!?()"""'']/g) ?? [];
    if (punctuation.length < 2) return 0;

    const bigrams = new Map<string, number>();
    for (let i = 0; i < punctuation.length - 1; i++) {
      const bigram = (punctuation[i] ?? '') + (punctuation[i + 1] ?? '');
      bigrams.set(bigram, (bigrams.get(bigram) ?? 0) + 1);
    }

    const total = punctuation.length - 1;
    let entropy = 0;

    for (const count of bigrams.values()) {
      const probability = count / total;
      entropy -= probability * Math.log2(probability);
    }

    return entropy;
  }

  private calculateTFIDFVectors(sentences: string[]): Map<string, number>[] {
    // ml-matrix를 활용한 TF-IDF 구현
    const documentWords = sentences.map(s => this.tokenizeText(s));
    const allWords = Array.from(new Set(documentWords.flat()));
    const numDocs = sentences.length;
    const vocabSize = allWords.length;

    // Document-Term 행렬 생성
    const dtMatrix = new Matrix(numDocs, vocabSize);

    documentWords.forEach((words, docIndex) => {
      if (words == null || words.length === 0) return;

      const wordCounts = new Map<string, number>();
      words.forEach(word => {
        wordCounts.set(word, (wordCounts.get(word) ?? 0) + 1);
      });

      allWords.forEach((word, wordIndex) => {
        const count = wordCounts.get(word) ?? 0;
        if (docIndex < dtMatrix.rows && wordIndex < dtMatrix.columns) {
          dtMatrix.set(docIndex, wordIndex, count);
        }
      });
    });

    // IDF 계산 (mathjs 사용)
    const idfValues = allWords.map(word => {
      const docsWithWord = documentWords.filter(doc =>
        doc.includes(word)
      ).length;
      return docsWithWord > 0
        ? (math.evaluate('log(numDocs / docsWithWord)', {
            numDocs,
            docsWithWord,
          }) as number)
        : 0;
    });

    // TF-IDF 행렬 계산
    const results: Map<string, number>[] = [];

    for (let docIndex = 0; docIndex < numDocs; docIndex++) {
      const tfidf = new Map<string, number>();
      const docWords = documentWords[docIndex];
      if (!docWords) continue;
      const docLength = docWords.length;

      for (let wordIndex = 0; wordIndex < vocabSize; wordIndex++) {
        const matrixValue =
          docIndex < dtMatrix.rows && wordIndex < dtMatrix.columns
            ? dtMatrix.get(docIndex, wordIndex)
            : 0;
        const tf = docLength > 0 ? matrixValue / docLength : 0;
        const idf = idfValues[wordIndex] ?? 0;
        const tfidfValue = tf * idf;
        const word = allWords[wordIndex];

        if (tfidfValue > 0 && word !== undefined) {
          tfidf.set(word, tfidfValue);
        }
      }

      results.push(tfidf);
    }

    return results;
  }

  private calculateCosineSimilarity(
    vectorA: Map<string, number>,
    vectorB: Map<string, number>
  ): number {
    const allKeys = new Set([...vectorA.keys(), ...vectorB.keys()]);

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (const key of allKeys) {
      const valueA = vectorA.get(key) ?? 0;
      const valueB = vectorB.get(key) ?? 0;

      dotProduct += valueA * valueB;
      normA += valueA * valueA;
      normB += valueB * valueB;
    }

    const denominator = Math.sqrt(normA) * Math.sqrt(normB);
    return denominator > 0 ? dotProduct / denominator : 0;
  }

  private calculateJSDivergence(tokensA: string[], tokensB: string[]): number {
    // Jensen-Shannon Divergence 계산
    const freqA = this.calculateTokenFrequencies(tokensA);
    const freqB = this.calculateTokenFrequencies(tokensB);
    const allTokens = new Set([...Object.keys(freqA), ...Object.keys(freqB)]);

    let jsDivergence = 0;

    for (const token of allTokens) {
      const pA = freqA[token] ?? 0;
      const pB = freqB[token] ?? 0;
      const pM = (pA + pB) / 2;

      if (pM > 0) {
        let klA = 0,
          klB = 0;
        if (pA > 0) klA = pA * Math.log(pA / pM);
        if (pB > 0) klB = pB * Math.log(pB / pM);
        jsDivergence += 0.5 * (klA + klB);
      }
    }

    return jsDivergence / Math.log(2); // base 2로 변환
  }

  private calculateTokenFrequencies(tokens: string[]): Record<string, number> {
    const frequencies: Record<string, number> = {};
    const total = tokens.length;

    tokens.forEach(token => {
      frequencies[token] = (frequencies[token] ?? 0) + 1;
    });

    // 확률로 변환
    Object.keys(frequencies).forEach(token => {
      if (frequencies[token] !== undefined) {
        frequencies[token] /= total;
      }
    });

    return frequencies;
  }

  private calculateNGramPerplexity(tokens: string[], n: number): number {
    if (tokens.length < n) return 100; // 기본값

    // n-gram 모델 구축
    const ngrams = new Map<string, number>();
    const contexts = new Map<string, number>();

    for (let i = 0; i <= tokens.length - n; i++) {
      const ngram = tokens.slice(i, i + n).join(' ');
      const context = n > 1 ? tokens.slice(i, i + n - 1).join(' ') : '';

      ngrams.set(ngram, (ngrams.get(ngram) ?? 0) + 1);
      if (n > 1) {
        contexts.set(context, (contexts.get(context) ?? 0) + 1);
      }
    }

    // Perplexity 계산
    let logProb = 0;
    let count = 0;

    for (let i = 0; i <= tokens.length - n; i++) {
      const ngram = tokens.slice(i, i + n).join(' ');
      const context = n > 1 ? tokens.slice(i, i + n - 1).join(' ') : '';

      const ngramCount = ngrams.get(ngram) ?? 0;
      const contextCount = n > 1 ? (contexts.get(context) ?? 0) : tokens.length;

      if (contextCount > 0) {
        const probability = (ngramCount + 1) / (contextCount + ngrams.size); // Laplace smoothing
        logProb += Math.log(probability);
        count++;
      }
    }

    const avgLogProb = count > 0 ? logProb / count : -10;
    return Math.exp(-avgLogProb);
  }

  private calculateCharacterEntropy(text: string): number {
    const charCounts = new Map<string, number>();

    for (const char of text) {
      charCounts.set(char, (charCounts.get(char) ?? 0) + 1);
    }

    let entropy = 0;
    const total = text.length;

    for (const count of charCounts.values()) {
      const probability = count / total;
      entropy -= probability * Math.log2(probability);
    }

    return entropy;
  }

  private calculateRepeatedSubstringRatio(text: string): number {
    const substrings = new Map<string, number>();
    const minLength = 3;
    const maxLength = Math.min(10, text.length);

    let totalSubstrings = 0;
    let repeatedCount = 0;

    for (let len = minLength; len <= maxLength; len++) {
      for (let i = 0; i <= text.length - len; i++) {
        const substring = text.substring(i, i + len);
        substrings.set(substring, (substrings.get(substring) ?? 0) + 1);
        totalSubstrings++;
      }
    }

    for (const count of substrings.values()) {
      if (count > 1) {
        repeatedCount += count;
      }
    }

    return totalSubstrings > 0 ? repeatedCount / totalSubstrings : 0;
  }

  private calculateCharBigramKL(text: string): number {
    // 한국어 일반 문자 bigram 분포와 비교
    const bigrams = new Map<string, number>();

    for (let i = 0; i < text.length - 1; i++) {
      const bigram = text.substring(i, i + 2);
      bigrams.set(bigram, (bigrams.get(bigram) ?? 0) + 1);
    }

    const total = text.length - 1;
    let klDivergence = 0;

    for (const [, count] of bigrams) {
      const observedProb = count / total;
      const expectedProb = 1 / 2000; // 가정된 균등 분포

      if (observedProb > 0 && expectedProb > 0) {
        klDivergence += observedProb * Math.log(observedProb / expectedProb);
      }
    }

    return klDivergence;
  }

  private round(value: number, decimals: number): number {
    const factor = Math.pow(10, decimals);
    return Math.round(value * factor) / factor;
  }
}
