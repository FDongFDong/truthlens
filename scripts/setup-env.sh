#!/bin/bash

# ==============================================
# TruthLens 환경 설정 스크립트
# 한국어 특화 AI 프로젝트 최적화
# ==============================================

set -euo pipefail

# 색상 코드
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# 로깅 함수
log_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

log_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

log_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

log_error() {
    echo -e "${RED}❌ $1${NC}"
}

log_header() {
    echo -e "${PURPLE}🚀 $1${NC}"
}

# 환경 변수 설정
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
BACKEND_DIR="$PROJECT_ROOT/backend"
FRONTEND_DIR="$PROJECT_ROOT/frontend"

# Node.js 버전 확인
check_node_version() {
    log_header "Node.js 버전 확인"

    if ! command -v node &> /dev/null; then
        log_error "Node.js가 설치되지 않았습니다. Node.js 20+ 설치가 필요합니다."
        exit 1
    fi

    NODE_VERSION=$(node -v | cut -d 'v' -f 2 | cut -d '.' -f 1)
    if [ "$NODE_VERSION" -lt 20 ]; then
        log_error "Node.js 20+ 버전이 필요합니다. 현재: $(node -v)"
        exit 1
    fi

    log_success "Node.js 버전: $(node -v)"
}

# pnpm 설치 및 확인
setup_pnpm() {
    log_header "pnpm 설정"

    if ! command -v pnpm &> /dev/null; then
        log_info "pnpm 설치 중..."
        npm install -g pnpm@8.15.0
    fi

    PNPM_VERSION=$(pnpm -v)
    log_success "pnpm 버전: v$PNPM_VERSION"

    # pnpm 설정 최적화
    pnpm config set store-dir ~/.pnpm-store
    pnpm config set cache-dir ~/.pnpm-cache
    pnpm config set state-dir ~/.pnpm-state
    log_success "pnpm 글로벌 설정 완료"
}

# 의존성 설치
install_dependencies() {
    log_header "의존성 설치"

    # 백엔드 의존성 (pnpm으로 통일)
    log_info "백엔드 의존성 설치..."
    cd "$BACKEND_DIR"

    # package-lock.json 제거 (pnpm으로 전환)
    if [ -f "package-lock.json" ]; then
        rm package-lock.json
        log_info "package-lock.json 제거 (pnpm으로 전환)"
    fi

    pnpm install --frozen-lockfile 2>/dev/null || pnpm install
    log_success "백엔드 의존성 설치 완료"

    # 프론트엔드 의존성
    log_info "프론트엔드 의존성 설치..."
    cd "$FRONTEND_DIR"
    pnpm install --frozen-lockfile
    log_success "프론트엔드 의존성 설치 완료"

    cd "$PROJECT_ROOT"
}

# 환경 파일 설정
setup_env_files() {
    log_header "환경 파일 설정"

    # 루트 .env 파일
    if [ ! -f "$PROJECT_ROOT/.env" ]; then
        cp "$PROJECT_ROOT/.env.example" "$PROJECT_ROOT/.env"
        log_success ".env 파일 생성"
    else
        log_info ".env 파일이 이미 존재합니다"
    fi

    # 포트 설정 정규화
    sed -i.bak 's/PORT=8000/PORT=8000/' "$PROJECT_ROOT/.env"
    sed -i.bak 's/VITE_API_BASE_URL=http:\/\/localhost:8000\/api\/v1/VITE_API_BASE_URL=http:\/\/localhost:8000\/api\/v1/' "$PROJECT_ROOT/.env"
    rm -f "$PROJECT_ROOT/.env.bak"

    log_success "환경 변수 정규화 완료"
}

# UTF-8 인코딩 검증
verify_utf8_encoding() {
    log_header "UTF-8 인코딩 검증"

    # 한국어 테스트 데이터 파일 생성
    cat > "$PROJECT_ROOT/scripts/korean-test-data.json" << 'EOF'
{
  "testCases": [
    {
      "id": "korean_ai_text_1",
      "text": "인공지능 기술의 발전은 우리 사회에 큰 변화를 가져오고 있습니다. 특히 자연어 처리 분야에서의 혁신은 놀라운 수준에 도달했습니다.",
      "expected": {
        "aiProbability": 0.85,
        "confidence": 0.92,
        "language": "ko",
        "encoding": "UTF-8"
      }
    },
    {
      "id": "korean_human_text_1",
      "text": "어제 친구와 함께 카페에 갔는데, 새로 나온 메뉴가 정말 맛있었어요. 다음에 또 가보려고 합니다!",
      "expected": {
        "aiProbability": 0.15,
        "confidence": 0.88,
        "language": "ko",
        "encoding": "UTF-8"
      }
    },
    {
      "id": "mixed_korean_english",
      "text": "최근 ChatGPT와 같은 LLM(Large Language Model) 기술이 급속도로 발전하면서, AI의 활용 범위가 확대되고 있습니다.",
      "expected": {
        "aiProbability": 0.75,
        "confidence": 0.85,
        "language": "ko",
        "encoding": "UTF-8"
      }
    }
  ]
}
EOF

    # UTF-8 인코딩 확인
    if file "$PROJECT_ROOT/scripts/korean-test-data.json" | grep -q "UTF-8"; then
        log_success "한국어 테스트 데이터 UTF-8 인코딩 확인"
    else
        log_error "UTF-8 인코딩 문제 감지"
        exit 1
    fi
}

