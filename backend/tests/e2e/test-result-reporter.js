/**
 * TruthLens 통합 테스트 결과 리포터
 * 모든 E2E 테스트 결과를 통합하여 포괄적인 분석 리포트 생성
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const RESULTS_DIR = path.join(__dirname, 'results');
const REPORTS_DIR = path.join(__dirname, 'reports');

// 리포트 디렉토리 생성
if (!fs.existsSync(REPORTS_DIR)) {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
}

/**
 * 모든 테스트 결과 파일 스캔
 */
function scanTestResults() {
  const files = fs.readdirSync(RESULTS_DIR);

  const categories = {
    baseline: files.filter(f => f.startsWith('baseline-test-')),
    independence: files.filter(f => f.startsWith('mode-independence-')),
    performance: files.filter(f => f.startsWith('performance-benchmark-')),
  };

  // 최신 파일 선택 (타임스탬프 기준)
  const latest = {};
  Object.keys(categories).forEach(category => {
    if (categories[category].length > 0) {
      latest[category] = categories[category].sort().pop();
    }
  });

  return { all: categories, latest };
}

/**
 * 테스트 결과 파일 로드
 */
function loadTestResult(filename) {
  try {
    const filePath = path.join(RESULTS_DIR, filename);
    const content = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(content);
  } catch (error) {
    console.error(`결과 파일 로드 실패: ${filename}`, error.message);
    return null;
  }
}

/**
 * 기준선 정확도 테스트 분석
 */
function analyzeBaselineResults(data) {
  if (!data?.summary) return null;

  const summary = data.summary;
  const lite = summary.lite_mode || {};
  const pro = summary.pro_mode || {};

  // 심각한 문제 감지
  const criticalIssues = [];

  // 정확도 데이터 추출
  const liteAccuracy = parseFloat(lite.accuracy?.accuracy || 0);
  const proAccuracy = parseFloat(pro.accuracy?.accuracy || 0);
  const overallAccuracy = (liteAccuracy + proAccuracy) / 2;

  // AI 탐지율 계산 (AI 카테고리에서의 정확도)
  const liteAIDetection = calculateAIDetectionRate(lite.analysis?.categories);
  const proAIDetection = calculateAIDetectionRate(pro.analysis?.categories);

  // Lite 모드 AI 탐지 실패 - 치명적 문제
  if (liteAIDetection < 10) {
    criticalIssues.push({
      severity: 'CRITICAL',
      category: 'accuracy',
      issue: 'Lite 모드 AI 탐지 완전 실패',
      details: `AI 탐지율: ${liteAIDetection.toFixed(1)}% (기대값: >80%)`,
      impact: 'Lite 모드가 AI 생성 텍스트를 전혀 탐지하지 못함',
      recommendation: 'Lite 모드 알고리즘 긴급 점검 및 수정 필요',
    });
  }

  // 전체 정확도 낮음
  if (overallAccuracy < 70) {
    criticalIssues.push({
      severity: 'HIGH',
      category: 'accuracy',
      issue: '전체 정확도 기준치 미달',
      details: `전체 정확도: ${overallAccuracy.toFixed(1)}% (기대값: >80%)`,
      impact: '시스템 신뢰성 저하, 사용자 신뢰도 하락',
      recommendation: '모델 성능 튜닝 및 데이터 재학습 검토',
    });
  }

  // Lite 정확도 낮음
  if (liteAccuracy < 60) {
    criticalIssues.push({
      severity: 'HIGH',
      category: 'accuracy',
      issue: 'Lite 모드 정확도 기준치 미달',
      details: `Lite 정확도: ${liteAccuracy}% (기대값: >70%)`,
      impact: '빠른 분석 모드의 신뢰성 문제',
      recommendation: 'Lite 모드 최적화 또는 임계값 조정',
    });
  }

  // Pro 정확도 낮음
  if (proAccuracy < 70) {
    criticalIssues.push({
      severity: 'MEDIUM',
      category: 'accuracy',
      issue: 'Pro 모드 정확도 개선 필요',
      details: `Pro 정확도: ${proAccuracy}% (기대값: >85%)`,
      impact: '정밀 분석 모드의 성능 부족',
      recommendation: 'Pro 모드 알고리즘 개선 및 파라미터 튜닝',
    });
  }

  return {
    summary: {
      overall_accuracy: overallAccuracy.toFixed(1),
      lite_accuracy: liteAccuracy,
      pro_accuracy: proAccuracy,
      lite_ai_detection: liteAIDetection.toFixed(1),
      pro_ai_detection: proAIDetection.toFixed(1),
      test_samples: data.dataset_info?.total_samples || 20,
    },
    critical_issues: criticalIssues,
    detailed_analysis: {
      lite_mode: lite,
      pro_mode: pro,
      mode_comparison: summary.mode_comparison,
    },
  };
}

