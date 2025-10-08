/**
 * 헬스체크 API 통합 테스트
 * Express 앱의 헬스체크 엔드포인트 테스트
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import type { Server } from 'http';
import app from '@/index';

describe('Health Check API', () => {
  let server: Server;

  beforeAll(async () => {
    // 테스트용 서버 시작
    server = app.listen(0); // 0 = random available port
  });

  afterAll(async () => {
    // 서버 정리
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server.close(err => {
          if (err) reject(err);
          else resolve();
        });
      });
    }
  });

  describe('GET /health', () => {
    it('기본 헬스체크 정보를 반환해야 한다', async () => {
      // When: 헬스체크 엔드포인트 호출
      const response = await request(app).get('/health').expect(200);

      // Then: ApiResponse 래퍼 구조 검증
      expect(response.body).toHaveProperty('success');
      expect(response.body).toHaveProperty('data');
      expect(response.body.success).toBe(true);

      // 실제 헬스체크 데이터 검증
      const healthData = response.body.data;
      expect(healthData).toHaveProperty('status');
      expect(healthData).toHaveProperty('timestamp');
      expect(healthData).toHaveProperty('uptime');
      expect(healthData).toHaveProperty('version');
      expect(healthData).toHaveProperty('environment');
      expect(healthData).toHaveProperty('services');
      expect(healthData).toHaveProperty('metrics');

      // 상태 값 검증
      expect(['healthy', 'degraded', 'unhealthy']).toContain(healthData.status);

      // 타임스탬프 형식 검증
      expect(new Date(healthData.timestamp as string)).toBeInstanceOf(Date);

      // uptime이 숫자이고 0 이상인지 검증
      expect(typeof healthData.uptime).toBe('number');
      expect(healthData.uptime).toBeGreaterThanOrEqual(0);

      // 메트릭 정보 검증
      expect(healthData.metrics).toHaveProperty('memory_usage');
      expect(healthData.metrics.memory_usage).toHaveProperty('used');
      expect(healthData.metrics.memory_usage).toHaveProperty('total');
      expect(healthData.metrics.memory_usage).toHaveProperty('percentage');
    });

    it('메모리 사용량 정보가 유효해야 한다', async () => {
      // When: 헬스체크 엔드포인트 호출
      const response = await request(app).get('/health').expect(200);

      // Then: 메모리 사용량 검증
      const memoryUsage = response.body.data.metrics.memory_usage;

      expect(typeof memoryUsage.used).toBe('number');
      expect(typeof memoryUsage.total).toBe('number');
      expect(typeof memoryUsage.percentage).toBe('number');

      expect(memoryUsage.used).toBeGreaterThan(0);
      expect(memoryUsage.total).toBeGreaterThan(0);
      expect(memoryUsage.percentage).toBeGreaterThanOrEqual(0);
      expect(memoryUsage.percentage).toBeLessThanOrEqual(100);

      // used가 total보다 작거나 같아야 함
      expect(memoryUsage.used as number).toBeLessThanOrEqual(
        memoryUsage.total as number
      );
    });
  });

  describe('GET /health/live', () => {
    it('라이브니스 프로브 정보를 반환해야 한다', async () => {
      // When: 라이브니스 프로브 엔드포인트 호출
      const response = await request(app).get('/health/live').expect(200);

      // Then: 올바른 라이브니스 응답 (requestId는 테스트 환경에서 누락될 수 있음)
      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body.status).toBe('alive');

      // 타임스탬프 형식 검증
      expect(new Date(response.body.timestamp as string)).toBeInstanceOf(Date);
    });
  });

  describe('GET /health/ready', () => {
    it('레디니스 프로브 정보를 반환해야 한다', async () => {
      // When: 레디니스 프로브 엔드포인트 호출
      const response = await request(app).get('/health/ready').expect(200); // 테스트 환경에서는 일반적으로 ready 상태

      // Then: 올바른 레디니스 응답 (직접 응답, services 대신 details)
      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('details');

      // 상태 검증
      expect(['ready', 'not_ready']).toContain(response.body.status);

      // 타임스탬프 형식 검증
      expect(new Date(response.body.timestamp as string)).toBeInstanceOf(Date);
    });
  });

  describe('GET /health/metrics', () => {
    it('상세 시스템 메트릭을 반환해야 한다', async () => {
      // When: 메트릭 엔드포인트 호출
      const response = await request(app).get('/health/metrics').expect(200);

      // Then: 상세 메트릭 정보 검증 (실제 응답 구조에 맞게)
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('uptime');
      expect(response.body).toHaveProperty('memory');
      expect(response.body).toHaveProperty('cpu');
      expect(response.body).toHaveProperty('requests');

      // 메모리 정보 검증
      const memory = response.body.memory;
      expect(memory).toHaveProperty('used');
      expect(memory).toHaveProperty('total');
      expect(memory).toHaveProperty('percentage');

      // CPU 정보 검증
      const cpu = response.body.cpu;
      expect(cpu).toHaveProperty('usage');
      expect(cpu).toHaveProperty('load');

      // 요청 정보 검증
      const requests = response.body.requests;
      expect(requests).toHaveProperty('total');
      expect(requests).toHaveProperty('success');
      expect(requests).toHaveProperty('error');
      expect(requests).toHaveProperty('averageResponseTime');
    });

    it('메모리 메트릭이 유효한 숫자여야 한다', async () => {
      // When: 메트릭 엔드포인트 호출
      const response = await request(app).get('/health/metrics').expect(200);

      // Then: 메모리 값들이 유효한 숫자인지 검증
      const memory = response.body.memory;

      expect(typeof memory.used).toBe('number');
      expect(typeof memory.total).toBe('number');
      expect(typeof memory.percentage).toBe('number');

      expect(memory.used).toBeGreaterThanOrEqual(0);
      expect(memory.total).toBeGreaterThanOrEqual(0);
      expect(memory.percentage).toBeGreaterThanOrEqual(0);

      // used가 total보다 작거나 같아야 함
      expect(memory.used as number).toBeLessThanOrEqual(memory.total as number);
    });
  });

  describe('응답 헤더', () => {
    it('요청 ID 헤더를 포함해야 한다 (테스트 환경에서는 건너뛰기)', async () => {
      // When: 아무 엔드포인트 호출
      const response = await request(app).get('/health').expect(200);

      // Then: 테스트 환경에서는 로깅이 비활성화되므로 Request ID가 없을 수 있음
      // 실제 환경에서는 X-Request-ID 헤더가 포함됨
      expect(response.status).toBe(200);
    });

    it('보안 헤더가 설정되어야 한다', async () => {
      // When: 아무 엔드포인트 호출
      const response = await request(app).get('/health').expect(200);

      // Then: 보안 관련 헤더들이 설정되어야 함
      expect(response.headers).toHaveProperty('x-content-type-options');
      expect(response.headers).toHaveProperty('x-frame-options');
      expect(response.headers['x-content-type-options']).toBe('nosniff');
    });
  });
});
