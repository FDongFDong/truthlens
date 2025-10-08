#!/bin/bash

# TruthLens 프론트엔드 통합 테스트 실행 스크립트
#
# 의도: 실제 백엔드와 연동한 포괄적 통합 테스트 실행
# 범위: API 통합, 컴포넌트 통합, 성능 테스트, 에러 처리 검증
# 환경: Mock 금지, 실제 백엔드 서버 필요

set -e

# 색상 설정
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 기본 설정
BACKEND_URL=${BACKEND_URL:-"http://localhost:3001"}
FRONTEND_PORT=${FRONTEND_PORT:-5173}
TEST_TIMEOUT=${TEST_TIMEOUT:-300} # 5분
COVERAGE_THRESHOLD=${COVERAGE_THRESHOLD:-85}

# 함수 정의
log() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')] $1${NC}"
}

success() {
    echo -e "${GREEN}✅ $1${NC}"
}

warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

error() {
    echo -e "${RED}❌ $1${NC}"
    exit 1
}

# 도움말 출력
show_help() {
    echo "TruthLens 통합 테스트 실행기"
    echo ""
    echo "사용법: $0 [옵션]"
    echo ""
    echo "옵션:"
    echo "  -h, --help           도움말 출력"
    echo "  -q, --quick          빠른 테스트 (기본 통합 테스트만)"
    echo "  -p, --performance    성능 테스트 포함"
    echo "  -c, --coverage       커버리지 리포트 생성"
    echo "  -w, --watch          워치 모드"
    echo "  -s, --server         백엔드 서버 확인"
    echo "  --no-cache           캐시 클리어 후 실행"
    echo "  --ui                 테스트 UI 모드"
    echo ""
    echo "환경 변수:"
    echo "  BACKEND_URL          백엔드 서버 URL (기본: http://localhost:3001)"
    echo "  FRONTEND_PORT        프론트엔드 포트 (기본: 5173)"
    echo "  TEST_TIMEOUT         테스트 타임아웃 (기본: 300초)"
    echo "  COVERAGE_THRESHOLD   커버리지 임계값 (기본: 85%)"
    echo ""
    echo "예시:"
    echo "  $0 --quick                    # 빠른 통합 테스트"
    echo "  $0 --performance --coverage   # 성능 테스트 + 커버리지"
    echo "  BACKEND_URL=http://test-server:3001 $0  # 다른 서버 사용"
}

# 백엔드 서버 확인
check_backend_server() {
    log "백엔드 서버 확인 중: $BACKEND_URL"

    local max_attempts=10
    local attempt=1

    while [ $attempt -le $max_attempts ]; do
        if curl -s -f "$BACKEND_URL/api/health" > /dev/null 2>&1; then
            success "백엔드 서버 연결됨: $BACKEND_URL"
            return 0
        else
            warning "백엔드 서버 연결 시도 $attempt/$max_attempts 실패"
            sleep 2
            ((attempt++))
        fi
    done

    error "백엔드 서버에 연결할 수 없습니다: $BACKEND_URL"
}

# 종속성 확인
check_dependencies() {
    log "종속성 확인 중..."

    # Node.js 버전 확인
    if ! command -v node &> /dev/null; then
        error "Node.js가 설치되지 않았습니다"
    fi

    local node_version=$(node --version | cut -d'v' -f2)
    local required_version="20.0.0"

    if [ "$(printf '%s\n' "$required_version" "$node_version" | sort -V | head -n1)" != "$required_version" ]; then
        error "Node.js 버전 $required_version 이상이 필요합니다 (현재: $node_version)"
    fi

    # pnpm 확인
    if ! command -v pnpm &> /dev/null; then
        error "pnpm이 설치되지 않았습니다"
    fi

    # package.json 확인
    if [ ! -f "package.json" ]; then
        error "package.json이 없습니다. 프로젝트 루트에서 실행해주세요"
    fi

    success "종속성 확인 완료"
}

# 환경 설정
setup_environment() {
    log "테스트 환경 설정 중..."

    # 환경 변수 설정
    export NODE_ENV=test
    export VITE_API_BASE_URL=$BACKEND_URL
    export VITE_TEST_API_URL=$BACKEND_URL
    export VITE_API_TIMEOUT=30000
    export VITE_RETRY_ATTEMPTS=2

    # 테스트 결과 디렉토리 생성
    mkdir -p test-results
    mkdir -p coverage

    success "환경 설정 완료"
}