/**
 * AI 탐지율 계산 헬퍼 함수
 */
function calculateAIDetectionRate(categories) {
  if (!categories) return 0;

  // AI 카테고리 정의 (실제 데이터 기준)
  const aiCategories = [
    'formal_notice',
    'educational_content',
    'product_description',
    'news_summary',
    'essay',
    'technical_documentation',
    'marketing_copy',
    'faq_response',
    'creative_story',
    'analysis_report',
  ];

  let totalAI = 0;
  let correctAI = 0;

  aiCategories.forEach(category => {
    if (categories[category]) {
      totalAI += categories[category].total || 0;
      correctAI += categories[category].correct || 0;
    }
  });

  return totalAI > 0 ? (correctAI / totalAI) * 100 : 0;
}

/**
 * 모드 독립성 테스트 분석
 */
function analyzeIndependenceResults(data) {
  if (!data?.statistics) return null;

  const stats = data.statistics;
  const issues = [];

  // 독립성 비율 체크
  if (parseFloat(stats.independence_rate) < 95) {
    issues.push({
      severity: 'HIGH',
      category: 'independence',
      issue: '모드 독립성 기준치 미달',
      details: `독립성률: ${stats.independence_rate}% (기대값: >95%)`,
      impact: '모드 간 상호 영향으로 결과 불일치 위험',
      recommendation: '모드 분리 로직 검토 및 캐시 격리 강화',
    });
  }

  // 평균 드리프트 체크
  if (parseFloat(stats.drift_stats.avg) > 0.1) {
    issues.push({
      severity: 'MEDIUM',
      category: 'independence',
      issue: '모드 간 결과 드리프트 허용 범위 초과',
      details: `평균 드리프트: ${stats.drift_stats.avg}% (기대값: ≤0.1%)`,
      impact: '일관성 없는 사용자 경험',
      recommendation: '결과 일관성 알고리즘 개선',
    });
  }

  return {
    summary: {
      independence_rate: parseFloat(stats.independence_rate),
      successful_tests: stats.successful_tests,
      total_tests: stats.total_tests,
      avg_drift: parseFloat(stats.drift_stats.avg),
      max_drift: parseFloat(stats.drift_stats.max),
    },
    issues,
    detailed_analysis: {
      drift_statistics: stats.drift_stats,
      probability_statistics: stats.probability_stats,
    },
  };
}

/**
 * 성능 벤치마크 테스트 분석
 */
