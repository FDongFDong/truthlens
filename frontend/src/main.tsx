/**
 * TruthLens 프론트엔드 에플리케이션 진입점
 * 
 * 의도: React 18과 Strict Mode를 사용한 안전한 앱 초기화
 * 전제: DOM에 'root' ID를 가진 엘리먼트 존재
 * 한계: Strict Mode로 인한 이중 렌더링 및 경고 발생 가능
 * 대안: 개발 시 Strict Mode 비활성화 가능
 */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './app/styles/globals.css';
import { App } from './app/App';

// DOM 루트 엘리먼트 검증
const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('루트 엘리먼트를 찾을 수 없습니다. index.html에 <div id="root"></div>가 있는지 확인해주세요.');
}

// React 18 루트 렌더링
const root = createRoot(rootElement);

root.render(
  <StrictMode>
    <App />
  </StrictMode>
);