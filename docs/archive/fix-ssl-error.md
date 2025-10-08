# SSL 프로토콜 오류 완전 해결 가이드

## 문제 원인
브라우저가 HSTS(HTTP Strict Transport Security) 설정으로 인해 
자동으로 https://localhost:3010 으로 접속 시도 → HTTP 서버는 응답 불가

## 해결 방법 (순서대로 시도)

### 방법 1: Chrome HSTS 설정 제거 (가장 확실)

1. **Chrome 주소창에 입력:**
   ```
   chrome://net-internals/#hsts
   ```

2. **"Delete domain security policies" 섹션에서:**
   - Domain 입력란에: `localhost` 입력
   - **Delete** 버튼 클릭

3. **확인:**
   - "Query HSTS/PKP domain" 섹션에서
   - Domain: `localhost` 입력
   - **Query** 클릭
   - "Not found" 메시지 확인

4. **Chrome 완전 종료 후 재시작**
   - 모든 Chrome 창 닫기
   - 작업 관리자에서 Chrome 프로세스 확인 종료
   - Chrome 다시 실행

5. **주소창에 직접 입력:**
   ```
   http://localhost:3010
   ```

### 방법 2: Chrome 확장 프로그램 비활성화

1. **시크릿 모드로 테스트:**
   ```
   Ctrl + Shift + N (Windows/Linux)
   Cmd + Shift + N (Mac)
   ```
   
2. **주소창에 입력:**
   ```
   http://localhost:3010
   ```

3. **정상 작동하면 확장 프로그램 문제**
   - chrome://extensions 접속
   - HTTPS Everywhere, Privacy Badger 등 보안 확장 비활성화

### 방법 3: 브라우저 캐시/쿠키 완전 삭제

1. **Chrome 설정:**
   ```
   chrome://settings/clearBrowserData
   ```

2. **선택 항목:**
   - [x] 쿠키 및 기타 사이트 데이터
   - [x] 캐시된 이미지 및 파일
   - 기간: **전체 기간**

3. **데이터 삭제 후 Chrome 재시작**

### 방법 4: 다른 브라우저로 테스트

```bash
# Firefox
firefox http://localhost:3010

# Safari (Mac)
open -a Safari http://localhost:3010
```

### 방법 5: HTTPS 개발 서버 활성화 (최종 수단)

frontend/vite.config.ts 에서 HTTPS 활성화:

```typescript
server: {
  https: true,  // 자체 서명 인증서 사용
  // ... 나머지 설정
}
```

서버 재시작:
```bash
cd frontend
npm run dev
```

브라우저에서 "안전하지 않음" 경고 → "고급" → "계속 진행" 클릭

## 추천 순서
1. ✅ 방법 1 (HSTS 삭제) - 가장 확실
2. ✅ 방법 2 (시크릿 모드) - 빠른 테스트
3. ✅ 방법 3 (캐시 삭제) - 캐시 문제 해결
4. ✅ 방법 4 (다른 브라우저) - 브라우저 문제 확인
5. ✅ 방법 5 (HTTPS 활성화) - 최종 수단
