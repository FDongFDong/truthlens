#!/bin/bash

# ==============================================
# TruthLens CI/CD 파이프라인 완성도 리포트
# Ultrathink 모드 구현 상태 분석
# ==============================================

set -euo pipefail

# 색상 코드
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m' # No Color

# 로깅 함수
log_header() {
    echo -e "${BOLD}${PURPLE}$1${NC}"
    echo "========================================"
}

log_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

log_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

log_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

log_error() {
    echo -e "${RED}❌ $1${NC}"
}

# 프로젝트 루트 디렉토리
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

# 리포트 시작
log_header "🚀 TruthLens CI/CD 파이프라인 완성도 분석"
echo -e "${CYAN}분석 시간: $(date '+%Y-%m-%d %H:%M:%S KST')${NC}"
echo ""

# ==============================================
# 1. 핵심 워크플로우 파일 존재 확인
# ==============================================
log_header "📁 1. 워크플로우 파일 구성 분석"

workflows=(
    ".github/workflows/ci.yml"
    ".github/workflows/e2e-tests.yml"
    ".github/workflows/security-scan.yml"
    ".github/workflows/auto-update.yml"
)

workflow_score=0
total_workflows=${#workflows[@]}

for workflow in "${workflows[@]}"; do
    if [ -f "$PROJECT_ROOT/$workflow" ]; then
        log_success "$(basename "$workflow") 파일 존재"
        ((workflow_score++))
    else
        log_error "$(basename "$workflow") 파일 누락"
    fi
done

echo ""
log_info "워크플로우 구성: $workflow_score/$total_workflows ($(( workflow_score * 100 / total_workflows ))%)"

# ==============================================
# 2. 한국어 특화 기능 분석
# ==============================================
log_header "🇰🇷 2. 한국어 특화 기능 분석"

korean_features=0
total_korean_features=6

# UTF-8 인코딩 검증
if grep -q "UTF-8" "$PROJECT_ROOT/.github/workflows/ci.yml" 2>/dev/null; then
    log_success "UTF-8 인코딩 검증 구현"
    ((korean_features++))
else
    log_warning "UTF-8 인코딩 검증 미구현"
fi

# 한국어 로케일 설정
if grep -q "ko_KR.UTF-8" "$PROJECT_ROOT/.github/workflows/ci.yml" 2>/dev/null; then
    log_success "한국어 로케일 설정 구현"
    ((korean_features++))
else
    log_warning "한국어 로케일 설정 미구현"
fi

# 한국어 테스트 데이터
if grep -q "korean.*text" "$PROJECT_ROOT/.github/workflows/ci.yml" 2>/dev/null; then
    log_success "한국어 테스트 데이터 구현"
    ((korean_features++))
else
    log_warning "한국어 테스트 데이터 미구현"
fi

# 한국어 AI 탐지 테스트
if grep -q "test:korean" "$PROJECT_ROOT/backend/package.json" 2>/dev/null; then
    log_success "한국어 AI 탐지 테스트 구현"
    ((korean_features++))
else
    log_warning "한국어 AI 탐지 테스트 미구현"
fi

# 한국어 성능 벤치마크
if grep -q "한국어.*성능" "$PROJECT_ROOT/.github/workflows/ci.yml" 2>/dev/null; then
    log_success "한국어 성능 벤치마크 구현"
    ((korean_features++))
else
    log_warning "한국어 성능 벤치마크 미구현"
fi

# 한국어 커버리지 리포트
if grep -q "coverage:korean" "$PROJECT_ROOT/backend/package.json" 2>/dev/null; then
    log_success "한국어 커버리지 리포트 구현"
    ((korean_features++))
else
    log_warning "한국어 커버리지 리포트 미구현"
fi

echo ""
log_info "한국어 특화 기능: $korean_features/$total_korean_features ($(( korean_features * 100 / total_korean_features ))%)"

# ==============================================
# 3. TDD 워크플로우 통합 분석
# ==============================================
log_header "🔄 3. TDD 워크플로우 통합 분석"

tdd_features=0
total_tdd_features=4

# TDD 사이클 스크립트
if grep -q "test:tdd:" "$PROJECT_ROOT/backend/package.json" 2>/dev/null; then
    log_success "TDD 사이클 스크립트 구현"
    ((tdd_features++))
else
    log_warning "TDD 사이클 스크립트 미구현"
fi

# CI에서 TDD 검증
if grep -q "TDD.*검증" "$PROJECT_ROOT/.github/workflows/ci.yml" 2>/dev/null; then
    log_success "CI에서 TDD 검증 구현"
    ((tdd_features++))
else
    log_warning "CI에서 TDD 검증 미구현"
fi

# Red-Green-Refactor 단계별 테스트
if grep -q "RED.*GREEN.*REFACTOR" "$PROJECT_ROOT/.github/workflows/ci.yml" 2>/dev/null; then
    log_success "Red-Green-Refactor 단계별 테스트 구현"
    ((tdd_features++))
else
    log_warning "Red-Green-Refactor 단계별 테스트 미구현"
fi

# TDD 개발 환경
if grep -q "dev:tdd" "$PROJECT_ROOT/backend/package.json" 2>/dev/null; then
    log_success "TDD 개발 환경 구현"
    ((tdd_features++))
else
    log_warning "TDD 개발 환경 미구현"
fi

echo ""
log_info "TDD 워크플로우: $tdd_features/$total_tdd_features ($(( tdd_features * 100 / total_tdd_features ))%)"

# ==============================================
# 4. 보안 및 성능 분석
# ==============================================
log_header "🛡️ 4. 보안 및 성능 기능 분석"

security_features=0
total_security_features=8

# SAST 분석
if grep -q "CodeQL" "$PROJECT_ROOT/.github/workflows/security-scan.yml" 2>/dev/null; then
    log_success "SAST 분석 (CodeQL) 구현"
    ((security_features++))
else
    log_warning "SAST 분석 미구현"
fi

# 의존성 취약점 스캔
if grep -q "dependency.*scan" "$PROJECT_ROOT/.github/workflows/security-scan.yml" 2>/dev/null; then
    log_success "의존성 취약점 스캔 구현"
    ((security_features++))
else
    log_warning "의존성 취약점 스캔 미구현"
fi

# 컨테이너 보안 스캔
if grep -q "container.*scan" "$PROJECT_ROOT/.github/workflows/security-scan.yml" 2>/dev/null; then
    log_success "컨테이너 보안 스캔 구현"
    ((security_features++))
else
    log_warning "컨테이너 보안 스캔 미구현"
fi

# 시크릿 스캔
if grep -q "secret.*scan" "$PROJECT_ROOT/.github/workflows/security-scan.yml" 2>/dev/null; then
    log_success "시크릿 스캔 구현"
    ((security_features++))
else
    log_warning "시크릿 스캔 미구현"
fi

# 성능 회귀 감지
if grep -q "회귀.*감지" "$PROJECT_ROOT/.github/workflows/ci.yml" 2>/dev/null; then
    log_success "성능 회귀 감지 구현"
    ((security_features++))
else
    log_warning "성능 회귀 감지 미구현"
fi

# 메모리 모니터링
if grep -q "메모리.*모니터링" "$PROJECT_ROOT/.github/workflows/ci.yml" 2>/dev/null; then
    log_success "메모리 모니터링 구현"
    ((security_features++))
else
    log_warning "메모리 모니터링 미구현"
fi

# 자동 의존성 업데이트
if grep -q "auto.*update" "$PROJECT_ROOT/.github/workflows/auto-update.yml" 2>/dev/null; then
    log_success "자동 의존성 업데이트 구현"
    ((security_features++))
else
    log_warning "자동 의존성 업데이트 미구현"
fi

# 롤백 메커니즘
if grep -q "rollback" "$PROJECT_ROOT/.github/workflows/ci.yml" 2>/dev/null; then
    log_success "자동 롤백 메커니즘 구현"
    ((security_features++))
else
    log_warning "자동 롤백 메커니즘 미구현"
fi

echo ""
log_info "보안 및 성능: $security_features/$total_security_features ($(( security_features * 100 / total_security_features ))%)"

# ==============================================
# 5. 패키지 매니저 통일 분석
# ==============================================
log_header "📦 5. 패키지 매니저 통일 분석"

pnpm_score=0
total_pnpm_checks=3

# CI 워크플로우에서 pnpm 사용
if grep -q "pnpm.*install" "$PROJECT_ROOT/.github/workflows/ci.yml" 2>/dev/null; then
    log_success "CI에서 pnpm 사용"
    ((pnpm_score++))
else
    log_warning "CI에서 pnpm 미사용"
fi

# 백엔드 스크립트에서 pnpm 사용
if grep -q "pnpm run" "$PROJECT_ROOT/backend/package.json" 2>/dev/null; then
    log_success "백엔드 스크립트에서 pnpm 사용"
    ((pnpm_score++))
else
    log_warning "백엔드 스크립트에서 pnpm 미사용"
fi

# 환경 설정 스크립트에서 pnpm 사용
if grep -q "pnpm" "$PROJECT_ROOT/scripts/setup-env.sh" 2>/dev/null; then
    log_success "환경 설정에서 pnpm 사용"
    ((pnpm_score++))
else
    log_warning "환경 설정에서 pnpm 미사용"
fi

echo ""
log_info "패키지 매니저 통일: $pnpm_score/$total_pnpm_checks ($(( pnpm_score * 100 / total_pnpm_checks ))%)"

# ==============================================
# 6. 품질 게이트 분석
# ==============================================
log_header "🚦 6. 품질 게이트 분석"

gates_score=0
total_gates=9

quality_gates=(
    "UTF-8.*인코딩"
    "린트.*검사"
    "타입.*검사"
    "TDD.*검증"
    "한국어.*AI.*탐지"
    "단위.*테스트"
    "빌드.*검증"
    "보안.*감사"
    "커버리지.*리포트"
)

for gate in "${quality_gates[@]}"; do
    if grep -q "$gate" "$PROJECT_ROOT/.github/workflows/ci.yml" 2>/dev/null; then
        log_success "$(echo "$gate" | sed 's/\.\*//')* 게이트 구현"
        ((gates_score++))
    else
        log_warning "$(echo "$gate" | sed 's/\.\*//')* 게이트 미구현"
    fi
done

echo ""
log_info "품질 게이트: $gates_score/$total_gates ($(( gates_score * 100 / total_gates ))%)"

# ==============================================
# 7. 전체 종합 점수 계산
# ==============================================
log_header "📊 7. 전체 CI/CD 완성도 점수"

# 가중치 적용 점수 계산
workflow_weight=15
korean_weight=25
tdd_weight=20
security_weight=25
pnpm_weight=10
gates_weight=5

total_score=$(echo "scale=1; \
    ($workflow_score * 100 / $total_workflows) * $workflow_weight / 100 + \
    ($korean_features * 100 / $total_korean_features) * $korean_weight / 100 + \
    ($tdd_features * 100 / $total_tdd_features) * $tdd_weight / 100 + \
    ($security_features * 100 / $total_security_features) * $security_weight / 100 + \
    ($pnpm_score * 100 / $total_pnpm_checks) * $pnpm_weight / 100 + \
    ($gates_score * 100 / $total_gates) * $gates_weight / 100" | bc)

echo ""
echo -e "${BOLD}${CYAN}🏆 TruthLens CI/CD 파이프라인 완성도: ${total_score}/100${NC}"
echo ""

# 항목별 점수 표시
echo -e "${BLUE}📋 세부 점수:${NC}"
echo "  📁 워크플로우 구성: $(( workflow_score * 100 / total_workflows ))% (가중치: ${workflow_weight}%)"
echo "  🇰🇷 한국어 특화: $(( korean_features * 100 / total_korean_features ))% (가중치: ${korean_weight}%)"
echo "  🔄 TDD 워크플로우: $(( tdd_features * 100 / total_tdd_features ))% (가중치: ${tdd_weight}%)"
echo "  🛡️ 보안 및 성능: $(( security_features * 100 / total_security_features ))% (가중치: ${security_weight}%)"
echo "  📦 패키지 매니저: $(( pnpm_score * 100 / total_pnpm_checks ))% (가중치: ${pnpm_weight}%)"
echo "  🚦 품질 게이트: $(( gates_score * 100 / total_gates ))% (가중치: ${gates_weight}%)"

echo ""

# 등급 결정
if (( $(echo "$total_score >= 90" | bc -l) )); then
    log_success "등급: S급 (Excellent) - 프로덕션 준비 완료"
elif (( $(echo "$total_score >= 80" | bc -l) )); then
    log_success "등급: A급 (Very Good) - 거의 완성, 미세 조정 필요"
elif (( $(echo "$total_score >= 70" | bc -l) )); then
    log_info "등급: B급 (Good) - 양호, 일부 개선 필요"
elif (( $(echo "$total_score >= 60" | bc -l) )); then
    log_warning "등급: C급 (Fair) - 보통, 상당한 개선 필요"
else
    log_error "등급: D급 (Poor) - 추가 작업 필요"
fi

# ==============================================
# 8. 개선 권장사항
# ==============================================
log_header "💡 8. 개선 권장사항"

echo -e "${YELLOW}📌 즉시 개선 가능한 항목:${NC}"
if (( korean_features < total_korean_features )); then
    echo "  - 한국어 특화 기능 강화 (UTF-8 검증, 로케일 설정)"
fi

if (( tdd_features < total_tdd_features )); then
    echo "  - TDD 워크플로우 통합 완성"
fi

if (( security_features < total_security_features )); then
    echo "  - 보안 스캔 및 자동화 기능 추가"
fi

echo ""
echo -e "${GREEN}🚀 다음 단계:${NC}"
echo "  1. 환경 설정 스크립트 실행: ./scripts/setup-env.sh"
echo "  2. CI/CD 파이프라인 테스트: git push로 워크플로우 확인"
echo "  3. 성능 벤치마크 실행: ./scripts/performance-test.sh"
echo "  4. 보안 스캔 수동 실행: GitHub Actions에서 security-scan 워크플로우 실행"

echo ""
log_header "✅ TruthLens CI/CD 파이프라인 분석 완료"
echo -e "${CYAN}보고서 생성 시간: $(date '+%Y-%m-%d %H:%M:%S KST')${NC}"
echo ""
echo -e "${PURPLE}🎯 목표: 95점 이상 달성으로 엔터프라이즈급 CI/CD 완성${NC}"