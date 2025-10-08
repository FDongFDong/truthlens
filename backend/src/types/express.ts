/**
 * Express.js 타입 확장 모듈
 * Request 인터페이스에 프로젝트별 추가 속성 정의
 * ES Module 호환성을 위한 TypeScript 파일
 */

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /**
       * 요청 ID - 각 HTTP 요청을 고유하게 식별
       */
      requestId: string;

      /**
       * 요청 시작 시간 (밀리초 타임스탬프)
       * 성능 모니터링에 사용
       */
      startTime: number;

      /**
       * 세션 ID (선택적)
       * 사용자 세션 추적에 사용
       */
      sessionId?: string;

      /**
       * 인증된 사용자 정보 (선택적)
       * 인증 미들웨어에서 설정
       */
      user?: {
        id: string;
        email?: string;
        roles?: string[];
        [key: string]: unknown;
      };

      /**
       * Express route 정보 (선택적)
       * 라우팅 정보에 접근하기 위해 사용
       */
      route?: {
        path?: string;
        methods?: Record<string, boolean>;
        [key: string]: unknown;
      };
    }

    interface Response {
      /**
       * 응답 본문의 크기 (바이트)
       * 성능 모니터링에 사용
       */
      responseSize?: number;
    }
  }
}

/**
 * ES Module 호환성을 위한 export
 * TypeScript가 이 파일을 모듈로 인식하도록 함
 */
export {};