function analyzePerformanceResults(data) {
  if (!data?.performance_stats) return null;

  const stats = data.performance_stats;
  const thresholds = data.threshold_validation || {};
  const issues = [];

  // 데이터 추출
  const successRate = parseFloat(stats.success_rate || 0);
  const throughputRps = parseFloat(stats.throughput_rps || 0);
  const liteAvgTime = parseFloat(stats.mode_breakdown?.lite?.avg_time || 0);
  const proAvgTime = parseFloat(stats.mode_breakdown?.pro?.avg_time || 0);
  const p95ResponseTime = parseFloat(stats.response_times?.p95 || 0);

  // 성공률 체크
  if (successRate < 95) {
    issues.push({
      severity: 'HIGH',
      category: 'performance',
      issue: '요청 성공률 기준치 미달',
      details: `성공률: ${successRate}% (기대값: >95%)`,
      impact: '서비스 안정성 문제',
      recommendation: '에러 핸들링 및 시스템 안정성 개선',
    });
  }

  // 응답 시간 체크
  if (liteAvgTime > 500) {
    issues.push({
      severity: 'MEDIUM',
      category: 'performance',
      issue: 'Lite 모드 응답 시간 초과',
      details: `평균 응답 시간: ${liteAvgTime}ms (기대값: <500ms)`,
      impact: '사용자 경험 저하',
      recommendation: 'Lite 모드 성능 최적화',
    });
  }

  if (proAvgTime > 1000) {
    issues.push({
      severity: 'MEDIUM',
      category: 'performance',
      issue: 'Pro 모드 응답 시간 초과',
      details: `평균 응답 시간: ${proAvgTime}ms (기대값: <1000ms)`,
      impact: '사용자 경험 저하',
      recommendation: 'Pro 모드 성능 최적화',
    });
  }

  // 처리량 체크
  if (throughputRps < 10) {
    issues.push({
      severity: 'MEDIUM',
      category: 'performance',
      issue: '처리량 기준치 미달',
      details: `처리량: ${throughputRps} RPS (기대값: >10 RPS)`,
      impact: '확장성 제한',
      recommendation: '시스템 확장성 개선',
    });
  }

  // 임계값 검증 실패 체크
  if (thresholds.overall_status === 'FAIL') {
    const failedChecks = Object.entries(thresholds.checks || {})
      .filter(([key, value]) => !value)
      .map(([key]) => key);

    if (failedChecks.length > 0) {
      issues.push({
        severity: 'HIGH',
        category: 'performance',
        issue: '성능 임계값 기준 미달',
        details: `실패한 검사: ${failedChecks.join(', ')}`,
        impact: '성능 기준치 위반',
        recommendation: '해당 성능 지표 최적화 필요',
      });
    }
  }

  return {
    summary: {
      success_rate: successRate,
      throughput_rps: throughputRps,
      lite_avg_time: liteAvgTime,
      pro_avg_time: proAvgTime,
      p95_response_time: p95ResponseTime,
      concurrent_users: data.test_info?.config?.concurrent_users,
    },
    issues,
    detailed_analysis: {
      mode_performance: {
        lite: {
          avg: liteAvgTime,
          count: stats.mode_breakdown?.lite?.count,
          success_rate: stats.mode_breakdown?.lite?.success_rate,
        },
        pro: {
          avg: proAvgTime,
          count: stats.mode_breakdown?.pro?.count,
          success_rate: stats.mode_breakdown?.pro?.success_rate,
        },
      },
      threshold_results: thresholds,
      cache_analysis: data.cache_analysis,
    },
  };
}

/**
 * 종합 시스템 건강성 평가
 */
function evaluateSystemHealth(baseline, independence, performance) {
  const scores = {
    accuracy: 0,
    independence: 0,
    performance: 0,
  };

  // 정확도 점수 (0-100)
  if (baseline?.summary?.overall_accuracy) {
    scores.accuracy = Math.max(0, baseline.summary.overall_accuracy);
  }

  // 독립성 점수 (0-100)
  if (independence?.summary?.independence_rate) {
    scores.independence = independence.summary.independence_rate;
  }

  // 성능 점수 (0-100)
  if (performance?.summary?.success_rate) {
    let perfScore = performance.summary.success_rate;

    // 응답 시간 패널티
    if (performance.summary.lite_avg_time > 500) perfScore -= 10;
    if (performance.summary.pro_avg_time > 1000) perfScore -= 10;
    if (performance.summary.throughput_rps < 10) perfScore -= 10;

    scores.performance = Math.max(0, perfScore);
  }

  // 전체 건강성 점수
  const weights = { accuracy: 0.5, independence: 0.3, performance: 0.2 };
  const overall = Object.keys(scores).reduce((sum, key) => {
    return sum + scores[key] * weights[key];
  }, 0);

  // 건강성 등급
  let healthGrade, healthStatus;
  if (overall >= 90) {
    healthGrade = 'A';
    healthStatus = 'EXCELLENT';
  } else if (overall >= 80) {
    healthGrade = 'B';
    healthStatus = 'GOOD';
  } else if (overall >= 70) {
    healthGrade = 'C';
    healthStatus = 'FAIR';
  } else if (overall >= 60) {
    healthGrade = 'D';
    healthStatus = 'POOR';
  } else {
    healthGrade = 'F';
    healthStatus = 'CRITICAL';
  }

  return {
    overall_score: overall.toFixed(1),
    health_grade: healthGrade,
    health_status: healthStatus,
    component_scores: scores,
    weights,
  };
}

