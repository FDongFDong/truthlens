#!/bin/bash

# TruthLens 외부 접속 가능 환경 시작 스크립트
# - 백엔드 서버 (포트 8000)
# - 프론트엔드 개발 서버 (포트 3010)
# - ngrok 터널 자동 생성 및 외부 URL 제공

set -e

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
MAGENTA='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

echo -e "${MAGENTA}🌐 TruthLens 외부 접속 환경 시작 중...${NC}"
echo -e "${BLUE}💡 Vite allowedHosts 설정 완료 - 모든 ngrok URL 자동 허용${NC}"

# ngrok 설치 확인
if ! command -v ngrok &> /dev/null; then
    echo -e "${RED}❌ ngrok이 설치되어 있지 않습니다${NC}"
    echo -e "${YELLOW}설치 방법: brew install ngrok${NC}"
    exit 1
fi

echo -e "${GREEN}✅ ngrok 확인 완료${NC}"

# 함수: ngrok URL 추출
get_ngrok_url() {
    local max_attempts=10
    local attempt=1

    while [ $attempt -le $max_attempts ]; do
        local url=$(curl -s http://127.0.0.1:4040/api/tunnels 2>/dev/null | grep -o '"public_url":"https://[^"]*"' | head -1 | cut -d'"' -f4)

        if [ ! -z "$url" ]; then
            echo "$url"
            return 0
        fi

        sleep 1
        attempt=$((attempt + 1))
    done

    return 1
}

# 함수: 모든 프로세스 종료
cleanup() {
    echo -e "\n${YELLOW}🛑 모든 프로세스 종료 중...${NC}"

    # ngrok 프로세스 종료
    pkill -f "ngrok http" 2>/dev/null || true

    # start-all.sh가 시작한 프로세스들도 종료
    for port in 3010 8000; do
        pid=$(lsof -ti:$port 2>/dev/null || true)
        if [ ! -z "$pid" ]; then
            kill -9 $pid 2>/dev/null || true
        fi
    done

    # 백그라운드 작업 종료
    jobs -p | xargs -r kill 2>/dev/null || true

    exit 0
}

# 신호 핸들러 설정
trap cleanup SIGINT SIGTERM

# 1. 기본 서버 시작
echo -e "${BLUE}🚀 로컬 서버 시작 중...${NC}"
./start-all.sh > /dev/null 2>&1 &
START_ALL_PID=$!

# 서버 준비 대기
echo -e "${BLUE}⏳ 서버 준비 대기 중...${NC}"
sleep 10

# 서버 상태 확인
if ! curl -s -f http://localhost:8000/health > /dev/null 2>&1; then
    echo -e "${RED}❌ 백엔드 서버 시작 실패${NC}"
    cleanup
fi

if ! curl -s -f http://localhost:3010 > /dev/null 2>&1; then
    echo -e "${RED}❌ 프론트엔드 서버 시작 실패${NC}"
    cleanup
fi

echo -e "${GREEN}✅ 로컬 서버 준비 완료${NC}"

# 2. ngrok 터널 시작 - 프론트엔드
echo -e "${CYAN}🌐 ngrok 터널 생성 중 (프론트엔드)...${NC}"
ngrok http 3010 --log=stdout > ngrok-frontend.log 2>&1 &
NGROK_FRONTEND_PID=$!

# ngrok URL 대기 및 추출
sleep 3
FRONTEND_URL=$(get_ngrok_url)

if [ -z "$FRONTEND_URL" ]; then
    echo -e "${RED}❌ ngrok 터널 생성 실패 (프론트엔드)${NC}"
    echo -e "${YELLOW}로그 확인: cat ngrok-frontend.log${NC}"
    cleanup
fi

echo -e "${GREEN}✅ 프론트엔드 터널 생성 완료${NC}"

# 3. ngrok 터널 시작 - 백엔드 (선택사항)
echo -e "${CYAN}🌐 ngrok 터널 생성 중 (백엔드)...${NC}"
ngrok http 8000 --log=stdout > ngrok-backend.log 2>&1 &
NGROK_BACKEND_PID=$!

sleep 3
BACKEND_URL=$(curl -s http://127.0.0.1:4040/api/tunnels 2>/dev/null | grep -o '"public_url":"https://[^"]*"' | tail -1 | cut -d'"' -f4)

if [ -z "$BACKEND_URL" ]; then
    echo -e "${YELLOW}⚠️  백엔드 터널 생성 선택적 실패 (프론트엔드만 공개됨)${NC}"
    BACKEND_URL="http://localhost:8000"
else
    echo -e "${GREEN}✅ 백엔드 터널 생성 완료${NC}"
fi

# 성공 메시지
echo -e "\n${GREEN}════════════════════════════════════════════════${NC}"
echo -e "${GREEN}🎉 TruthLens 외부 접속 환경이 준비되었습니다!${NC}"
echo -e "${GREEN}════════════════════════════════════════════════${NC}"
echo -e ""
echo -e "${CYAN}🌍 외부 접속 URL (HTTPS 자동 적용):${NC}"
echo -e "${YELLOW}   프론트엔드: ${FRONTEND_URL}${NC}"
echo -e "${YELLOW}   백엔드 API: ${BACKEND_URL}${NC}"
echo -e ""
echo -e "${BLUE}🏠 로컬 URL:${NC}"
echo -e "   프론트엔드: http://localhost:3010"
echo -e "   백엔드 API: http://localhost:8000"
echo -e "   헬스체크: http://localhost:8000/health"
echo -e ""
echo -e "${MAGENTA}📊 ngrok 대시보드: http://127.0.0.1:4040${NC}"
echo -e "${GREEN}════════════════════════════════════════════════${NC}"

echo -e "\n${BLUE}📝 로그 모니터링:${NC}"
echo -e "  • 백엔드 로그: tail -f backend.log"
echo -e "  • 프론트엔드 로그: tail -f frontend.log"
echo -e "  • ngrok 프론트엔드: tail -f ngrok-frontend.log"
echo -e "  • ngrok 백엔드: tail -f ngrok-backend.log"

echo -e "\n${YELLOW}💡 팁:${NC}"
echo -e "  • 외부 URL은 ngrok 재시작 시마다 변경됩니다 (세션 기반)"
echo -e "  • ngrok 대시보드에서 실시간 요청을 확인할 수 있습니다"
echo -e "  • CORS는 자동으로 처리되며 HTTPS가 기본 적용됩니다"
echo -e "  • Vite 호스트 차단 문제는 해결되었습니다 (allowedHosts: 'all')"

echo -e "\n${YELLOW}🛑 종료하려면 Ctrl+C를 누르세요${NC}"

# 무한 대기 (프로세스 상태 모니터링)
while true; do
    # 프로세스 상태 확인
    if ! kill -0 $START_ALL_PID 2>/dev/null; then
        echo -e "${RED}❌ 로컬 서버가 종료되었습니다${NC}"
        cleanup
    fi

    if ! kill -0 $NGROK_FRONTEND_PID 2>/dev/null; then
        echo -e "${RED}❌ ngrok 프론트엔드 터널이 종료되었습니다${NC}"
        cleanup
    fi

    sleep 5
done