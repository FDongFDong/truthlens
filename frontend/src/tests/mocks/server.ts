/**
 * TruthLens MSW 서버 설정
 *
 * 의도: 테스트 환경에서의 API 모킹 서버 설정
 * 전제: Node.js 환경에서 실행되는 테스트용 MSW 서버
 * 특징: 실제 백엔드와 MSW 간 전환 가능
 */

import { setupServer } from 'msw/node';
import { handlers } from './handlers';

// MSW 서버 설정
export const server = setupServer(...handlers);

// 테스트별 커스텀 설정을 위한 유틸리티
export const configureServer = (customHandlers: any[] = []) => {
  server.use(...customHandlers);
};

// 서버 상태 관리
export const resetServer = () => {
  server.resetHandlers();
};

export const closeServer = () => {
  server.close();
};