# 캐시 클리어
clear_cache() {
    log "캐시 클리어 중..."

    # Node 모듈 캐시
    rm -rf node_modules/.vite
    rm -rf node_modules/.cache

    # 테스트 결과 캐시
    rm -rf test-results/*
    rm -rf coverage/*

    # Vitest 캐시
    rm -rf .vitest

    success "캐시 클리어 완료"
}

# 기본 통합 테스트 실행
run_basic_integration_tests() {
    log "기본 통합 테스트 실행 중..."

    local test_pattern="src/tests/integration/api-integration.test.ts"

    pnpm vitest run $test_pattern \
        --reporter=verbose \
        --reporter=json \
        --outputFile.json=test-results/integration-basic.json \
        --timeout=$((TEST_TIMEOUT * 1000)) \
        || error "기본 통합 테스트 실패"

    success "기본 통합 테스트 완료"
}

# 컴포넌트 통합 테스트 실행
run_component_integration_tests() {
    log "컴포넌트 통합 테스트 실행 중..."

    local test_pattern="src/tests/integration/component-integration.test.tsx"

    pnpm vitest run $test_pattern \
        --reporter=verbose \
        --reporter=json \
        --outputFile.json=test-results/integration-component.json \
        --timeout=$((TEST_TIMEOUT * 1000)) \
        || error "컴포넌트 통합 테스트 실패"

    success "컴포넌트 통합 테스트 완료"
}

# 성능 테스트 실행
run_performance_tests() {
    log "성능 테스트 실행 중..."

    local test_patterns=(
        "src/tests/integration/performance-integration.test.ts"
        "src/tests/integration/chart-performance.test.tsx"
    )

    for pattern in "${test_patterns[@]}"; do
        log "실행 중: $pattern"

        pnpm vitest run $pattern \
            --reporter=verbose \
            --reporter=json \
            --outputFile.json=test-results/performance-$(basename $pattern .test.ts).json \
            --timeout=$((TEST_TIMEOUT * 2000)) \
            || warning "성능 테스트 일부 실패: $pattern"
    done

    success "성능 테스트 완료"
}

# 전체 통합 테스트 실행
run_full_integration_tests() {
    log "전체 통합 테스트 실행 중..."

    local test_pattern="src/tests/integration/**/*.test.{ts,tsx}"

    pnpm vitest run $test_pattern \
        --reporter=verbose \
        --reporter=json \
        --reporter=html \
        --outputFile.json=test-results/integration-full.json \
        --outputFile.html=test-results/integration-report.html \
        --timeout=$((TEST_TIMEOUT * 1000)) \
        || error "전체 통합 테스트 실패"

    success "전체 통합 테스트 완료"
}

