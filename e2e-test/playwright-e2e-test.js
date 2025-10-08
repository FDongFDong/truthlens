const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

// Test configuration
const TEST_URL = 'https://8b4cdf527de5.ngrok-free.app';
const SCREENSHOTS_DIR = path.join(__dirname, 'test-screenshots');
const TEST_TEXT = 'AI가 작성한 것 같은 매우 체계적이고 완벽한 한국어 문장입니다.';

// Ensure screenshots directory exists
if (!fs.existsSync(SCREENSHOTS_DIR)) {
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
}

async function runE2ETest() {
  console.log('🚀 Starting TruthLens E2E Test...\n');

  const browser = await chromium.launch({
    headless: false, // Run in visible mode for debugging
    slowMo: 500 // Slow down actions for visibility
  });

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
  });

  const page = await context.newPage();

  // Track network requests
  const networkLog = [];
  page.on('request', request => {
    if (request.url().includes('/api/')) {
      networkLog.push({
        type: 'request',
        url: request.url(),
        method: request.method(),
        timestamp: new Date().toISOString()
      });
    }
  });

  page.on('response', async response => {
    if (response.url().includes('/api/')) {
      const responseData = {
        type: 'response',
        url: response.url(),
        status: response.status(),
        timestamp: new Date().toISOString()
      };

      try {
        const body = await response.json();
        responseData.body = body;
      } catch (e) {
        responseData.body = 'Not JSON';
      }

      networkLog.push(responseData);
    }
  });

  // Track console messages
  const consoleMessages = [];
  page.on('console', msg => {
    consoleMessages.push({
      type: msg.type(),
      text: msg.text(),
      timestamp: new Date().toISOString()
    });
  });

  try {
    // STEP 1: Navigate to the application
    console.log('📍 STEP 1: Navigating to', TEST_URL);
    await page.goto(TEST_URL, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '01-homepage.png'), fullPage: true });
    console.log('✅ Homepage loaded\n');

    // STEP 2: Click "분석 시작하기" button
    console.log('📍 STEP 2: Clicking "분석 시작하기" button');
    const startButton = await page.locator('text="분석 시작하기"').first();
    await startButton.waitFor({ state: 'visible', timeout: 10000 });
    await startButton.click();
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '02-analysis-page.png'), fullPage: true });
    console.log('✅ Analysis page loaded\n');

    // STEP 3: Enter test text
    console.log('📍 STEP 3: Entering test text');
    const textarea = await page.locator('textarea').first();
    await textarea.waitFor({ state: 'visible', timeout: 10000 });
    await textarea.fill(TEST_TEXT);
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '03-text-entered.png'), fullPage: true });
    console.log('✅ Test text entered\n');

    // STEP 4: Start analysis (using Lite mode button)
    console.log('📍 STEP 4: Clicking "Lite 분석 시작" button');

    // Scroll to the button to make sure it's visible
    await page.evaluate(() => {
      window.scrollTo(0, document.body.scrollHeight);
    });
    await page.waitForTimeout(1000);

    // Try multiple button selectors
    const buttonSelectors = [
      'button:has-text("Lite 분석 시작")',
      'button:has-text("분석 시작")',
      'button[type="submit"]',
      '.analyze-button',
      'button:has-text("시작")'
    ];

    let analyzeButton = null;
    for (const selector of buttonSelectors) {
      try {
        analyzeButton = await page.locator(selector).first();
        if (await analyzeButton.isVisible()) {
          console.log(`✅ Found button with selector: ${selector}`);
          break;
        }
      } catch (e) {
        console.log(`⚠️  Selector ${selector} not found`);
      }
    }

    if (!analyzeButton) {
      throw new Error('Could not find analyze button');
    }

    await analyzeButton.click();
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '04-loading.png'), fullPage: true });
    console.log('✅ Analysis started\n');

    // Wait for results page (with longer timeout for API processing)
    console.log('⏳ Waiting for results...');
    await page.waitForURL('**/results/**', { timeout: 60000 });
    await page.waitForTimeout(3000); // Allow UI to fully render
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '05-results-initial.png'), fullPage: true });
    console.log('✅ Results page loaded\n');

    // STEP 5: Extract and verify AI probability
    console.log('📍 STEP 5: Extracting AI probability value');

    // Get all text content from the page
    const bodyText = await page.textContent('body');
    console.log('\n📄 Page content sample:', bodyText.substring(0, 500));

    // Extract percentage values from page
    const percentageMatches = bodyText.match(/(\d+(?:\.\d+)?)\s*%/g);
    console.log('\n🔍 Found percentage values:', percentageMatches);

    // Look for AI probability specifically
    const aiProbabilityRegex = /AI.*?(\d+(?:\.\d+)?)\s*%|(\d+(?:\.\d+)?)\s*%.*?AI/gi;
    const aiMatches = bodyText.match(aiProbabilityRegex);
    console.log('🔍 AI-related percentage values:', aiMatches);

    // Take final screenshot
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '06-results-final.png'), fullPage: true });

    // STEP 6: Verify network requests
    console.log('\n📍 STEP 6: Verifying network requests');
    const analyzeRequest = networkLog.find(log => log.url.includes('/truthlens/analyze'));
    const resultsRequest = networkLog.find(log => log.url.includes('/results/'));

    console.log('\n🌐 Network Activity:');
    console.log('Analyze API Request:', analyzeRequest ? '✅' : '❌');
    console.log('Results API Request:', resultsRequest ? '✅' : '❌');

    let aiProbability = null;

    if (analyzeRequest && analyzeRequest.body) {
      console.log('\n📊 Analyze API Response:');
      console.log(JSON.stringify(analyzeRequest.body, null, 2));
    }

    if (resultsRequest && resultsRequest.body) {
      console.log('\n📊 Results API Response:');
      console.log(JSON.stringify(resultsRequest.body, null, 2));

      if (resultsRequest.body.aiProbability !== undefined) {
        aiProbability = resultsRequest.body.aiProbability;
        console.log('\n✅ AI Probability from API:', aiProbability);
      }
    }

    // STEP 7: Check console errors
    console.log('\n📍 STEP 7: Checking console logs');
    const errors = consoleMessages.filter(msg => msg.type === 'error');
    console.log('Console Errors:', errors.length);
    if (errors.length > 0) {
      console.log('❌ Errors found:');
      errors.forEach(err => console.log(`  - ${err.text}`));
    } else {
      console.log('✅ No console errors');
    }

    // STEP 8: Refresh and verify persistence
    console.log('\n📍 STEP 8: Testing persistence (page refresh)');
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: path.join(SCREENSHOTS_DIR, '07-after-refresh.png'), fullPage: true });
    console.log('✅ Page refreshed\n');

    // Final validation
    console.log('\n' + '='.repeat(60));
    console.log('📊 TEST RESULTS SUMMARY');
    console.log('='.repeat(60));

    const testResults = {
      pageLoad: '✅ PASS',
      textInput: '✅ PASS',
      analysisExecution: '✅ PASS',
      resultsPage: '✅ PASS',
      networkRequests: (analyzeRequest && resultsRequest) ? '✅ PASS' : '❌ FAIL',
      consoleErrors: errors.length === 0 ? '✅ PASS' : '⚠️  WARNING',
      aiProbabilityDisplayed: aiProbability !== null && aiProbability !== 0 ? '✅ PASS' : '❌ FAIL'
    };

    console.log('\n✓ Page Load:', testResults.pageLoad);
    console.log('✓ Text Input:', testResults.textInput);
    console.log('✓ Analysis Execution:', testResults.analysisExecution);
    console.log('✓ Results Page:', testResults.resultsPage);
    console.log('✓ Network Requests:', testResults.networkRequests);
    console.log('✓ Console Errors:', testResults.consoleErrors);
    console.log('✓ AI Probability:', testResults.aiProbabilityDisplayed);

    if (aiProbability !== null) {
      console.log('\n🎯 AI PROBABILITY VALUE:', aiProbability, '%');
      console.log(aiProbability !== 0 ? '✅ NON-ZERO VALUE CONFIRMED' : '❌ ZERO VALUE DETECTED');
    } else {
      console.log('\n❌ AI PROBABILITY NOT FOUND ON PAGE');
    }

    console.log('\n📸 Screenshots saved to:', SCREENSHOTS_DIR);
    console.log('\n' + '='.repeat(60));

    // Save detailed report
    const report = {
      testUrl: TEST_URL,
      timestamp: new Date().toISOString(),
      testResults,
      aiProbability,
      percentageMatches,
      networkLog,
      consoleMessages,
      screenshotsDir: SCREENSHOTS_DIR
    };

    fs.writeFileSync(
      path.join(SCREENSHOTS_DIR, 'test-report.json'),
      JSON.stringify(report, null, 2)
    );

  } catch (error) {
    console.error('\n❌ TEST FAILED:');
    console.error(error);

    // Take error screenshot
    try {
      await page.screenshot({ path: path.join(SCREENSHOTS_DIR, 'error.png'), fullPage: true });
    } catch (e) {}

    // Save error report
    const errorReport = {
      error: error.message,
      stack: error.stack,
      networkLog,
      consoleMessages,
      timestamp: new Date().toISOString()
    };

    fs.writeFileSync(
      path.join(SCREENSHOTS_DIR, 'error-report.json'),
      JSON.stringify(errorReport, null, 2)
    );

  } finally {
    await browser.close();
    console.log('\n✅ Browser closed');
  }
}

// Run the test
runE2ETest().catch(console.error);
