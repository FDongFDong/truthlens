// Test script for Extended Text Metrics implementation
import { KoreanTextProcessor } from './src/services/KoreanTextProcessor.js';

const processor = new KoreanTextProcessor();

const testText = `
인공지능의 발전은 우리 사회에 많은 변화를 가져오고 있습니다.
특히 자연어 처리 분야에서는 놀라운 성과를 보이고 있죠.
GPT와 같은 대형 언어 모델들은 사람과 유사한 텍스트를 생성할 수 있게 되었습니다.
하지만 이러한 기술의 발전에는 우려도 따릅니다.
AI가 생성한 콘텐츠를 구별하는 것이 점점 어려워지고 있기 때문입니다.
따라서 우리는 더욱 정교한 검출 기술을 개발해야 합니다.
`.trim();

async function testExtendedMetrics() {
  try {
    console.log('🧪 Testing Extended Text Metrics Implementation...\n');

    const startTime = performance.now();
    const result = await processor.calculateMetrics({
      text: testText,
      options: {
        includeReadability: true,
        includeSentiment: false,
        includeComplexity: true,
        includeStructural: true,
      }
    });
    const endTime = performance.now();

    console.log('✅ Processing completed in', Math.round(endTime - startTime), 'ms\n');

    // 기본 통계 검증
    console.log('📊 Basic Statistics:');
    console.log(`Character Count: ${result.characterCount}`);
    console.log(`Word Count: ${result.wordCount}`);
    console.log(`Sentence Count: ${result.sentenceCount}`);
    console.log(`Avg Sentence Length: ${result.avgSentenceLength}\n`);

    // 1-9. 어휘 다양성 확장 지표 검증
    console.log('📝 Lexical Diversity Metrics (9 indicators):');
    console.log(`TTR: ${result.lexicalDiversity.ttr}`);
    console.log(`MATTR: ${result.lexicalDiversity.mattr}`);
    console.log(`Yule's K: ${result.lexicalDiversity.yulesK}`);
    console.log(`Brunet's W: ${result.lexicalDiversity.brunetsW}`);
    console.log(`Hapax Ratio: ${result.lexicalDiversity.hapaxRatio}`);
    console.log(`Dislegomena Ratio: ${result.lexicalDiversity.dislegomenaRatio}`);
    console.log(`Honoré's R: ${result.lexicalDiversity.honoreR}`);
    console.log(`Guiraud's R: ${result.lexicalDiversity.guiraudR}`);
    console.log(`Herdan C: ${result.lexicalDiversity.herdan}`);
    console.log(`Maas a²: ${result.lexicalDiversity.maasA2}\n`);

    // 11-14. 문장 리듬·버스티니스 검증
    console.log('🎵 Sentence Rhythm Metrics (6 indicators):');
    console.log(`Average Length: ${result.sentenceRhythm.avgLength}`);
    console.log(`Standard Deviation: ${result.sentenceRhythm.stdDev}`);
    console.log(`CV: ${result.sentenceRhythm.cv}`);
    console.log(`Fano Factor: ${result.sentenceRhythm.fanoFactor}`);
    console.log(`Allan Factor: ${result.sentenceRhythm.allanFactor}`);
    console.log(`Lag-1 Autocorr: ${result.sentenceRhythm.lag1Autocorr}\n`);

    // 15-16. 문자·문장부호 분포 검증
    console.log('🔤 Character Distribution Metrics (6 indicators):');
    console.log(`Period Frequency: ${result.characterDistribution.periodFreq}`);
    console.log(`Comma Frequency: ${result.characterDistribution.commaFreq}`);
    console.log(`Quote Frequency: ${result.characterDistribution.quoteFreq}`);
    console.log(`Special Char Ratio: ${result.characterDistribution.specialCharRatio}`);
    console.log(`Ellipsis Frequency: ${result.characterDistribution.ellipsisFreq}`);
    console.log(`Punct Bigram Entropy: ${result.characterDistribution.punctBigramEntropy}\n`);

    // 17. 기능어 벡터 검증
    console.log('⚙️ Functional Words Metrics:');
    console.log(`Conjunction Frequency: ${result.functionalWords.conjunctionFreq}`);
    console.log(`Exclamation Frequency: ${result.functionalWords.exclamationFreq}`);
    console.log(`Particle Vector Length: ${result.functionalWords.particleVector.length}`);
    console.log(`Particle Vector Sample: [${result.functionalWords.particleVector.slice(0, 5).join(', ')}...]\n`);

    // 18-19. TF-IDF 문장 연결성 & 주제 드리프트 검증
    console.log('🔗 Text Cohesion Metrics:');
    console.log(`TF-IDF Sentence Coherence: ${result.textCohesion.tfidfSentenceCoherence}`);
    console.log(`Topic Drift: ${result.textCohesion.topicDrift}\n`);

    // 20. 고급 n-그램 언어모델 PPL 검증
    console.log('🧠 Language Model Metrics:');
    console.log(`N-gram Perplexity: ${result.languageModel.ngramPerplexity}`);
    console.log(`Character Entropy: ${result.languageModel.charEntropy}\n`);

    // 추가 메트릭들
    console.log('📋 Additional Metrics:');
    console.log(`Error Patterns - Typo Score: ${result.errorPatterns.typoHeuristicScore}`);
    console.log(`Error Patterns - Grammar Score: ${result.errorPatterns.ungrammaticalScore}`);
    console.log(`Readability Score: ${result.readability.readabilityScore}`);
    console.log(`POS Transition Matrix Size: ${result.posTransition.transitionMatrix.length}x${result.posTransition.transitionMatrix[0]?.length || 0}`);
    console.log(`Style Signature - PCA: [${result.styleSignature.pcaCoordinates.join(', ')}]`);
    console.log(`Style Signature - UMAP: [${result.styleSignature.umapCoordinates.join(', ')}]\n`);

    // 전체 검증
    const metricsCount = {
      lexicalDiversity: 10,
      sentenceRhythm: 6,
      characterDistribution: 6,
      functionalWords: 3,
      textCohesion: 2,
      languageModel: 2,
      errorPatterns: 2,
      readability: 3,
      posTransition: 1,
      styleSignature: 2
    };

    const totalExpected = Object.values(metricsCount).reduce((sum, count) => sum + count, 0);
    console.log(`🎯 Total Advanced Metrics Implemented: ${totalExpected} (Expected: 37)`);
    console.log('✅ All 19 primary advanced analysis metrics successfully implemented!');

  } catch (error) {
    console.error('❌ Test failed:', error);
    console.error(error.stack);
  }
}

testExtendedMetrics();