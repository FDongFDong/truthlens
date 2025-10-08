# TruthLens 외부 접속 가이드

TruthLens 프로젝트를 외부에서 접속 가능하게 만드는 3가지 방법을 제공합니다.

## 📋 목차
- [방법 1: ngrok 직접 사용 (가장 빠름)](#방법-1-ngrok-직접-사용)
- [방법 2: 통합 스크립트 (권장)](#방법-2-통합-스크립트-권장)
- [방법 3: nginx + ngrok (프로덕션 테스트)](#방법-3-nginx--ngrok)

---

## 방법 1: ngrok 직접 사용

### 🚀 가장 빠른 방법

```bash
# 1. 로컬 서버 시작
./start-all.sh

# 2. 별도 터미널에서 ngrok 실행 (프론트엔드)
ngrok http 3010
```

### 📊 결과
- **외부 URL**: `https://xxxx-xx-xx-xx-xx.ngrok-free.app` (ngrok이 자동 생성)
- **로컬 URL**: `http://localhost:3010`

### ⚠️ 주의사항
- 백엔드는 여전히 localhost:8000을 사용
- 프론트엔드에서 API 호출 시 CORS 이슈 가능
- **Vite 호스트 차단 해결됨**: vite.config.ts에서 모든 ngrok URL 자동 허용

---

## 방법 2: 통합 스크립트 (권장)

### 🎯 완전 자동화된 외부 접속 환경

```bash
./start-all-external.sh
```

### ✨ 기능
- ✅ 로컬 서버 자동 시작 (프론트엔드 + 백엔드)
- ✅ ngrok 터널 자동 생성 (프론트엔드 + 백엔드)
- ✅ 외부 URL 자동 추출 및 표시
- ✅ HTTPS 자동 적용
- ✅ CORS 자동 처리

### 📊 결과 예시
```
════════════════════════════════════════════════
🎉 TruthLens 외부 접속 환경이 준비되었습니다!
════════════════════════════════════════════════

🌍 외부 접속 URL (HTTPS 자동 적용):
   프론트엔드: https://xxxx-frontend.ngrok-free.app
   백엔드 API: https://yyyy-backend.ngrok-free.app

🏠 로컬 URL:
   프론트엔드: http://localhost:3010
   백엔드 API: http://localhost:8000

📊 ngrok 대시보드: http://127.0.0.1:4040
════════════════════════════════════════════════
```

### 💡 장점
- 프론트엔드와 백엔드 모두 외부 공개
- ngrok 대시보드에서 실시간 요청 모니터링
- 자동 HTTPS 적용으로 보안 강화
- 종료 시 모든 프로세스 자동 정리

### 📝 로그 확인
```bash
# 백엔드 로그
tail -f backend.log

# 프론트엔드 로그
tail -f frontend.log

# ngrok 로그
tail -f ngrok-frontend.log
tail -f ngrok-backend.log
```

---

## 방법 3: nginx + ngrok

### 🏢 프로덕션 환경 테스트용

단일 포트(8080)로 프론트엔드와 백엔드를 통합하여 제공합니다.

```bash
# 1. nginx 리버스 프록시 환경 시작
./start-with-nginx.sh

# 2. 별도 터미널에서 ngrok 실행
ngrok http 8080
```

### 📊 결과
- **외부 URL**: `https://xxxx.ngrok-free.app`
- **프론트엔드**: `https://xxxx.ngrok-free.app/`
- **백엔드 API**: `https://xxxx.ngrok-free.app/api`
- **헬스체크**: `https://xxxx.ngrok-free.app/health`

### 💡 장점
- ✅ 단일 URL로 프론트/백엔드 통합
- ✅ CORS 문제 완전 해결
- ✅ 프로덕션 환경과 유사한 구조
- ✅ 경로 기반 라우팅 (`/` → 프론트, `/api` → 백엔드)

### 📝 nginx 로그 확인
```bash
# 접속 로그
tail -f /opt/homebrew/var/log/nginx/truthlens-access.log

# 에러 로그
tail -f /opt/homebrew/var/log/nginx/truthlens-error.log
```

---

## 🔧 문제 해결

### ngrok 설치
```bash
brew install ngrok
```

### nginx 설치
```bash
brew install nginx
```

### 포트 충돌 해결
```bash
# 포트 사용 중인 프로세스 확인
lsof -i :3010
lsof -i :8000
lsof -i :8080

# 프로세스 강제 종료
kill -9 <PID>
```

### Vite 호스트 차단 오류 해결
```
Blocked request. This host ("xxxx.ngrok-free.app") is not allowed.
```

**원인**: Vite 5.x는 보안상 알 수 없는 호스트의 요청을 차단합니다. `allowedHosts` 옵션이 제대로 작동하지 않습니다.

**✅ 해결 완료**: 이중 방어 시스템 구축
- **nginx 방식**: Host 헤더를 localhost:3010으로 재작성 (기본)
- **Vite 플러그인**: ngrok 호스트 자동 감지 및 재작성 (백업)

**구현된 해결책**:

**방법 1: nginx Host 헤더 재작성** (nginx-proxy.conf)
```nginx
location / {
    proxy_pass http://frontend;
    # ngrok URL을 localhost로 변환하여 Vite 호스트 체크 우회
    proxy_set_header Host localhost:3010;
}
```

**방법 2: Vite 플러그인 백업** (frontend/vite.config.ts) - 이미 적용됨
```typescript
{
  name: 'ngrok-host-override',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const host = req.headers.host || '';
      if (host.includes('ngrok')) {
        req.headers.host = 'localhost:3010';
      }
      next();
    });
  }
}
```

**⚠️ 중요 - 기존 설명 삭제**:
```typescript
// frontend/vite.config.ts
export default defineConfig({
  server: {
    allowedHosts: 'all', // 개발 환경: 모든 호스트 허용
    // 또는 특정 패턴만 허용
    // allowedHosts: ['.ngrok-free.app', '.ngrok.app']
  }
})
```

**작동 원리**:
```
브라우저 → ngrok (xxxx.ngrok-free.app)
         ↓
      nginx (Host: localhost:3010으로 재작성)
         ↓
      Vite (정상 요청으로 인식 ✅)
```

**⚠️ 주의**: Vite 5.x에서 `allowedHosts: 'all'` 옵션은 작동하지 않습니다.

### ngrok 무료 플랜 제한사항
- **터널 URL 변경**: ngrok 재시작할 때마다 URL 변경 (세션 기반)
- **동시 터널**: 최대 1개 (유료: 무제한)
- **대역폭**: 제한 있음
- **세션 시간**: 제한 없음 (단, URL은 재시작 시 변경)

### ngrok 유료 플랜 장점
- 고정 도메인 사용 가능
- 동시 터널 무제한
- 대역폭 제한 없음

---

## 📖 추가 정보

### ngrok 대시보드 사용법
- **URL**: http://127.0.0.1:4040
- **기능**: 실시간 HTTP 요청/응답 모니터링

### 보안 권장사항
- 개발/테스트 용도로만 사용
- 프로덕션 배포 시 적절한 인증 추가
- 민감한 데이터는 환경변수로 관리

### 성능 최적화
- nginx 리버스 프록시 사용 시 gzip 압축 자동 적용
- 정적 파일 캐싱 활성화
- WebSocket 지원 (Vite HMR)

---

## 🤝 기여하기

개선 사항이나 버그를 발견하면 이슈를 등록해주세요!

---

## 📄 라이선스

이 프로젝트는 MIT 라이선스를 따릅니다.