# Git hooks 설정
setup_git_hooks() {
    log_header "Git hooks 설정"

    # pre-commit hook 생성
    cat > "$PROJECT_ROOT/.git/hooks/pre-commit" << 'EOF'
#!/bin/bash

echo "🔍 Pre-commit 검사 실행 중..."

# 백엔드 품질 검사
cd backend
echo "📦 백엔드 타입 체크..."
pnpm run type-check || exit 1

echo "🔍 백엔드 린트 검사..."
pnpm run lint || exit 1

echo "🧪 백엔드 빠른 테스트..."
pnpm run test:quick || exit 1

# 프론트엔드 품질 검사
cd ../frontend
echo "📦 프론트엔드 타입 체크..."
pnpm run typecheck || exit 1

echo "🔍 프론트엔드 린트 검사..."
pnpm run lint || exit 1

echo "🧪 프론트엔드 테스트..."
pnpm run test || exit 1

echo "✅ 모든 pre-commit 검사 통과!"
EOF

    chmod +x "$PROJECT_ROOT/.git/hooks/pre-commit"
    log_success "Git pre-commit hook 설정 완료"
}

# Docker 환경 확인
check_docker() {
    log_header "Docker 환경 확인"

    if ! command -v docker &> /dev/null; then
        log_warning "Docker가 설치되지 않았습니다. CI/CD 파이프라인에서는 필요합니다."
        return
    fi

    if ! docker info &> /dev/null; then
        log_warning "Docker 데몬이 실행되지 않았습니다."
        return
    fi

    log_success "Docker 환경 확인 완료"
}

# 성능 벤치마크 설정
setup_performance_benchmarks() {
    log_header "성능 벤치마크 설정"

    # 성능 테스트 스크립트 생성
    cat > "$PROJECT_ROOT/scripts/performance-test.sh" << 'EOF'
#!/bin/bash

# 성능 벤치마크 실행
echo "🚀 TruthLens 성능 벤치마크 시작..."

# 백엔드 서버 시작 (백그라운드)
cd backend
pnpm run dev > /dev/null 2>&1 &
BACKEND_PID=$!

# 서버 시작 대기
sleep 10

# Lite 모드 성능 테스트 (≤2초)
echo "⚡ Lite 모드 성능 테스트..."
LITE_TIME=$(curl -o /dev/null -s -w '%{time_total}' \
  -X POST http://localhost:8000/api/v1/analyze/lite \
  -H "Content-Type: application/json" \
  -d '{"text": "인공지능 기술의 발전은 우리 사회에 큰 변화를 가져오고 있습니다."}')

echo "Lite 모드 응답시간: ${LITE_TIME}초"

# Pro 모드 성능 테스트 (≤5초)
echo "🎯 Pro 모드 성능 테스트..."
PRO_TIME=$(curl -o /dev/null -s -w '%{time_total}' \
  -X POST http://localhost:8000/api/v1/analyze/pro \
  -H "Content-Type: application/json" \
  -d '{"text": "인공지능 기술의 발전은 우리 사회에 큰 변화를 가져오고 있습니다. 특히 자연어 처리 분야에서의 혁신은 놀라운 수준에 도달했습니다."}')

echo "Pro 모드 응답시간: ${PRO_TIME}초"

# 백엔드 서버 종료
kill $BACKEND_PID

# 성능 기준 검증
if (( $(echo "$LITE_TIME > 2.0" | bc -l) )); then
    echo "❌ Lite 모드 성능 기준 미달: ${LITE_TIME}초 > 2.0초"
    exit 1
fi

if (( $(echo "$PRO_TIME > 5.0" | bc -l) )); then
    echo "❌ Pro 모드 성능 기준 미달: ${PRO_TIME}초 > 5.0초"
    exit 1
fi

echo "✅ 모든 성능 기준 통과!"
echo "  - Lite 모드: ${LITE_TIME}초 ≤ 2.0초"
echo "  - Pro 모드: ${PRO_TIME}초 ≤ 5.0초"
EOF

    chmod +x "$PROJECT_ROOT/scripts/performance-test.sh"
    log_success "성능 벤치마크 스크립트 생성 완료"
}

# 메인 실행 함수
main() {
    log_header "TruthLens 환경 설정 시작"

    check_node_version
    setup_pnpm
    install_dependencies
    setup_env_files
    verify_utf8_encoding
    setup_git_hooks
    check_docker
    setup_performance_benchmarks

    log_success "🎉 TruthLens 환경 설정 완료!"
    echo ""
    echo -e "${CYAN}다음 단계:${NC}"
    echo "1. 백엔드 서버 시작: cd backend && pnpm run dev"
    echo "2. 프론트엔드 서버 시작: cd frontend && pnpm run dev"
    echo "3. 성능 테스트 실행: ./scripts/performance-test.sh"
    echo "4. E2E 테스트 실행: cd frontend && pnpm run test:e2e"
    echo ""
    echo -e "${GREEN}🔥 CI/CD 파이프라인이 활성화되었습니다!${NC}"
}

# 스크립트 실행
main "$@"