/**
 * 모든 이슈 통합 및 우선순위 지정
 */
function consolidateIssues(baseline, independence, performance) {
  const allIssues = [];

  [baseline, independence, performance].forEach(result => {
    if (result?.critical_issues) {
      allIssues.push(...result.critical_issues);
    }
    if (result?.issues) {
      allIssues.push(...result.issues);
    }
  });

  // 심각도별 정렬
  const severityOrder = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
  allIssues.sort(
    (a, b) => severityOrder[a.severity] - severityOrder[b.severity]
  );

  return allIssues;
}

/**
 * 기술 리포트 생성
 */
function generateTechnicalReport(analysisData) {
  const { baseline, independence, performance, health, issues, metadata } =
    analysisData;

  let report = `# TruthLens E2E 테스트 기술 리포트\n\n`;
  report += `**생성 시간**: ${metadata.generated_at}\n`;
  report += `**테스트 데이터**: ${metadata.test_files.length}개 파일\n\n`;

  // 시스템 건강성 요약
  report += `## 🏥 시스템 건강성 지표\n\n`;
  report += `**전체 점수**: ${health.overall_score}/100 (등급: ${health.health_grade})\n`;
  report += `**상태**: ${health.health_status}\n\n`;

  report += `### 구성 요소별 점수\n`;
  report += `- **정확도**: ${health.component_scores.accuracy.toFixed(1)}/100 (가중치: ${health.weights.accuracy * 100}%)\n`;
  report += `- **독립성**: ${health.component_scores.independence.toFixed(1)}/100 (가중치: ${health.weights.independence * 100}%)\n`;
  report += `- **성능**: ${health.component_scores.performance.toFixed(1)}/100 (가중치: ${health.weights.performance * 100}%)\n\n`;

  // 심각한 이슈들
  if (issues.length > 0) {
    report += `## 🚨 감지된 이슈 (${issues.length}개)\n\n`;

    issues.forEach((issue, index) => {
      const emoji =
        issue.severity === 'CRITICAL'
          ? '🔴'
          : issue.severity === 'HIGH'
            ? '🟠'
            : issue.severity === 'MEDIUM'
              ? '🟡'
              : '🔵';

      report += `### ${emoji} ${issue.issue}\n`;
      report += `**심각도**: ${issue.severity}\n`;
      report += `**카테고리**: ${issue.category}\n`;
      report += `**세부사항**: ${issue.details}\n`;
      report += `**영향**: ${issue.impact}\n`;
      report += `**권장사항**: ${issue.recommendation}\n\n`;
    });
  } else {
    report += `## ✅ 감지된 이슈 없음\n\n`;
  }

  // 정확도 분석
  if (baseline) {
    report += `## 📊 정확도 분석\n\n`;
    report += `- **전체 정확도**: ${baseline.summary.overall_accuracy}%\n`;
    report += `- **Lite 모드 정확도**: ${baseline.summary.lite_accuracy}%\n`;
    report += `- **Pro 모드 정확도**: ${baseline.summary.pro_accuracy}%\n`;
    report += `- **Lite AI 탐지율**: ${baseline.summary.lite_ai_detection}%\n`;
    report += `- **Pro AI 탐지율**: ${baseline.summary.pro_ai_detection}%\n`;
    report += `- **테스트 샘플 수**: ${baseline.summary.test_samples}개\n\n`;
  }

  // 독립성 분석
  if (independence) {
    report += `## 🔄 모드 독립성 분석\n\n`;
    report += `- **독립성률**: ${independence.summary.independence_rate}%\n`;
    report += `- **성공한 테스트**: ${independence.summary.successful_tests}/${independence.summary.total_tests}\n`;
    report += `- **평균 드리프트**: ${independence.summary.avg_drift}%\n`;
    report += `- **최대 드리프트**: ${independence.summary.max_drift}%\n\n`;
  }

  // 성능 분석
  if (performance) {
    report += `## ⚡ 성능 분석\n\n`;
    report += `- **요청 성공률**: ${performance.summary.success_rate}%\n`;
    report += `- **처리량**: ${performance.summary.throughput_rps} RPS\n`;
    report += `- **Lite 모드 평균 응답시간**: ${performance.summary.lite_avg_time}ms\n`;
    report += `- **Pro 모드 평균 응답시간**: ${performance.summary.pro_avg_time}ms\n`;
    report += `- **95% 응답시간**: ${performance.summary.p95_response_time}ms\n`;
    report += `- **동시 사용자**: ${performance.summary.concurrent_users}명\n\n`;
  }

  // 다음 단계 추천
  report += `## 🎯 다음 단계 추천\n\n`;

  if (issues.filter(i => i.severity === 'CRITICAL').length > 0) {
    report += `### 🔴 긴급 조치 필요\n`;
    issues
      .filter(i => i.severity === 'CRITICAL')
      .forEach(issue => {
        report += `- ${issue.recommendation}\n`;
      });
    report += `\n`;
  }

  if (issues.filter(i => i.severity === 'HIGH').length > 0) {
    report += `### 🟠 높은 우선순위\n`;
    issues
      .filter(i => i.severity === 'HIGH')
      .forEach(issue => {
        report += `- ${issue.recommendation}\n`;
      });
    report += `\n`;
  }

  if (issues.filter(i => i.severity === 'MEDIUM').length > 0) {
    report += `### 🟡 중간 우선순위\n`;
    issues
      .filter(i => i.severity === 'MEDIUM')
      .forEach(issue => {
        report += `- ${issue.recommendation}\n`;
      });
    report += `\n`;
  }

  if (issues.length === 0) {
    report += `### ✅ 시스템이 양호한 상태입니다\n`;
    report += `- 정기적인 모니터링 지속\n`;
    report += `- 성능 최적화 검토\n`;
    report += `- 새로운 테스트 시나리오 추가 검토\n\n`;
  }

  return report;
}

