#!/bin/bash

# TruthLens ngrok-only 스크립트
# nginx 리버스 프록시를 통해 단일 포트로 서비스

set -e

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
MAGENTA='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

echo -e "${MAGENTA}🌐 TruthLens ngrok 환경 시작 중...${NC}"
echo -e "${BLUE}💡 Vite 호스트 체크 우회: nginx 리버스 프록시 사용${NC}"

# 필수 도구 확인
if ! command -v nginx &> /dev/null; then
    echo -e "${RED}❌ nginx가 설치되어 있지 않습니다${NC}"
    echo -e "${YELLOW}설치 방법: brew install nginx${NC}"
    exit 1
fi

if ! command -v ngrok &> /dev/null; then
    echo -e "${RED}❌ ngrok이 설치되어 있지 않습니다${NC}"
    echo -e "${YELLOW}설치 방법: brew install ngrok${NC}"
    exit 1
fi

echo -e "${GREEN}✅ 필수 도구 확인 완료${NC}"

# 함수: 모든 프로세스 종료
cleanup() {
    echo -e "\n${YELLOW}🛑 모든 프로세스 종료 중...${NC}"

    # ngrok 종료
    pkill -f "ngrok http" 2>/dev/null || true

    # nginx 종료
    nginx -s stop 2>/dev/null || true

    # 포트 기반 프로세스 종료
    for port in 3010 8000 8080; do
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

# 1. 로컬 서버 시작
echo -e "${BLUE}🚀 로컬 서버 시작 중...${NC}"
./start-all.sh > /dev/null 2>&1 &
START_ALL_PID=$!

# 서버 준비 대기
echo -e "${BLUE}⏳ 서버 준비 대기 중 (10초)...${NC}"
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

# 2. nginx 시작
echo -e "${CYAN}🔧 nginx 리버스 프록시 시작 중...${NC}"

# nginx 설정 테스트
if ! nginx -t -c "$(pwd)/nginx-proxy.conf" 2>&1 | grep -q "successful"; then
    echo -e "${RED}❌ nginx 설정 파일 오류${NC}"
    nginx -t -c "$(pwd)/nginx-proxy.conf"
    cleanup
fi

# 기존 nginx 프로세스 종료 (sudo 제거)
pkill -f "nginx: master process" 2>/dev/null || true
sleep 1

# nginx 시작
nginx -c "$(pwd)/nginx-proxy.conf"

sleep 2

# nginx 상태 확인
if ! curl -s -f http://localhost:8080/health > /dev/null 2>&1; then
    echo -e "${RED}❌ nginx 프록시 시작 실패${NC}"
    echo -e "${YELLOW}nginx 로그 확인:${NC}"
    tail -20 /opt/homebrew/var/log/nginx/truthlens-error.log 2>/dev/null || echo "로그 파일 없음"
    cleanup
fi

echo -e "${GREEN}✅ nginx 프록시 준비 완료${NC}"

# 3. ngrok 시작
echo -e "${CYAN}🌐 ngrok 터널 생성 중...${NC}"
ngrok http 8080 --log=stdout > ngrok.log 2>&1 &
NGROK_PID=$!

# ngrok URL 대기 및 추출
sleep 3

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

EXTERNAL_URL=$(get_ngrok_url)

if [ -z "$EXTERNAL_URL" ]; then
    echo -e "${RED}❌ ngrok 터널 생성 실패${NC}"
    echo -e "${YELLOW}로그 확인: cat ngrok.log${NC}"
    cleanup
fi

echo -e "${GREEN}✅ ngrok 터널 생성 완료${NC}"

# 성공 메시지
echo -e "\n${GREEN}════════════════════════════════════════════════${NC}"
echo -e "${GREEN}🎉 TruthLens 외부 접속 환경이 준비되었습니다!${NC}"
echo -e "${GREEN}════════════════════════════════════════════════${NC}"
echo -e ""
echo -e "${CYAN}🌍 외부 접속 URL (HTTPS 자동 적용):${NC}"
echo -e "${YELLOW}   ${EXTERNAL_URL}${NC}"
echo -e "${YELLOW}   ${EXTERNAL_URL}/api/v1/health${NC}"
echo -e ""
echo -e "${BLUE}🏠 로컬 URL:${NC}"
echo -e "   통합 포트: http://localhost:8080"
echo -e "   프론트엔드: http://localhost:3010"
echo -e "   백엔드 API: http://localhost:8000"
echo -e ""
echo -e "${MAGENTA}📊 ngrok 대시보드: http://127.0.0.1:4040${NC}"
echo -e "${GREEN}════════════════════════════════════════════════${NC}"

echo -e "\n${BLUE}📝 로그 모니터링:${NC}"
echo -e "  • 백엔드 로그: tail -f backend.log"
echo -e "  • 프론트엔드 로그: tail -f frontend.log"
echo -e "  • nginx 접속 로그: tail -f /opt/homebrew/var/log/nginx/truthlens-access.log"
echo -e "  • nginx 에러 로그: tail -f /opt/homebrew/var/log/nginx/truthlens-error.log"
echo -e "  • ngrok 로그: tail -f ngrok.log"

echo -e "\n${YELLOW}💡 해결 방법:${NC}"
echo -e "  • Vite 호스트 체크 문제를 nginx 리버스 프록시로 우회"
echo -e "  • 단일 URL로 프론트엔드와 백엔드 통합 접근"
echo -e "  • CORS 문제 없음, HTTPS 자동 적용"

echo -e "\n${YELLOW}🛑 종료하려면 Ctrl+C를 누르세요${NC}"

# 무한 대기 (프로세스 상태 모니터링)
while true; do
    # 프로세스 상태 확인
    if ! kill -0 $START_ALL_PID 2>/dev/null; then
        echo -e "${RED}❌ 로컬 서버가 종료되었습니다${NC}"
        cleanup
    fi

    # nginx 프로세스 확인 (마스터 프로세스 또는 worker 프로세스)
    if ! pgrep nginx > /dev/null; then
        echo -e "${RED}❌ nginx가 종료되었습니다${NC}"
        cleanup
    fi

    if ! kill -0 $NGROK_PID 2>/dev/null; then
        echo -e "${RED}❌ ngrok이 종료되었습니다${NC}"
        cleanup
    fi

    sleep 5
done