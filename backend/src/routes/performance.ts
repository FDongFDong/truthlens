/**
 * 성능 모니터링 라우트
 * 성능 메트릭, SLA 상태, 대시보드 데이터 API
 */

import { Router } from 'express';
import {
  getPerformanceStats,
  getSystemStatus,
  getSLABreaches,
  getDashboardData,
  updateSLAConfig,
  getHistoricalData,
} from '../middleware/performanceMonitoring.js';

const router = Router();

/**
 * @route GET /performance/stats
 * @description 성능 통계 조회
 * @param {string} window - 시간 윈도우 (1m, 5m, 1h, 1d)
 */
router.get('/stats', getPerformanceStats);

/**
 * @route GET /performance/status
 * @description 시스템 상태 조회
 */
router.get('/status', getSystemStatus);

/**
 * @route GET /performance/sla-breaches
 * @description SLA 위반 현황 조회
 */
router.get('/sla-breaches', getSLABreaches);

/**
 * @route GET /performance/dashboard
 * @description 대시보드 데이터 조회 (통합 데이터)
 */
router.get('/dashboard', getDashboardData);

/**
 * @route GET /performance/history
 * @description 히스토리 데이터 조회
 * @param {string} type - 데이터 타입 (hourly, daily)
 * @param {number} count - 조회할 데이터 개수
 */
router.get('/history', getHistoricalData);

/**
 * @route PUT /performance/sla-config
 * @description SLA 설정 업데이트
 * @body {ISLAConfig} SLA 설정 객체
 */
router.put('/sla-config', updateSLAConfig);

export default router;