# 커버리지 리포트 생성
generate_coverage() {
    log "커버리지 리포트 생성 중..."

    pnpm vitest run src/tests/integration/**/*.test.{ts,tsx} \
        --coverage \
        --reporter=verbose \
        --outputFile.json=test-results/coverage-report.json \
        || warning "커버리지 생성 중 일부 실패"

    # 커버리지 임계값 확인
    local coverage_file="coverage/coverage-summary.json"
    if [ -f "$coverage_file" ]; then
        local line_coverage=$(node -e "
            const coverage = require('./$coverage_file');
            console.log(coverage.total.lines.pct);
        ")

        if (( $(echo "$line_coverage >= $COVERAGE_THRESHOLD" | bc -l) )); then
            success "커버리지 목표 달성: ${line_coverage}% (목표: ${COVERAGE_THRESHOLD}%)"
        else
            warning "커버리지 목표 미달성: ${line_coverage}% (목표: ${COVERAGE_THRESHOLD}%)"
        fi
    fi

    success "커버리지 리포트 생성 완료"
}

# 워치 모드 실행
run_watch_mode() {
    log "워치 모드 시작..."

    export NODE_ENV=test
    pnpm vitest src/tests/integration/**/*.test.{ts,tsx} \
        --watch \
        --reporter=verbose \
        --ui
}

# UI 모드 실행
run_ui_mode() {
    log "테스트 UI 모드 시작..."

    export NODE_ENV=test
    pnpm vitest src/tests/integration/**/*.test.{ts,tsx} \
        --ui \
        --open
}

# 테스트 결과 요약
summarize_results() {
    log "테스트 결과 요약 생성 중..."

    local summary_file="test-results/integration-summary.md"

    cat > "$summary_file" << EOF
# TruthLens 통합 테스트 결과

## 실행 정보
- 실행 시간: $(date)
- 백엔드 URL: $BACKEND_URL
- Node.js 버전: $(node --version)
- 테스트 타임아웃: ${TEST_TIMEOUT}초

## 테스트 결과
EOF

    # JSON 결과 파일들 처리
    for result_file in test-results/*.json; do
        if [ -f "$result_file" ]; then
            local test_name=$(basename "$result_file" .json)
            echo "- $test_name: 실행됨" >> "$summary_file"
        fi
    done

    cat >> "$summary_file" << EOF

## 커버리지 정보
EOF

    if [ -f "coverage/coverage-summary.json" ]; then
        local coverage_summary=$(node -e "
            const fs = require('fs');
            const coverage = JSON.parse(fs.readFileSync('coverage/coverage-summary.json', 'utf8'));
            const total = coverage.total;
            console.log(\`- 라인 커버리지: \${total.lines.pct}%\`);
            console.log(\`- 브랜치 커버리지: \${total.branches.pct}%\`);
            console.log(\`- 함수 커버리지: \${total.functions.pct}%\`);
            console.log(\`- 구문 커버리지: \${total.statements.pct}%\`);
        ")
        echo "$coverage_summary" >> "$summary_file"
    else
        echo "- 커버리지 정보 없음" >> "$summary_file"
    fi

    cat >> "$summary_file" << EOF

## 파일 위치
- 상세 결과: \`test-results/\`
- 커버리지 리포트: \`coverage/index.html\`
- HTML 리포트: \`test-results/integration-report.html\`

## 명령어
\`\`\`bash
# 테스트 재실행
$0

# 특정 테스트만 실행
pnpm vitest run src/tests/integration/api-integration.test.ts

# 워치 모드
$0 --watch
\`\`\`
EOF

    success "테스트 요약 생성: $summary_file"
}

# 메인 실행 로직
main() {
    local quick_mode=false
    local performance_mode=false
    local coverage_mode=false
    local watch_mode=false
    local ui_mode=false
    local check_server=false
    local no_cache=false

    # 명령행 인자 처리
    while [[ $# -gt 0 ]]; do
        case $1 in
            -h|--help)
                show_help
                exit 0
                ;;
            -q|--quick)
                quick_mode=true
                shift
                ;;
            -p|--performance)
                performance_mode=true
                shift
                ;;
            -c|--coverage)
                coverage_mode=true
                shift
                ;;
            -w|--watch)
                watch_mode=true
                shift
                ;;
            --ui)
                ui_mode=true
                shift
                ;;
            -s|--server)
                check_server=true
                shift
                ;;
            --no-cache)
                no_cache=true
                shift
                ;;
            *)
                error "알 수 없는 옵션: $1"
                ;;
        esac
    done

    # 기본 검사
    check_dependencies
    setup_environment

    # 캐시 클리어 (옵션)
    if [ "$no_cache" = true ]; then
        clear_cache
    fi

    # 서버 확인 (옵션)
    if [ "$check_server" = true ] || [ "$quick_mode" = false ]; then
        check_backend_server
    fi

    # 워치 모드
    if [ "$watch_mode" = true ]; then
        run_watch_mode
        exit 0
    fi

    # UI 모드
    if [ "$ui_mode" = true ]; then
        run_ui_mode
        exit 0
    fi

    # 테스트 실행
    if [ "$quick_mode" = true ]; then
        run_basic_integration_tests
        run_component_integration_tests
    else
        run_full_integration_tests

        if [ "$performance_mode" = true ]; then
            run_performance_tests
        fi
    fi

    # 커버리지 (옵션)
    if [ "$coverage_mode" = true ]; then
        generate_coverage
    fi

    # 결과 요약
    summarize_results

    success "통합 테스트 완료! 결과는 test-results/ 디렉토리에서 확인하세요."
}

# 스크립트 실행
main "$@"