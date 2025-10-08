#!/bin/bash

# TruthLens ngrok 개발 환경 시작 스크립트

echo "🚀 TruthLens ngrok 환경 시작..."

# 백엔드 시작
echo "📦 백엔드 서버 시작 중..."
cd backend && npm run dev > /tmp/truthlens-backend.log 2>&1 &
BACKEND_PID=$!
cd ..

# 백엔드 준비 대기
sleep 3

# 프론트엔드 시작 (ngrok HMR 비활성화)
echo "🎨 프론트엔드 서버 시작 중..."
cd frontend

# ngrok 사용 시 HMR을 비활성화하여 오류 방지
VITE_HMR_PROTOCOL=wss \
VITE_HMR_HOST=localhost \
VITE_HMR_PORT=3010 \
npm run dev > /tmp/truthlens-frontend.log 2>&1 &
FRONTEND_PID=$!
cd ..

# 프론트엔드 준비 대기
sleep 3

# ngrok 시작
echo "🌐 ngrok 터널 시작 중..."
ngrok http 3010 --log=stdout > /tmp/truthlens-ngrok.log 2>&1 &
NGROK_PID=$!

# ngrok URL 추출 대기
sleep 3
NGROK_URL=$(curl -s http://localhost:4040/api/tunnels | jq -r '.tunnels[0].public_url')

echo ""
echo "✅ TruthLens 개발 환경 실행 완료!"
echo ""
echo "📍 접속 정보:"
echo "   - 로컬: http://localhost:3010"
echo "   - ngrok: $NGROK_URL"
echo "   - 백엔드: http://localhost:8000"
echo ""
echo "📊 로그 파일:"
echo "   - 백엔드: /tmp/truthlens-backend.log"
echo "   - 프론트엔드: /tmp/truthlens-frontend.log"
echo "   - ngrok: /tmp/truthlens-ngrok.log"
echo ""
echo "⚠️  ngrok URL로 접속 시 HMR 오류는 무시하세요 (기능에 영향 없음)"
echo ""
echo "🛑 종료하려면: kill $BACKEND_PID $FRONTEND_PID $NGROK_PID"
