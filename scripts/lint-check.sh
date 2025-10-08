#!/bin/bash

# TruthLens 통합 Lint 검증 스크립트
# 프론트엔드와 백엔드의 lint 상태를 종합적으로 검사

set -e  # 에러 발생시 스크립트 중단

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 로그 함수들
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

log_section() {
    echo ""
    echo -e "${BLUE}================================================${NC}"
    echo -e "${BLUE} $1${NC}"
    echo -e "${BLUE}================================================${NC}"
}

# 프로젝트 루트 확인
if [ ! -f "package.json" ]; then
    log_error "TruthLens 프로젝트 루트에서 실행해주세요."
    exit 1
fi

# 전역 변수
FRONTEND_STATUS=0
BACKEND_STATUS=0
TOTAL_ERRORS=0
TOTAL_WARNINGS=0

# 시작 시간 기록
START_TIME=$(date +%s)

log_section "TruthLens 통합 Lint 검증 시작"
log_info "시작 시간: $(date)"
log_info "프로젝트 루트: $(pwd)"

# 프론트엔드 검사 함수
check_frontend() {
    log_section "프론트엔드 Lint 검사"

    if [ ! -d "frontend" ]; then
        log_warning "frontend 디렉토리가 없습니다."
        return 1
    fi

    cd frontend

    # package.json 존재 확인
    if [ ! -f "package.json" ]; then
        log_error "frontend/package.json이 없습니다."
        cd ..
        return 1
    fi

    # 의존성 설치 확인
    if [ ! -d "node_modules" ]; then
        log_info "의존성 설치 중..."
        npm install
    fi

    # ESLint 설정 파일 확인
    if [ ! -f "eslint.config.js" ]; then
        log_error "eslint.config.js가 없습니다."
        cd ..
        return 1
    fi

    log_info "ESLint 실행 중..."

    # ESLint 실행 및 결과 파싱
    if npm run lint 2>&1 | tee lint-output.tmp; then
        log_success "프론트엔드 lint 검사 통과"
        FRONTEND_STATUS=0
    else
        log_error "프론트엔드 lint 검사 실패"
        FRONTEND_STATUS=1

        # 에러/워닝 수 카운트 (근사치)
        if [ -f "lint-output.tmp" ]; then
            local errors=$(grep -c "error" lint-output.tmp 2>/dev/null || echo "0")
            local warnings=$(grep -c "warning" lint-output.tmp 2>/dev/null || echo "0")
            TOTAL_ERRORS=$((TOTAL_ERRORS + errors))
            TOTAL_WARNINGS=$((TOTAL_WARNINGS + warnings))
            log_info "프론트엔드 에러: $errors, 워닝: $warnings"
        fi
    fi

    # TypeScript 타입 체크
    log_info "TypeScript 타입 체크 실행 중..."
    if npm run typecheck; then
        log_success "프론트엔드 타입 체크 통과"
    else
        log_warning "프론트엔드 타입 체크 실패"
        FRONTEND_STATUS=1
    fi

    # 임시 파일 정리
    rm -f lint-output.tmp

    cd ..
    return $FRONTEND_STATUS
}

# 백엔드 검사 함수
check_backend() {
    log_section "백엔드 Lint 검사"

    if [ ! -d "backend" ]; then
        log_warning "backend 디렉토리가 없습니다."
        return 1
    fi

    cd backend

    # package.json 존재 확인
    if [ ! -f "package.json" ]; then
        log_error "backend/package.json이 없습니다."
        cd ..
        return 1
    fi

    # 의존성 설치 확인
    if [ ! -d "node_modules" ]; then
        log_info "의존성 설치 중..."
        npm install
    fi

    # ESLint 설정 파일 확인
    if [ ! -f "eslint.config.js" ]; then
        log_error "eslint.config.js가 없습니다."
        cd ..
        return 1
    fi

    log_info "ESLint 실행 중..."

    # ESLint 실행 및 결과 파싱
    if npm run lint 2>&1 | tee lint-output.tmp; then
        log_success "백엔드 lint 검사 통과"
        BACKEND_STATUS=0
    else
        log_error "백엔드 lint 검사 실패"
        BACKEND_STATUS=1

        # 에러/워닝 수 카운트 (근사치)
        if [ -f "lint-output.tmp" ]; then
            local errors=$(grep -c "error" lint-output.tmp 2>/dev/null || echo "0")
            local warnings=$(grep -c "warning" lint-output.tmp 2>/dev/null || echo "0")
            TOTAL_ERRORS=$((TOTAL_ERRORS + errors))
            TOTAL_WARNINGS=$((TOTAL_WARNINGS + warnings))
            log_info "백엔드 에러: $errors, 워닝: $warnings"
        fi
    fi

    # TypeScript 타입 체크
    log_info "TypeScript 타입 체크 실행 중..."
    if npm run type-check; then
        log_success "백엔드 타입 체크 통과"
    else
        log_warning "백엔드 타입 체크 실패"
        BACKEND_STATUS=1
    fi

    # 임시 파일 정리
    rm -f lint-output.tmp

    cd ..
    return $BACKEND_STATUS
}

