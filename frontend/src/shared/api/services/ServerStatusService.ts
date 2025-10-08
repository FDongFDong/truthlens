/**
 * 서버 상태 모니터링 서비스
 * 실제 백엔드 헬스체크 API와 통신하는 전문화된 클라이언트
 * Mock 사용 금지 - 실제 API만 호출
 */

import { apiClient } from '../client';
import type { LoadingState } from '../../types';

/**
 * 서버 상태 타입 (백엔드 응답과 매칭)
 */
export interface ServerStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  uptime: number;
  version: string;
  environment: string;
  services: {
    database?: 'healthy' | 'degraded' | 'unhealthy';
    redis?: 'healthy' | 'degraded' | 'unhealthy';
    ai_service?: 'healthy' | 'degraded' | 'unhealthy';
  };
  metrics: {
    memory_usage: {
      used: number;
      total: number;
      percentage: number;
    };
    cpu_usage?: number;
    request_count?: number;
  };
}

/**
 * 간단한 시스템 메트릭 타입 (API 클라이언트와 호환)
 */
export interface SimpleSystemMetrics {
  memory: {
    used: number;
    total: number;
    percentage: number;
  };
  cpu: {
    usage: number;
    load: number[];
  };
  requests: {
    total: number;
    success: number;
    error: number;
    averageResponseTime: number;
  };
  uptime: number;
  timestamp: string;
}

/**
 * 상세 시스템 메트릭 타입
 */
export interface SystemMetrics {
  timestamp: string;
  responseTime: string;
  system: {
    uptime: number;
    version: string;
    environment: string;
    arch: string;
    platform: string;
    node_version: string;
    pid: number;
  };
  metrics: {
    cpuUsage: number;
    memoryUsage: {
      heapUsed: number;
      heapTotal: number;
      external: number;
      arrayBuffers: number;
      rss: number;
    };
    eventLoopDelay: number;
    activeHandles: number;
    activeRequests: number;
  };
  performance: {
    averageResponseTime: number;
    requestsPerSecond: number;
    errorRate: number;
    uptime: number;
  };
  services: {
    stats: Record<string, any>;
    registeredServices: string[];
    activeConnections: number;
    circuitBreakers: Record<string, any>;
  };
  health: {
    overall: 'healthy' | 'degraded' | 'unhealthy';
    healthService: 'healthy' | 'degraded' | 'unhealthy';
    integrationCoordinator: 'healthy' | 'degraded' | 'unhealthy';
    dependencyCount: number;
  };
}

/**
 * 라이브니스/레디니스 체크 결과
 */
export interface ProbeResult {
  status: string;
  timestamp: string;
  responseTime: string;
  dependencies?: any[];
  services?: any[];
  reason?: string;
  error?: string;
}

/**
 * 서버 성능 통계
 */
export interface PerformanceStats {
  averageResponseTime: number;
  minResponseTime: number;
  maxResponseTime: number;
  requestsPerSecond: number;
  errorRate: number;
  uptimePercentage: number;
  lastHour: {
    requests: number;
    errors: number;
    averageTime: number;
  };
  lastDay: {
    requests: number;
    errors: number;
    averageTime: number;
  };
}

/**
 * 서버 상태 모니터링 서비스 클래스
 * 실제 백엔드 /api/health 엔드포인트들 사용
 */
export class ServerStatusService {
  private healthCheckInterval?: NodeJS.Timeout;
  private lastHealthStatus?: ServerStatus;
  private healthCheckCallbacks: Array<(status: ServerStatus) => void> = [];
  private isMonitoring = false;

  /**
   * 기본 서버 상태 확인 (GET /api/health)
   * @returns 서버 상태 정보
   */
  async getServerStatus(): Promise<ServerStatus> {
    try {
      const status = await apiClient.getServerHealth();
      this.lastHealthStatus = status;
      this.notifyHealthCallbacks(status);
      return status;
    } catch (error) {
      const errorStatus: ServerStatus = {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        uptime: 0,
        version: 'unknown',
        environment: 'unknown',
        services: {},
        metrics: {
          memory_usage: {
            used: 0,
            total: 0,
            percentage: 0,
          },
        },
      };

      this.lastHealthStatus = errorStatus;
      this.notifyHealthCallbacks(errorStatus);

      throw new Error(`서버 상태 확인 실패: ${error instanceof Error ? error.message : '알 수 없는 오류'}`);
    }
  }

