#!/bin/bash

# TruthLens 개발 환경 시작 스크립트
# - 백엔드 서버 (포트 8000)
# - 프론트엔드 개발 서버 (포트 3010)
# - npm/pnpm 패키지 매니저 자동 감지

set -e

echo "🚀 TruthLens 애플리케이션 시작 중..."
echo "📦 포트: 프론트엔드(3010), 백엔드(8000)"

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 패키지 매니저 감지
detect_package_manager() {
    if [ -f "pnpm-lock.yaml" ] && command -v pnpm >/dev/null 2>&1; then
        echo "pnpm"
    elif [ -f "package-lock.json" ] && command -v npm >/dev/null 2>&1; then
        echo "npm"
    elif command -v pnpm >/dev/null 2>&1; then
        echo "pnpm"
    elif command -v npm >/dev/null 2>&1; then
        echo "npm"
    else
        echo ""
    fi
}

# 함수: 에러 처리
handle_error() {
    echo -e "${RED}❌ 에러 발생: $1${NC}"
    echo "🛑 모든 프로세스를 종료합니다..."
    kill_all_processes
    exit 1
}

# 함수: 모든 프로세스 종료
kill_all_processes() {
    echo -e "${YELLOW}🔄 프로세스 정리 중...${NC}"

    # 포트 기반 프로세스 종료
    for port in 3010 8000; do
        pid=$(lsof -ti:$port 2>/dev/null || true)
        if [ ! -z "$pid" ]; then
            echo "포트 $port 프로세스 종료: $pid"
            kill -9 $pid 2>/dev/null || true
        fi
    done

    # 백그라운드 작업 종료
    jobs -p | xargs -r kill 2>/dev/null || true
}

# 함수: 종료 신호 처리
cleanup() {
    echo -e "\n${YELLOW}📱 종료 신호 감지됨${NC}"
    kill_all_processes
    exit 0
}

# 신호 핸들러 설정
trap cleanup SIGINT SIGTERM

# 함수: 포트 체크
check_port() {
    local port=$1
    local service=$2

    if lsof -Pi :$port -sTCP:LISTEN -t >/dev/null 2>&1; then
        echo -e "${RED}❌ 포트 $port ($service)가 이미 사용 중입니다${NC}"
        echo "🔍 해당 포트를 사용하는 프로세스:"
        lsof -i :$port
        read -p "🤔 기존 프로세스를 종료하시겠습니까? (y/N): " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            echo "🔄 포트 $port 프로세스 종료 중..."
            lsof -ti:$port | xargs kill -9
            sleep 2
        else
            echo "❌ 프로세스 시작을 취소합니다"
            exit 1
        fi
    fi
}

# 함수: 서비스 상태 체크
wait_for_service() {
    local url=$1
    local service=$2
    local max_attempts=30
    local attempt=1

    echo -e "${BLUE}⏳ $service 시작 대기 중...${NC}"

    while [ $attempt -le $max_attempts ]; do
        if curl -s -f "$url" >/dev/null 2>&1; then
            echo -e "${GREEN}✅ $service 준비 완료!${NC}"
            return 0
        fi

        echo -n "."
        sleep 2
        attempt=$((attempt + 1))
    done

    echo -e "\n${RED}❌ $service 시작 실패 (타임아웃)${NC}"
    return 1
}

echo -e "${BLUE}📋 시작 전 환경 점검...${NC}"

# 패키지 매니저 감지
PKG_MANAGER=$(detect_package_manager)
if [ -z "$PKG_MANAGER" ]; then
    handle_error "npm 또는 pnpm이 설치되지 않았습니다"
fi

echo -e "${GREEN}📦 패키지 매니저: $PKG_MANAGER${NC}"

# Node.js 확인
if ! node --version >/dev/null 2>&1; then
    handle_error "Node.js가 설치되지 않았습니다"
fi

# 포트 사용 여부 확인
check_port 3010 "프론트엔드"
check_port 8000 "백엔드"

echo -e "${GREEN}✅ 환경 점검 완료${NC}"

# 의존성 설치 확인
echo -e "${BLUE}📦 의존성 확인 중...${NC}"

if [ ! -d "frontend/node_modules" ]; then
    echo "🔄 프론트엔드 의존성 설치 중..."
    cd frontend && $PKG_MANAGER install && cd ..
fi

if [ ! -d "backend/node_modules" ]; then
    echo "🔄 백엔드 의존성 설치 중..."
    cd backend && $PKG_MANAGER install && cd ..
fi

echo -e "${GREEN}✅ 의존성 확인 완료${NC}"

# 1. 백엔드 시작
echo -e "${BLUE}⚙️  백엔드 서버 시작 중... (포트: 8000)${NC}"
cd backend
$PKG_MANAGER run dev > ../backend.log 2>&1 &
BACKEND_PID=$!
cd ..

# 2. 프론트엔드 시작
echo -e "${BLUE}🎨 프론트엔드 서버 시작 중... (포트: 3010)${NC}"
cd frontend
$PKG_MANAGER run dev > ../frontend.log 2>&1 &
FRONTEND_PID=$!
cd ..

# 서비스 대기
echo -e "${BLUE}⏳ 서비스 시작 대기 중...${NC}"

# 백엔드 대기
if ! wait_for_service "http://localhost:8000/health" "백엔드"; then
    handle_error "백엔드 시작 실패"
fi

# 프론트엔드 대기
if ! wait_for_service "http://localhost:3010" "프론트엔드"; then
    handle_error "프론트엔드 시작 실패"
fi

# 성공 메시지
echo -e "\n${GREEN}🎉 TruthLens 애플리케이션이 성공적으로 시작되었습니다!${NC}"
echo -e "${GREEN}======================================${NC}"
echo -e "${GREEN}🌐 프론트엔드: http://localhost:3010${NC}"
echo -e "${GREEN}⚙️  백엔드 API: http://localhost:8000${NC}"
echo -e "${GREEN}📊 헬스체크: http://localhost:8000/health${NC}"
echo -e "${GREEN}======================================${NC}"

echo -e "\n${BLUE}📝 로그 모니터링:${NC}"
echo -e "  • 백엔드 로그: tail -f backend.log"
echo -e "  • 프론트엔드 로그: tail -f frontend.log"

echo -e "\n${YELLOW}🛑 종료하려면 Ctrl+C를 누르세요${NC}"

# 무한 대기 (로그 출력)
while true; do
    # 프로세스 상태 확인
    if ! kill -0 $BACKEND_PID 2>/dev/null; then
        handle_error "백엔드 프로세스가 종료되었습니다"
    fi

    if ! kill -0 $FRONTEND_PID 2>/dev/null; then
        handle_error "프론트엔드 프로세스가 종료되었습니다"
    fi

    sleep 5
done