/**
 * 경영진 요약 리포트 생성
 */
function generateExecutiveSummary(analysisData) {
  const { health, issues, metadata } = analysisData;

  let summary = `# TruthLens 시스템 상태 요약\n\n`;
  summary += `**날짜**: ${new Date().toLocaleDateString('ko-KR')}\n`;
  summary += `**테스트 완료 시간**: ${metadata.generated_at}\n\n`;

  // 전체 상태
  const statusEmoji =
    health.health_status === 'EXCELLENT'
      ? '🟢'
      : health.health_status === 'GOOD'
        ? '🟡'
        : health.health_status === 'FAIR'
          ? '🟠'
          : '🔴';

  summary += `## ${statusEmoji} 전체 시스템 상태: ${health.health_status}\n\n`;
  summary += `**시스템 점수**: ${health.overall_score}/100 (등급: ${health.health_grade})\n\n`;

  // 핵심 지표
  summary += `### 📈 핵심 성과 지표\n`;
  summary += `- **정확도**: ${health.component_scores.accuracy.toFixed(0)}%\n`;
  summary += `- **안정성**: ${health.component_scores.independence.toFixed(0)}%\n`;
  summary += `- **성능**: ${health.component_scores.performance.toFixed(0)}%\n\n`;

  // 주요 이슈
  const criticalIssues = issues.filter(i => i.severity === 'CRITICAL');
  const highIssues = issues.filter(i => i.severity === 'HIGH');

  if (criticalIssues.length > 0 || highIssues.length > 0) {
    summary += `### 🚨 주의 필요 사항\n`;

    if (criticalIssues.length > 0) {
      summary += `**긴급 해결 필요** (${criticalIssues.length}건):\n`;
      criticalIssues.forEach(issue => {
        summary += `- ${issue.issue}: ${issue.impact}\n`;
      });
      summary += `\n`;
    }

    if (highIssues.length > 0) {
      summary += `**우선 해결 권장** (${highIssues.length}건):\n`;
      highIssues.forEach(issue => {
        summary += `- ${issue.issue}\n`;
      });
      summary += `\n`;
    }
  } else {
    summary += `### ✅ 특별한 이슈 없음\n`;
    summary += `시스템이 정상적으로 작동하고 있습니다.\n\n`;
  }

  // 권장 조치
  summary += `### 🎯 권장 조치사항\n`;

  if (criticalIssues.length > 0) {
    summary += `1. **즉시 조치**: ${criticalIssues[0].recommendation}\n`;
  }

  if (health.component_scores.accuracy < 80) {
    summary += `2. **정확도 개선**: AI 모델 성능 튜닝 검토\n`;
  }

  if (health.component_scores.performance < 90) {
    summary += `3. **성능 최적화**: 응답 시간 개선 방안 검토\n`;
  }

  if (issues.length === 0) {
    summary += `1. **현재 상태 유지**: 정기적인 모니터링 지속\n`;
    summary += `2. **사전 예방**: 추가 테스트 시나리오 도입 검토\n`;
  }

  summary += `\n---\n`;
  summary += `*자세한 기술 정보는 기술 리포트를 참조하세요.*\n`;

  return summary;
}