  /**
   * 상세 시스템 메트릭 조회 (GET /api/health/metrics)
   * @returns 상세 시스템 메트릭
   */
  async getSystemMetrics(): Promise<SimpleSystemMetrics> {
    try {
      return await apiClient.getSystemMetrics();
    } catch (error) {
      throw new Error(`시스템 메트릭 조회 실패: ${error instanceof Error ? error.message : '알 수 없는 오류'}`);
    }
  }

  /**
   * 라이브니스 프로브 (GET /api/health/live)
   * @returns 라이브니스 체크 결과
   */
  async checkLiveness(): Promise<ProbeResult> {
    try {
      const response = await fetch(`${apiClient['baseURL'].replace('/api/v1', '')}/api/health/live`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
        signal: AbortSignal.timeout(5000),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      throw new Error(`라이브니스 체크 실패: ${error instanceof Error ? error.message : '알 수 없는 오류'}`);
    }
  }

  /**
   * 레디니스 프로브 (GET /api/health/ready)
   * @returns 레디니스 체크 결과
   */
  async checkReadiness(): Promise<ProbeResult> {
    try {
      const response = await fetch(`${apiClient['baseURL'].replace('/api/v1', '')}/api/health/ready`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
        signal: AbortSignal.timeout(10000),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      throw new Error(`레디니스 체크 실패: ${error instanceof Error ? error.message : '알 수 없는 오류'}`);
    }
  }

  /**
   * 스타트업 프로브 (GET /api/health/startup)
   * @returns 스타트업 체크 결과
   */
  async checkStartup(): Promise<ProbeResult> {
    try {
      const response = await fetch(`${apiClient['baseURL'].replace('/api/v1', '')}/api/health/startup`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
        signal: AbortSignal.timeout(30000),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      throw new Error(`스타트업 체크 실패: ${error instanceof Error ? error.message : '알 수 없는 오류'}`);
    }
  }

  /**
   * 성능 통계 계산
   * @param metrics 시스템 메트릭
   * @returns 성능 통계
   */
  calculatePerformanceStats(metrics: SystemMetrics): PerformanceStats {
    return {
      averageResponseTime: metrics.performance.averageResponseTime,
      minResponseTime: metrics.performance.averageResponseTime * 0.5, // 추정값
      maxResponseTime: metrics.performance.averageResponseTime * 2.0, // 추정값
      requestsPerSecond: metrics.performance.requestsPerSecond,
      errorRate: metrics.performance.errorRate,
      uptimePercentage: (metrics.performance.uptime / (24 * 60 * 60)) * 100, // 일일 가동률
      lastHour: {
        requests: Math.round(metrics.performance.requestsPerSecond * 3600),
        errors: Math.round(metrics.performance.requestsPerSecond * 3600 * metrics.performance.errorRate),
        averageTime: metrics.performance.averageResponseTime,
      },
      lastDay: {
        requests: Math.round(metrics.performance.requestsPerSecond * 86400),
        errors: Math.round(metrics.performance.requestsPerSecond * 86400 * metrics.performance.errorRate),
        averageTime: metrics.performance.averageResponseTime,
      },
    };
  }

  /**
   * 주기적 헬스 체크 시작
   * @param interval 체크 간격 (밀리초)
   * @param callback 상태 변경 시 호출될 콜백
   */
  startMonitoring(interval: number = 30000, callback?: (status: ServerStatus) => void): void {
    if (this.isMonitoring) {
      this.stopMonitoring();
    }

    if (callback) {
      this.healthCheckCallbacks.push(callback);
    }

    this.isMonitoring = true;

    // 즉시 한 번 실행
    this.getServerStatus().catch(console.error);

    // 주기적 실행
    this.healthCheckInterval = setInterval(async () => {
      try {
        await this.getServerStatus();
      } catch (error) {
        console.error('Health check failed:', error);
      }
    }, interval);
  }

  /**
   * 주기적 헬스 체크 중지
   */
  stopMonitoring(): void {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
      this.healthCheckInterval = undefined;
    }
    this.isMonitoring = false;
    this.healthCheckCallbacks = [];
  }

  /**
   * 서버 복구 시도 (POST /api/health/recovery)
   * @returns 복구 결과
   */
  async attemptRecovery(): Promise<{
    success: boolean;
    message: string;
    timestamp: string;
    responseTime: string;
  }> {
    try {
      const response = await fetch(`${apiClient['baseURL'].replace('/api/v1', '')}/api/health/recovery`, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(60000), // 1분 타임아웃
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      throw new Error(`서버 복구 시도 실패: ${error instanceof Error ? error.message : '알 수 없는 오류'}`);
    }
  }

  /**
   * 현재 캐시된 서버 상태 반환
   * @returns 마지막으로 확인된 서버 상태
   */
  getLastKnownStatus(): ServerStatus | undefined {
    return this.lastHealthStatus;
  }

  /**
   * 서버 상태가 건강한지 확인
   * @param status 서버 상태 (선택사항, 없으면 현재 상태 확인)
   * @returns 건강 여부
   */
  isServerHealthy(status?: ServerStatus): boolean {
    const currentStatus = status || this.lastHealthStatus;
    return currentStatus?.status === 'healthy';
  }

  /**
   * 모니터링 상태 확인
   * @returns 모니터링 여부
   */
  isCurrentlyMonitoring(): boolean {
    return this.isMonitoring;
  }

  // ==============================================
  // 내부 헬퍼 메소드들
  // ==============================================

  private notifyHealthCallbacks(status: ServerStatus): void {
    this.healthCheckCallbacks.forEach(callback => {
      try {
        callback(status);
      } catch (error) {
        console.error('Health callback error:', error);
      }
    });
  }
}

/**
 * 서버 상태 서비스 싱글톤 인스턴스
 */
export const serverStatusService = new ServerStatusService();

/**
 * React Hook 형태의 서버 상태 서비스
 * Loading/Error 상태 관리 및 실시간 모니터링 포함
 */
export function useServerStatus(autoMonitor: boolean = false, interval: number = 30000) {
  const [state, setState] = useState<LoadingState & {
    status?: ServerStatus;
    metrics?: SimpleSystemMetrics;
    isMonitoring: boolean;
  }>({
    isLoading: false,
    error: null,
    isMonitoring: false,
  });

  // 자동 모니터링 설정
  useEffect(() => {
    if (autoMonitor) {
      serverStatusService.startMonitoring(interval, (status) => {
        setState(prev => ({ ...prev, status, isMonitoring: true }));
      });

      return () => {
        serverStatusService.stopMonitoring();
      };
    }
  }, [autoMonitor, interval]);

  const checkStatus = async () => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const status = await serverStatusService.getServerStatus();
      setState(prev => ({ ...prev, isLoading: false, error: null, status }));
      return status;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다';
      setState(prev => ({ ...prev, isLoading: false, error: errorMessage }));
      throw error;
    }
  };

  const getMetrics = async () => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const metrics = await serverStatusService.getSystemMetrics();
      setState(prev => ({ ...prev, isLoading: false, error: null, metrics }));
      return metrics;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다';
      setState(prev => ({ ...prev, isLoading: false, error: errorMessage }));
      throw error;
    }
  };

  const startMonitoring = () => {
    serverStatusService.startMonitoring(interval, (status) => {
      setState(prev => ({ ...prev, status, isMonitoring: true }));
    });
    setState(prev => ({ ...prev, isMonitoring: true }));
  };

  const stopMonitoring = () => {
    serverStatusService.stopMonitoring();
    setState(prev => ({ ...prev, isMonitoring: false }));
  };

  return {
    ...state,
    checkStatus,
    getMetrics,
    startMonitoring,
    stopMonitoring,
    checkLiveness: serverStatusService.checkLiveness.bind(serverStatusService),
    checkReadiness: serverStatusService.checkReadiness.bind(serverStatusService),
    checkStartup: serverStatusService.checkStartup.bind(serverStatusService),
    attemptRecovery: serverStatusService.attemptRecovery.bind(serverStatusService),
    calculatePerformanceStats: serverStatusService.calculatePerformanceStats.bind(serverStatusService),
    isServerHealthy: serverStatusService.isServerHealthy.bind(serverStatusService),
    getLastKnownStatus: serverStatusService.getLastKnownStatus.bind(serverStatusService),
  };
}

// React Hook import - 프론트엔드 환경에서는 항상 사용 가능
import { useState, useEffect } from 'react';

export default serverStatusService;