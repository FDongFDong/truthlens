const testText = "그리고 인생 첫 오일마사지를 받으러갔슴당 !!처음에 들어가서 머라머라 열심히 설명하시고 오케이?물어보셨는데 이해못해서 걍 오케오케 했는데알고보니 그게 사우나 괜찮냐는 거였고 ...정신차려보니 오빠랑 나는 불가마에 던져짐 ^^열심히 버티다가 진짜 죽을거같아서 뛰쳐나갔는데시간 안채우고 나온 우리보고 직원분들 다 당황하심 ㅠㅠ어쨋든 그 후에 샤워하고 마사지 받았는데 극락 ..저기 시설 진짜 좋고 깔끔해서 추천추천 ㅎㅎ(사우나는 제발 하지마)";

async function testBothModes() {
  console.log('🧪 Testing casual Korean text with both modes...\n');
  
  // Test lite mode
  console.log('📊 Testing LITE mode:');
  try {
    const liteResponse = await fetch('http://localhost:8000/api/v1/analysis', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: testText,
        mode: 'lite'
      })
    });
    
    const liteResult = await liteResponse.json();
    console.log(`✅ Lite mode result: ${(liteResult.data.aiProbability * 100).toFixed(1)}% AI probability`);
    console.log(`   Classification: ${liteResult.data.classification}`);
    console.log(`   Confidence: ${(liteResult.data.confidence * 100).toFixed(1)}%\n`);
  } catch (error) {
    console.log(`❌ Lite mode error: ${error.message}\n`);
  }
  
  // Test pro mode
  console.log('🚀 Testing PRO mode:');
  try {
    const proResponse = await fetch('http://localhost:8000/api/v1/analysis', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: testText,
        mode: 'pro'
      })
    });
    
    const proResult = await proResponse.json();
    console.log(`✅ Pro mode result: ${(proResult.data.aiProbability * 100).toFixed(1)}% AI probability`);
    console.log(`   Classification: ${proResult.data.classification}`);
    console.log(`   Confidence: ${(proResult.data.confidence * 100).toFixed(1)}%`);
    console.log(`   Advanced features:`);
    console.log(`     - Stylometric: ${(proResult.data.features.stylometricScore * 100).toFixed(1)}%`);
    console.log(`     - Linguistic: ${(proResult.data.features.linguisticScore * 100).toFixed(1)}%`);
    console.log(`     - Pattern: ${(proResult.data.features.patternScore * 100).toFixed(1)}%`);
  } catch (error) {
    console.log(`❌ Pro mode error: ${error.message}`);
  }
}

testBothModes();