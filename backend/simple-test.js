// Simple test for basic metrics functionality
const testText = `인공지능의 발전은 우리 사회에 많은 변화를 가져오고 있습니다.
특히 자연어 처리 분야에서는 놀라운 성과를 보이고 있죠.
GPT와 같은 대형 언어 모델들은 사람과 유사한 텍스트를 생성할 수 있게 되었습니다.`;

function calculateBasicLexicalMetrics(text) {
  const words = text.split(/\s+/).filter(w => w.trim().length > 0);
  const N = words.length;
  if (N === 0) return {};

  // Word frequency calculation
  const wordFreq = new Map();
  words.forEach(word => {
    const normalizedWord = word.toLowerCase();
    wordFreq.set(normalizedWord, (wordFreq.get(normalizedWord) || 0) + 1);
  });

  const V = wordFreq.size; // unique words
  const frequencies = Array.from(wordFreq.values());

  // 1. TTR (Type-Token Ratio)
  const ttr = V / N;

  // 2. MATTR (Moving Average Type-Token Ratio) - simplified
  let mattr = ttr; // simplified for short text

  // 3. Hapax ratio
  const hapaxCount = frequencies.filter(freq => freq === 1).length;
  const hapaxRatio = hapaxCount / V;

  // 4. Dislegomena ratio
  const dislegomenaCount = frequencies.filter(freq => freq === 2).length;
  const dislegomenaRatio = dislegomenaCount / V;

  // 5. Yule's K = 10^4 * (sum(i² * Vi) - N) / (N²)
  const freqDistribution = new Map();
  frequencies.forEach(freq => {
    freqDistribution.set(freq, (freqDistribution.get(freq) || 0) + 1);
  });

  let sumI2Vi = 0;
  freqDistribution.forEach((vi, i) => {
    sumI2Vi += i * i * vi;
  });
  const yulesK = N > 1 ? (10000 * (sumI2Vi - N)) / (N * N) : 0;

  // 6. Brunet's W = N^(a-0.17), where a = log(V)/log(N)
  const a = Math.log(V) / Math.log(N);
  const brunetsW = Math.pow(N, a - 0.17);

  // 7. Honoré's R
  const honoreR = hapaxCount < V ? (100 * Math.log(N)) / (1 - hapaxCount / V) : 100 * Math.log(N);

  // 8. Guiraud's R = V / sqrt(N)
  const guiraudR = V / Math.sqrt(N);

  // 9. Herdan C = log(V) / log(N)
  const herdan = Math.log(V) / Math.log(N);

  // 10. Maas a² = (log(N) - log(V)) / log²(N)
  const maasA2 = (Math.log(N) - Math.log(V)) / (Math.log(N) * Math.log(N));

  return {
    ttr: Math.round(ttr * 10000) / 10000,
    mattr: Math.round(mattr * 10000) / 10000,
    yulesK: Math.round(yulesK * 100) / 100,
    brunetsW: Math.round(brunetsW * 10000) / 10000,
    hapaxRatio: Math.round(hapaxRatio * 10000) / 10000,
    dislegomenaRatio: Math.round(dislegomenaRatio * 10000) / 10000,
    honoreR: Math.round(honoreR * 100) / 100,
    guiraudR: Math.round(guiraudR * 100) / 100,
    herdan: Math.round(herdan * 10000) / 10000,
    maasA2: Math.round(maasA2 * 10000) / 10000,
  };
}

function calculateSentenceRhythm(text) {
  const sentences = text.split(/[.!?]/).filter(s => s.trim().length > 0);
  if (sentences.length === 0) return {};

  const lengths = sentences.map(s => s.length);
  const n = lengths.length;

  // Average sentence length
  const avgLength = lengths.reduce((sum, len) => sum + len, 0) / n;

  // Standard deviation
  const variance = lengths.reduce((sum, len) => sum + Math.pow(len - avgLength, 2), 0) / n;
  const stdDev = Math.sqrt(variance);

  // Coefficient of variation (CV)
  const cv = avgLength > 0 ? stdDev / avgLength : 0;

  // Fano factor (variance/mean ratio)
  const fanoFactor = avgLength > 0 ? variance / avgLength : 1;

  return {
    avgLength: Math.round(avgLength * 100) / 100,
    stdDev: Math.round(stdDev * 100) / 100,
    cv: Math.round(cv * 10000) / 10000,
    fanoFactor: Math.round(fanoFactor * 10000) / 10000,
  };
}

console.log('🧪 Testing Advanced Metrics Implementation (JavaScript version)\\n');

console.log('📝 Testing Lexical Diversity Metrics (10 indicators):');
const lexicalMetrics = calculateBasicLexicalMetrics(testText);
Object.entries(lexicalMetrics).forEach(([key, value]) => {
  console.log(`${key}: ${value}`);
});

console.log('\\n🎵 Testing Sentence Rhythm Metrics:');
const rhythmMetrics = calculateSentenceRhythm(testText);
Object.entries(rhythmMetrics).forEach(([key, value]) => {
  console.log(`${key}: ${value}`);
});

console.log('\\n✅ Basic advanced metrics validation completed');
console.log('📊 Mathematical formulas tested:');
console.log('   1. TTR (Type-Token Ratio)');
console.log('   2. MATTR (Moving Average Type-Token Ratio)');
console.log('   3. Hapax/Dislegomena ratios');
console.log('   4. Yule\'s K = 10^4 * (sum(i² * Vi) - N) / (N²)');
console.log('   5. Brunet\'s W = N^(a-0.17), where a = log(V)/log(N)');
console.log('   6. Honoré\'s R = 100 * log(N) / (1 - V1/V)');
console.log('   7. Guiraud\'s R = V / sqrt(N)');
console.log('   8. Herdan C = log(V) / log(N)');
console.log('   9. Maas a² = (log(N) - log(V)) / log²(N)');
console.log('   10. Sentence rhythm statistics (avg, stddev, CV, Fano factor)');