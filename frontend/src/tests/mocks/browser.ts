/**
 * TruthLens MSW 브라우저 설정
 *
 * 의도: 브라우저 환경(개발 서버)에서의 API 모킹
 * 전제: 개발 중 백엔드 없이도 프론트엔드 개발 가능
 * 특징: 개발 모드에서 선택적 활성화
 */

import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';

// MSW 워커 설정
export const worker = setupWorker(...handlers);

// 개발 환경에서 MSW 활성화
export const enableMocking = async () => {
  if (process.env.NODE_ENV === 'development') {
    return worker.start({
      onUnhandledRequest: 'bypass',
      serviceWorker: {
        url: '/mockServiceWorker.js'
      }
    });
  }
  return Promise.resolve();
};

// MSW 비활성화
export const disableMocking = () => {
  if (worker) {
    worker.stop();
  }
};