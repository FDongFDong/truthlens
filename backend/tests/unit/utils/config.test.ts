/**
 * 설정 유틸리티 단위 테스트
 * 환경 변수 검증 및 설정 값 테스트
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

describe('Config Utility', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    // 테스트를 위한 환경 변수 초기화
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    // 원본 환경 변수 복원
    process.env = originalEnv;
  });

  describe('환경 변수 검증', () => {
    it('기본 설정값으로 올바르게 초기화되어야 한다', async () => {
      // Given: 최소한의 환경 변수만 설정
      process.env['NODE_ENV'] = 'test';

      // When: 설정을 다시 로드
      const { config } = await import('@/utils/config');

      // Then: 기본값들이 올바르게 설정되어야 함
      expect(config.nodeEnv).toBe('test');
      expect(config.port).toBe(3001);
      expect(config.host).toBe('localhost');
      expect(config.logLevel).toBe('silent');
      expect(config.apiVersion).toBe('1.0.0');
    });

    it('커스텀 환경 변수를 올바르게 파싱해야 한다', async () => {
      // Given: 커스텀 환경 변수 설정
      process.env['NODE_ENV'] = 'production';
      process.env['PORT'] = '8080';
      process.env['HOST'] = '0.0.0.0';
      process.env['LOG_LEVEL'] = 'warn';
      process.env['JWT_SECRET'] = 'super-secret-key-with-more-than-32-chars';
      process.env['ALLOWED_ORIGINS'] =
        'https://example.com,https://app.example.com';

      // When: 설정을 다시 로드
      const { config } = await import('@/utils/config');

      // Then: 커스텀 값들이 올바르게 설정되어야 함
      expect(config.nodeEnv).toBe('production');
      expect(config.port).toBe(8080);
      expect(config.host).toBe('0.0.0.0');
      expect(config.logLevel).toBe('warn');
      expect(config.jwtSecret).toBe('super-secret-key-with-more-than-32-chars');
      expect(config.allowedOrigins).toEqual([
        'https://example.com',
        'https://app.example.com',
      ]);
    });

    it('잘못된 포트 번호에 대해 기본값으로 fallback해야 한다', async () => {
      // Given: 잘못된 포트 번호와 테스트 환경
      process.env['PORT'] = '0';
      process.env['NODE_ENV'] = 'test';

      // When: 설정을 다시 로드
      const { config } = await import('@/utils/config');

      // Then: 테스트 환경에서는 기본값으로 fallback
      expect(config.port).toBe(3001); // 테스트 환경 기본 포트
      expect(config.nodeEnv).toBe('test');
    });

    it('짧은 JWT 시크릿에 대해 기본값으로 fallback해야 한다', async () => {
      // Given: 32자 미만의 JWT 시크릿과 테스트 환경
      process.env['JWT_SECRET'] = 'short-key';
      process.env['NODE_ENV'] = 'test';

      // When: 설정을 다시 로드
      const { config } = await import('@/utils/config');

      // Then: 테스트 환경에서는 기본값으로 fallback
      expect(config.jwtSecret).toBe(
        'test-super-secret-jwt-key-with-more-than-32-characters'
      );
      expect(config.nodeEnv).toBe('test');
    });

    it('CORS 원본 목록을 올바르게 파싱해야 한다', async () => {
      // Given: 여러 원본이 포함된 CORS 설정
      process.env['ALLOWED_ORIGINS'] =
        ' https://example.com , https://app.example.com , http://localhost:3000 ';

      // When: 설정을 다시 로드
      const { config } = await import('@/utils/config');

      // Then: 공백이 제거되고 올바르게 파싱되어야 함
      expect(config.allowedOrigins).toEqual([
        'https://example.com',
        'https://app.example.com',
        'http://localhost:3000',
      ]);
    });
  });

  describe('환경 확인 함수', () => {
    it('개발 환경을 올바르게 식별해야 한다', async () => {
      // Given: 개발 환경 설정
      process.env['NODE_ENV'] = 'development';

      // When: 설정을 다시 로드
      const { isDevelopment, isProduction, isTest } = await import(
        '@/utils/config'
      );

      // Then: 개발 환경으로 식별되어야 함
      expect(isDevelopment()).toBe(true);
      expect(isProduction()).toBe(false);
      expect(isTest()).toBe(false);
    });

    it('프로덕션 환경을 올바르게 식별해야 한다', async () => {
      // Given: 프로덕션 환경 설정
      process.env['NODE_ENV'] = 'production';

      // When: 설정을 다시 로드
      const { isDevelopment, isProduction, isTest } = await import(
        '@/utils/config'
      );

      // Then: 프로덕션 환경으로 식별되어야 함
      expect(isDevelopment()).toBe(false);
      expect(isProduction()).toBe(true);
      expect(isTest()).toBe(false);
    });

    it('테스트 환경을 올바르게 식별해야 한다', async () => {
      // Given: 테스트 환경 설정
      process.env['NODE_ENV'] = 'test';

      // When: 설정을 다시 로드
      const { isDevelopment, isProduction, isTest } = await import(
        '@/utils/config'
      );

      // Then: 테스트 환경으로 식별되어야 함
      expect(isDevelopment()).toBe(false);
      expect(isProduction()).toBe(false);
      expect(isTest()).toBe(true);
    });
  });
});