/**
 * JSON 상세 리포트 생성
 */
function generateDetailedReport(analysisData) {
  return {
    metadata: analysisData.metadata,
    system_health: analysisData.health,
    issues_summary: {
      total_issues: analysisData.issues.length,
      critical: analysisData.issues.filter(i => i.severity === 'CRITICAL')
        .length,
      high: analysisData.issues.filter(i => i.severity === 'HIGH').length,
      medium: analysisData.issues.filter(i => i.severity === 'MEDIUM').length,
      low: analysisData.issues.filter(i => i.severity === 'LOW').length,
    },
    detailed_issues: analysisData.issues,
    test_results: {
      baseline_accuracy: analysisData.baseline,
      mode_independence: analysisData.independence,
      performance_benchmark: analysisData.performance,
    },
    recommendations: {
      immediate_actions: analysisData.issues
        .filter(i => i.severity === 'CRITICAL')
        .map(i => i.recommendation),
      high_priority: analysisData.issues
        .filter(i => i.severity === 'HIGH')
        .map(i => i.recommendation),
      medium_priority: analysisData.issues
        .filter(i => i.severity === 'MEDIUM')
        .map(i => i.recommendation),
    },
  };
}

/**
 * 메인 리포트 생성 함수
 */
async function generateTestReport() {
  console.log('🔍 TruthLens E2E 테스트 결과 분석 시작...');

  try {
    // 1. 테스트 결과 파일 스캔
    const { latest } = scanTestResults();
    console.log('📂 최신 테스트 결과 파일:');
    Object.entries(latest).forEach(([category, filename]) => {
      console.log(`   ${category}: ${filename}`);
    });

    // 2. 데이터 로드 및 분석
    let baseline = null,
      independence = null,
      performance = null;

    if (latest.baseline) {
      const baselineData = loadTestResult(latest.baseline);
      baseline = analyzeBaselineResults(baselineData);
      console.log('✅ 기준선 정확도 테스트 분석 완료');
    }

    if (latest.independence) {
      const independenceData = loadTestResult(latest.independence);
      independence = analyzeIndependenceResults(independenceData);
      console.log('✅ 모드 독립성 테스트 분석 완료');
    }

    if (latest.performance) {
      const performanceData = loadTestResult(latest.performance);
      performance = analyzePerformanceResults(performanceData);
      console.log('✅ 성능 벤치마크 테스트 분석 완료');
    }

    // 3. 종합 분석
    const health = evaluateSystemHealth(baseline, independence, performance);
    const issues = consolidateIssues(baseline, independence, performance);

    console.log(
      `🏥 시스템 건강성: ${health.overall_score}/100 (${health.health_status})`
    );
    console.log(`🚨 감지된 이슈: ${issues.length}개`);

    // 4. 분석 데이터 구성
    const analysisData = {
      baseline,
      independence,
      performance,
      health,
      issues,
      metadata: {
        generated_at: new Date().toISOString(),
        test_files: Object.values(latest),
        total_issues: issues.length,
        critical_issues: issues.filter(i => i.severity === 'CRITICAL').length,
      },
    };

    // 5. 리포트 생성
    const timestamp = new Date()
      .toISOString()
      .replace(/[:.]/g, '-')
      .substring(0, 19);

    // 기술 리포트 (마크다운)
    const technicalReport = generateTechnicalReport(analysisData);
    const techReportPath = path.join(
      REPORTS_DIR,
      `technical-report-${timestamp}.md`
    );
    fs.writeFileSync(techReportPath, technicalReport);

    // 경영진 요약 (마크다운)
    const executiveSummary = generateExecutiveSummary(analysisData);
    const execSummaryPath = path.join(
      REPORTS_DIR,
      `executive-summary-${timestamp}.md`
    );
    fs.writeFileSync(execSummaryPath, executiveSummary);

    // 상세 데이터 (JSON)
    const detailedReport = generateDetailedReport(analysisData);
    const detailedReportPath = path.join(
      REPORTS_DIR,
      `detailed-report-${timestamp}.json`
    );
    fs.writeFileSync(
      detailedReportPath,
      JSON.stringify(detailedReport, null, 2)
    );

    // 6. 콘솔 요약 출력
    console.log(`\n${'='.repeat(60)}`);
    console.log('📋 TruthLens E2E 테스트 결과 요약');
    console.log('='.repeat(60));

    console.log(
      `\n🏥 시스템 건강성: ${health.overall_score}/100 (등급: ${health.health_grade})`
    );

    if (issues.length > 0) {
      console.log(`\n🚨 감지된 이슈 (${issues.length}개):`);
      issues.slice(0, 3).forEach(issue => {
        const emoji =
          issue.severity === 'CRITICAL'
            ? '🔴'
            : issue.severity === 'HIGH'
              ? '🟠'
              : '🟡';
        console.log(`   ${emoji} ${issue.issue}`);
      });
      if (issues.length > 3) {
        console.log(`   ... 및 ${issues.length - 3}개 추가 이슈`);
      }
    } else {
      console.log('\n✅ 감지된 이슈 없음');
    }

    console.log(`\n📊 구성 요소별 점수:`);
    console.log(
      `   정확도: ${health.component_scores.accuracy.toFixed(1)}/100`
    );
    console.log(
      `   독립성: ${health.component_scores.independence.toFixed(1)}/100`
    );
    console.log(
      `   성능: ${health.component_scores.performance.toFixed(1)}/100`
    );

    console.log(`\n💾 생성된 리포트:`);
    console.log(`   기술 리포트: ${techReportPath}`);
    console.log(`   경영진 요약: ${execSummaryPath}`);
    console.log(`   상세 데이터: ${detailedReportPath}`);

    console.log('\n✅ 테스트 결과 리포팅 완료!');

    return analysisData;
  } catch (error) {
    console.error('❌ 리포트 생성 중 오류 발생:', error);
    throw error;
  }
}

// 메인 실행
const isMainModule = import.meta.url === `file://${process.argv[1]}`;
if (isMainModule) {
  generateTestReport().catch(error => {
    console.error('❌ 테스트 리포터 실행 중 오류 발생:', error);
    process.exit(1);
  });
}

export { generateTestReport };
