@echo off
setlocal enabledelayedexpansion

REM TruthLens 통합 시작 스크립트 (Windows)
REM Docker, 백엔드, 프론트엔드를 동시에 시작합니다

echo 🚀 TruthLens 애플리케이션 시작 중...
echo 📦 포트: 프론트엔드(3010), 백엔드(8000)

REM 에러 처리
if not defined PROCESSOR_ARCHITECTURE goto :error

REM Docker 확인
docker --version >nul 2>&1
if errorlevel 1 goto :docker_error

docker info >nul 2>&1
if errorlevel 1 goto :docker_daemon_error

REM Node.js 확인
node --version >nul 2>&1
if errorlevel 1 goto :node_error

REM pnpm 확인
pnpm --version >nul 2>&1
if errorlevel 1 goto :pnpm_error

echo ✅ 환경 점검 완료

REM 의존성 설치 확인
echo 📦 의존성 확인 중...

if not exist "frontend\node_modules" (
    echo 🔄 프론트엔드 의존성 설치 중...
    cd frontend
    pnpm install
    cd ..
)

if not exist "backend\node_modules" (
    echo 🔄 백엔드 의존성 설치 중...
    cd backend
    pnpm install
    cd ..
)

echo ✅ 의존성 확인 완료

REM Docker 컨테이너 시작
echo 🐳 Docker 컨테이너 시작 중...
if exist "docker-compose.yml" (
    docker-compose up -d
    if errorlevel 1 goto :docker_compose_error
    echo ✅ Docker 컨테이너 시작 완료
) else (
    echo ⚠️  docker-compose.yml 파일이 없습니다. Docker 단계 건너뛰기...
)

REM 백엔드 시작
echo ⚙️  백엔드 서버 시작 중... (포트: 8000)
cd backend
start /b pnpm run dev > ..\backend.log 2>&1
cd ..

REM 프론트엔드 시작
echo 🎨 프론트엔드 서버 시작 중... (포트: 3010)
cd frontend
start /b pnpm run dev > ..\frontend.log 2>&1
cd ..

REM 서비스 대기
echo ⏳ 서비스 시작 대기 중...
timeout /t 10 /nobreak >nul

echo.
echo 🎉 TruthLens 애플리케이션이 시작되었습니다!
echo ======================================
echo 🌐 프론트엔드: http://localhost:3010
echo ⚙️  백엔드 API: http://localhost:8000
echo 📊 헬스체크: http://localhost:8000/health
echo ======================================
echo.
echo 📝 로그 파일:
echo   • 백엔드 로그: backend.log
echo   • 프론트엔드 로그: frontend.log
echo.
echo 🛑 종료하려면 Ctrl+C를 누르세요
echo.

pause
goto :end

:error
echo ❌ 시스템 오류가 발생했습니다
goto :end

:docker_error
echo ❌ Docker가 설치되지 않았습니다
goto :end

:docker_daemon_error
echo ❌ Docker 데몬이 실행되지 않았습니다
goto :end

:node_error
echo ❌ Node.js가 설치되지 않았습니다
goto :end

:pnpm_error
echo ❌ pnpm이 설치되지 않았습니다
goto :end

:docker_compose_error
echo ❌ Docker 컨테이너 시작 실패
goto :end

:end
endlocal