# 종합 보고서 생성 함수
generate_report() {
    log_section "Lint 검증 최종 보고서"

    local end_time=$(date +%s)
    local duration=$((end_time - START_TIME))

    echo ""
    echo "📊 검사 결과 요약"
    echo "=================="
    echo "프론트엔드: $([ $FRONTEND_STATUS -eq 0 ] && echo "✅ 통과" || echo "❌ 실패")"
    echo "백엔드:     $([ $BACKEND_STATUS -eq 0 ] && echo "✅ 통과" || echo "❌ 실패")"
    echo ""
    echo "총 에러:   $TOTAL_ERRORS"
    echo "총 워닝:   $TOTAL_WARNINGS"
    echo "소요 시간: ${duration}초"
    echo "완료 시간: $(date)"
    echo ""

    # 상세 가이드 제공
    if [ $FRONTEND_STATUS -ne 0 ] || [ $BACKEND_STATUS -ne 0 ]; then
        echo "🔧 문제 해결 가이드"
        echo "==================="

        if [ $FRONTEND_STATUS -ne 0 ]; then
            echo "프론트엔드 문제:"
            echo "  1. cd frontend && npm run lint:fix  # 자동 수정 시도"
            echo "  2. 수동 수정 후 npm run lint 재실행"
            echo "  3. eslint.config.js 규칙 검토"
        fi

        if [ $BACKEND_STATUS -ne 0 ]; then
            echo "백엔드 문제:"
            echo "  1. cd backend && npm run lint:fix   # 자동 수정 시도"
            echo "  2. src/utils/config.ts ignores 설정 확인"
            echo "  3. TypeScript strict 모드 호환성 검토"
        fi

        echo ""
        echo "📚 자세한 정보는 LINT_STATUS.md 참조"
    else
        log_success "모든 lint 검사가 성공적으로 완료되었습니다! 🎉"
    fi
}

# 사용법 출력
show_usage() {
    echo "사용법: $0 [옵션]"
    echo ""
    echo "옵션:"
    echo "  --frontend-only    프론트엔드만 검사"
    echo "  --backend-only     백엔드만 검사"
    echo "  --fix              자동 수정 시도"
    echo "  --help            이 도움말 출력"
    echo ""
    echo "예시:"
    echo "  $0                 # 전체 검사"
    echo "  $0 --frontend-only # 프론트엔드만"
    echo "  $0 --fix          # 자동 수정 포함"
}

# 자동 수정 함수
auto_fix() {
    log_section "자동 수정 시도"

    if [ "$CHECK_TARGET" != "backend-only" ]; then
        log_info "프론트엔드 자동 수정..."
        cd frontend && npm run lint:fix && cd ..
    fi

    if [ "$CHECK_TARGET" != "frontend-only" ]; then
        log_info "백엔드 자동 수정..."
        cd backend && npm run lint:fix && cd ..
    fi
}

# 명령행 인수 처리
CHECK_TARGET="both"
AUTO_FIX=false

while [[ $# -gt 0 ]]; do
    case $1 in
        --frontend-only)
            CHECK_TARGET="frontend-only"
            shift
            ;;
        --backend-only)
            CHECK_TARGET="backend-only"
            shift
            ;;
        --fix)
            AUTO_FIX=true
            shift
            ;;
        --help)
            show_usage
            exit 0
            ;;
        *)
            log_error "알 수 없는 옵션: $1"
            show_usage
            exit 1
            ;;
    esac
done

# 자동 수정 실행
if [ "$AUTO_FIX" = true ]; then
    auto_fix
fi

# 메인 실행 로직
case $CHECK_TARGET in
    "frontend-only")
        check_frontend
        ;;
    "backend-only")
        check_backend
        ;;
    "both"|*)
        check_frontend
        check_backend
        ;;
esac

# 보고서 생성
generate_report

# 최종 종료 코드 결정
FINAL_STATUS=0
if [ $FRONTEND_STATUS -ne 0 ] || [ $BACKEND_STATUS -ne 0 ]; then
    FINAL_STATUS=1
fi

exit $FINAL_STATUS