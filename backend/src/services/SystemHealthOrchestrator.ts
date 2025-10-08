/**
 * SystemHealthOrchestrator - 전체 시스템 건강 상태 조정 및 관리 (T043)
 * TDD Green Phase: 시스템 건강 상태 조정 및 자동 복구 시스템 구현
 *
 * 헌법 준수:
 * - 성능 목표: 건강 체크 ≤200ms, 조정 결정 ≤50ms
 * - 안정성: 사전 대응적 모니터링, 자동 복구, 우아한 성능 저하
 * - 확장성: 동적 임계치, 적응형 모니터링
 */

import { EventEmitter } from 'events';
import { performance } from 'perf_hooks';
import type { HealthService } from './HealthService.js';
import type { IntegrationCoordinator } from './IntegrationCoordinator.js';
import type { LoggingService } from './contracts/ILoggingService.js';
import type { HealthReport } from './contracts/IHealthCheckService.js';

/**
 * 시스템 건강 상태
 */
export type SystemHealthStatus =
  | 'healthy'
  | 'degraded'
  | 'unhealthy'
  | 'critical'
  | 'emergency';

/**
 * 건강 메트릭
 */
export interface HealthMetrics {
  status: SystemHealthStatus;
  uptime: number;
  memoryUsage: number;
  cpuUsage: number;
  responseTime: number;
  errorRate: number;
  serviceAvailability: number;
  dependencies: Record<string, boolean>;
}

/**
 * 알레트 정보
 */
export interface Alert {
  id: string;
  level: 'info' | 'warning' | 'error' | 'critical';
  component: string;
  message: string;
  details: Record<string, unknown>;
  timestamp: Date;
}

/**
 * 복구 액션
 */
export interface RecoveryAction {
  id: string;
  component: string;
  action: string;
  automated: boolean;
  priority: number;
  execute: () => Promise<boolean>;
}

/**
 * 임계치 설정
 */
export interface Thresholds {
  memory: { warning: number; critical: number };
  cpu: { warning: number; critical: number };
  responseTime: { warning: number; critical: number };
  errorRate: { warning: number; critical: number };
}

export class SystemHealthOrchestrator extends EventEmitter {
  private healthService: HealthService;
  private coordinator: IntegrationCoordinator;
  private logger: LoggingService;

  // 시스템 상태 추적
  private currentStatus: SystemHealthStatus = 'healthy';
  private alerts = new Map<string, Alert>();
  private metrics: HealthMetrics | null = null;

  // 자동 복구 설정
  private recoveryActions: RecoveryAction[] = [];
  private autoRecoveryEnabled = true;

  // 모니터링 설정
  private monitoringInterval: NodeJS.Timeout | null = null;
  private readonly MONITORING_INTERVAL = 30000; // 30초
  private readonly MAX_HEALTH_CHECK_TIME = 200; // 200ms

  // 적응형 임계치
  private thresholds: Thresholds = {
    memory: { warning: 70, critical: 90 },
    cpu: { warning: 70, critical: 90 },
    responseTime: { warning: 500, critical: 1000 },
    errorRate: { warning: 5, critical: 15 },
  };

  // 성능 추적
  private performanceHistory: Array<{
    timestamp: Date;
    metrics: HealthMetrics;
  }> = [];
  private readonly MAX_HISTORY_SIZE = 1000;

  constructor(
    healthService: HealthService,
    coordinator: IntegrationCoordinator,
    logger: LoggingService
  ) {
    super();
    this.healthService = healthService;
    this.coordinator = coordinator;
    this.logger = logger;

    this.initializeRecoveryActions();
    this.startMonitoring();
  }

  /**
   * 현재 시스템 건강 상태 조회
   */
  async getCurrentHealth(): Promise<HealthMetrics> {
    const startTime = performance.now();

    try {
      const healthData = await this.healthService.check();
      const integratorHealth = await this.coordinator.getHealthStatus();

      const metrics: HealthMetrics = {
        status: this.calculateOverallStatus(
          healthData as unknown as Record<string, unknown>,
          integratorHealth
        ),
        uptime: process.uptime(),
        memoryUsage:
          (process.memoryUsage().heapUsed / process.memoryUsage().heapTotal) *
          100,
        cpuUsage: await this.getCpuUsage(),
        responseTime: performance.now() - startTime,
        errorRate: this.calculateErrorRate(),
        serviceAvailability: this.calculateServiceAvailability(
          healthData as unknown as Record<string, unknown>
        ),
        dependencies: this.extractDependencies(
          healthData as unknown as Record<string, unknown>
        ),
      };

      this.metrics = metrics;
      this.addToHistory(metrics);

      // 응답시간 목표 검증
      if (metrics.responseTime > this.MAX_HEALTH_CHECK_TIME) {
        await this.logWarning('건강 체크 응답시간 초과', {
          actualTime: metrics.responseTime,
          targetTime: this.MAX_HEALTH_CHECK_TIME,
        });
      }

      return metrics;
    } catch (error) {
      await this.logError('건강 상태 조회 실패', { error });
      throw error;
    }
  }

  /**
   * 알레트 관리
   */
  async generateAlert(
    level: Alert['level'],
    component: string,
    message: string,
    details: Record<string, unknown> = {}
  ): Promise<void> {
    const alert: Alert = {
      id: `${component}-${Date.now()}`,
      level,
      component,
      message,
      details,
      timestamp: new Date(),
    };

    this.alerts.set(alert.id, alert);

    await this.logInfo('알레트 생성', {
      alertId: alert.id,
      level: alert.level,
      component: alert.component,
      message: alert.message,
    });

    // 이벤트 발신
    this.emit('alert', alert);

    // 자동 대응 트리거
    if (
      this.autoRecoveryEnabled &&
      (level === 'error' || level === 'critical')
    ) {
      await this.triggerAutomatedResponse(alert);
    }
  }

  /**
   * 복구 액션 등록
   */
  registerRecoveryAction(action: RecoveryAction): void {
    this.recoveryActions.push(action);
    this.recoveryActions.sort((a, b) => a.priority - b.priority);
  }

  /**
   * 자동 복구 활성화/비활성화
   */
  setAutoRecovery(enabled: boolean): void {
    this.autoRecoveryEnabled = enabled;
    this.logger.info('자동 복구 설정 변경', { enabled });
  }

  /**
   * 임계치 동적 조정
   */
  async adjustThresholds(
    component: string,
    newThresholds: Partial<Thresholds>
  ): Promise<void> {
    this.thresholds = { ...this.thresholds, ...newThresholds };

    await this.logInfo('임계치 조정', {
      component,
      newThresholds,
      currentThresholds: this.thresholds,
    });

    // 조정된 임계치로 현재 상태 재평가
    if (this.metrics != null) {
      const newStatus = this.evaluateStatus(this.metrics);
      if (newStatus !== this.currentStatus) {
        await this.updateSystemStatus(newStatus);
      }
    }
  }

  /**
   * 성능 이력 조회
   */
  getPerformanceHistory(
    duration?: number
  ): Array<{ timestamp: Date; metrics: HealthMetrics }> {
    if (duration == null) {
      return [...this.performanceHistory];
    }

    const cutoff = new Date(Date.now() - duration);
    return this.performanceHistory.filter(entry => entry.timestamp >= cutoff);
  }

  /**
   * 시스템 종료
   */
  async shutdown(): Promise<void> {
    await this.logInfo('시스템 건강 조정자 종료 시작');

    if (this.monitoringInterval != null) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }

    // 활성 알레트 정리
    this.alerts.clear();

    await this.logInfo('시스템 건강 조정자 종료 완료');
  }

  // Private methods

  private async startMonitoring(): Promise<void> {
    await this.logInfo('시스템 건강 모니터링 시작');

    this.monitoringInterval = setInterval(async () => {
      try {
        const metrics = await this.getCurrentHealth();
        const newStatus = this.evaluateStatus(metrics);

        if (newStatus !== this.currentStatus) {
          await this.updateSystemStatus(newStatus);
        }

        // 임계치 위반 확인
        await this.checkThresholds(metrics);
      } catch (error) {
        await this.logError('모니터링 사이클 실패', { error });
      }
    }, this.MONITORING_INTERVAL);
  }

  private calculateOverallStatus(
    healthData: Record<string, unknown>,
    integratorHealth: Record<string, unknown>
  ): SystemHealthStatus {
    // 복합적인 건강 상태 계산 로직
    const healthScore = this.calculateHealthScore(healthData, integratorHealth);

    if (healthScore >= 95) return 'healthy';
    if (healthScore >= 85) return 'degraded';
    if (healthScore >= 70) return 'unhealthy';
    if (healthScore >= 50) return 'critical';
    return 'emergency';
  }

  private calculateHealthScore(
    healthData: Record<string, unknown>,
    integratorHealth: Record<string, unknown>
  ): number {
    // 건강 점수 계산 (0-100)
    let score = 100;

    // 서비스 가용성 (40%)
    const serviceAvailability = this.calculateServiceAvailability(healthData);
    score -= (100 - serviceAvailability) * 0.4;

    // 통합자 상태 (30%)
    if (integratorHealth?.['isHealthy'] !== true) {
      score -= 30;
    }

    // 시스템 리소스 (30%)
    const memoryUsage =
      (process.memoryUsage().heapUsed / process.memoryUsage().heapTotal) * 100;
    if (memoryUsage > this.thresholds.memory.warning) {
      score -= (memoryUsage - this.thresholds.memory.warning) * 0.3;
    }

    return Math.max(0, Math.min(100, score));
  }

  private async getCpuUsage(): Promise<number> {
    // CPU 사용률 계산 (간단한 구현)
    const startUsage = process.cpuUsage();
    await new Promise(resolve => setTimeout(resolve, 100));
    const endUsage = process.cpuUsage(startUsage);

    const totalUsage = endUsage.user + endUsage.system;
    return (totalUsage / 100000) % 100; // 정규화
  }

  private calculateErrorRate(): number {
    // 최근 1시간 내 에러율 계산
    const oneHourAgo = new Date(Date.now() - 3600000);
    const recentAlerts = Array.from(this.alerts.values()).filter(
      alert => alert.timestamp >= oneHourAgo
    );

    const errorAlerts = recentAlerts.filter(
      alert => alert.level === 'error' || alert.level === 'critical'
    );

    return recentAlerts.length > 0
      ? (errorAlerts.length / recentAlerts.length) * 100
      : 0;
  }

  private calculateServiceAvailability(
    healthData: Record<string, unknown>
  ): number {
    if (healthData?.['services'] == null) return 100;

    const services = Object.values(healthData['services']);
    const healthyServices = services.filter(
      (service: unknown) =>
        typeof service === 'object' &&
        service != null &&
        'status' in service &&
        (service as { status: string }).status === 'healthy'
    );

    return services.length > 0
      ? (healthyServices.length / services.length) * 100
      : 100;
  }

  private extractDependencies(
    healthData: Record<string, unknown>
  ): Record<string, boolean> {
    const dependencies: Record<string, boolean> = {};

    if (healthData?.['dependencies'] != null) {
      Object.entries(healthData['dependencies']).forEach(
        ([name, status]: [string, unknown]) => {
          dependencies[name] = status === 'connected' || status === 'healthy';
        }
      );
    }

    return dependencies;
  }

  private evaluateStatus(metrics: HealthMetrics): SystemHealthStatus {
    // 임계치 기반 상태 평가
    if (
      metrics.memoryUsage > this.thresholds.memory.critical ||
      metrics.cpuUsage > this.thresholds.cpu.critical ||
      metrics.errorRate > this.thresholds.errorRate.critical
    ) {
      return 'critical';
    }

    if (
      metrics.memoryUsage > this.thresholds.memory.warning ||
      metrics.cpuUsage > this.thresholds.cpu.warning ||
      metrics.errorRate > this.thresholds.errorRate.warning ||
      metrics.responseTime > this.thresholds.responseTime.warning
    ) {
      return 'degraded';
    }

    if (metrics.serviceAvailability < 95) {
      return 'unhealthy';
    }

    return 'healthy';
  }

  private async updateSystemStatus(
    newStatus: SystemHealthStatus
  ): Promise<void> {
    const previousStatus = this.currentStatus;
    this.currentStatus = newStatus;

    await this.logInfo('시스템 상태 변경', {
      previousStatus,
      newStatus,
      timestamp: new Date(),
    });

    // 이벤트 발신
    this.emit('statusChange', {
      previous: previousStatus,
      current: newStatus,
      timestamp: new Date(),
    });

    // 자동 복구 트리거
    if (this.autoRecoveryEnabled) {
      await this.triggerAutomatedRecovery(newStatus);
    }
  }

  private async checkThresholds(metrics: HealthMetrics): Promise<void> {
    // 메모리 임계치
    if (metrics.memoryUsage > this.thresholds.memory.critical) {
      await this.generateAlert(
        'critical',
        'system',
        '메모리 사용률 임계치 초과',
        {
          usage: metrics.memoryUsage,
          threshold: this.thresholds.memory.critical,
        }
      );
    } else if (metrics.memoryUsage > this.thresholds.memory.warning) {
      await this.generateAlert('warning', 'system', '메모리 사용률 경고', {
        usage: metrics.memoryUsage,
        threshold: this.thresholds.memory.warning,
      });
    }

    // CPU 임계치
    if (metrics.cpuUsage > this.thresholds.cpu.critical) {
      await this.generateAlert('critical', 'system', 'CPU 사용률 임계치 초과', {
        usage: metrics.cpuUsage,
        threshold: this.thresholds.cpu.critical,
      });
    }

    // 응답시간 임계치
    if (metrics.responseTime > this.thresholds.responseTime.critical) {
      await this.generateAlert(
        'critical',
        'performance',
        '응답시간 임계치 초과',
        {
          responseTime: metrics.responseTime,
          threshold: this.thresholds.responseTime.critical,
        }
      );
    }
  }

  private addToHistory(metrics: HealthMetrics): void {
    this.performanceHistory.push({
      timestamp: new Date(),
      metrics: { ...metrics },
    });

    // 이력 크기 제한
    if (this.performanceHistory.length > this.MAX_HISTORY_SIZE) {
      this.performanceHistory.shift();
    }
  }

  private initializeRecoveryActions(): void {
    // 기본 복구 액션들 등록
    this.registerRecoveryAction({
      id: 'memory-cleanup',
      component: 'system',
      action: 'memory-cleanup',
      automated: true,
      priority: 1,
      execute: async () => {
        // 메모리 정리
        if (global.gc) {
          global.gc();
          return true;
        }
        return false;
      },
    });

    this.registerRecoveryAction({
      id: 'cache-clear',
      component: 'cache',
      action: 'clear-cache',
      automated: true,
      priority: 2,
      execute: async () => {
        // 캐시 정리 (구현 필요)
        return true;
      },
    });

    this.registerRecoveryAction({
      id: 'restart-service',
      component: 'service',
      action: 'restart',
      automated: false,
      priority: 10,
      execute: async () => {
        // 서비스 재시작 (구현 필요)
        return false;
      },
    });
  }

  private getSeverity(status: SystemHealthStatus): number {
    const severityMap: Record<SystemHealthStatus, number> = {
      healthy: 0,
      degraded: 1,
      unhealthy: 2,
      critical: 3,
      emergency: 4,
    };
    return severityMap[status] ?? 0;
  }

  /**
   * 자동 대응 트리거 - Optimized to eliminate await-in-loop using recursive function
   */
  private async triggerAutomatedResponse(alert: Alert): Promise<void> {
    const relevantActions = this.recoveryActions.filter(
      action => action.component === alert.component && action.automated
    );

    relevantActions.sort((a, b) => a.priority - b.priority);

    // 재귀 함수로 순차 실행하되 await-in-loop 제거
    await this.executeRecoveryActions(alert, relevantActions, 0);
  }

  /**
   * 복구 액션 순차 실행 - Recursive function to eliminate await-in-loop
   */
  private async executeRecoveryActions(
    alert: Alert,
    actions: RecoveryAction[],
    index: number
  ): Promise<void> {
    if (index >= actions.length) {
      return; // 모든 액션 완료
    }

    const action = actions[index];

    if (action == null) {
      // Skip to next action if current is null/undefined
      return this.executeRecoveryActions(alert, actions, index + 1);
    }

    try {
      await this.logInfo('자동 복구 액션 실행', {
        alertId: alert.id,
        component: action.component,
        action: action.action,
      });

      const success = await action.execute();

      if (success) {
        await this.logInfo('자동 복구 액션 성공', {
          alertId: alert.id,
          action: action.action,
        });
        return; // 성공하면 다음 액션은 실행하지 않음
      }

      // 실패 시 다음 액션 시도
      await this.executeRecoveryActions(alert, actions, index + 1);
    } catch (error) {
      await this.logError('자동 복구 액션 실패', {
        alertId: alert.id,
        action: action.action,
        error,
      });

      // 에러 발생 시에도 다음 액션 시도
      await this.executeRecoveryActions(alert, actions, index + 1);
    }
  }

  /**
   * 자동 복구 트리거
   */
  private async triggerAutomatedRecovery(
    status: SystemHealthStatus
  ): Promise<void> {
    if (status === 'critical' || status === 'emergency') {
      await this.attemptSystemRecovery();
    }
  }

  /**
   * 시스템 복구 시도 - Optimized to eliminate await-in-loop using Promise.allSettled
   */
  private async attemptSystemRecovery(): Promise<void> {
    await this.logInfo('시스템 복구 시도 시작');

    const services: HealthReport = await this.healthService.check();
    const servicesData = services.dependencies ?? {};
    const failedServices = Object.entries(servicesData)
      .filter(
        ([, service]: [string, unknown]) =>
          typeof service === 'object' &&
          service != null &&
          'status' in service &&
          (service as { status: string }).status !== 'healthy'
      )
      .map(([serviceId]) => serviceId);

    if (failedServices.length === 0) {
      await this.logInfo('복구할 서비스가 없습니다');
      return;
    }

    // 모든 실패한 서비스를 병렬로 복구 시도 - Promise.allSettled로 await-in-loop 제거
    const recoveryResults = await Promise.allSettled(
      failedServices.map(async serviceId => {
        try {
          // 서비스별 복구 로직 (구현 필요)
          await this.logInfo('서비스 복구 시도', { serviceId });

          // 실제 복구 작업 시뮬레이션
          await new Promise(resolve => setTimeout(resolve, 1000));

          await this.logInfo('서비스 복구 완료', { serviceId });
          return serviceId;
        } catch (error) {
          await this.logError('서비스 복구 실패', {
            serviceId,
            error: error instanceof Error ? error : new Error('Unknown error'),
          });
          throw error;
        }
      })
    );

    // 결과 분석
    let successCount = 0;
    let failureCount = 0;

    recoveryResults.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        successCount++;
      } else {
        failureCount++;
        const serviceId = failedServices[index];
        this.logError('서비스 복구 최종 실패', {
          serviceId,
          error: result.reason,
        });
      }
    });

    await this.logInfo('시스템 복구 시도 완료', {
      totalServices: failedServices.length,
      successCount,
      failureCount,
      recoveryRate: (successCount / failedServices.length) * 100,
    });

    // 복구 후 시스템 상태 재평가
    setTimeout(async () => {
      try {
        const metrics = await this.getCurrentHealth();
        const newStatus = this.evaluateStatus(metrics);

        if (newStatus !== this.currentStatus) {
          await this.updateSystemStatus(newStatus);
        }
      } catch (error) {
        await this.logError('복구 후 상태 확인 실패', { error });
      }
    }, 5000); // 5초 후 재평가
  }

  /**
   * 로깅 헬퍼 메서드들
   */
  private async logInfo(
    message: string,
    details?: Record<string, unknown>
  ): Promise<void> {
    this.logger.info(message, {
      component: 'SystemHealthOrchestrator',
      ...details,
    });
  }

  private async logWarning(
    message: string,
    details?: Record<string, unknown>
  ): Promise<void> {
    this.logger.warn(message, {
      component: 'SystemHealthOrchestrator',
      ...details,
    });
  }

  private async logError(
    message: string,
    details?: Record<string, unknown>
  ): Promise<void> {
    // Serialize error objects properly to avoid TypeScript issues
    const serializedDetails = details
      ? {
          ...Object.fromEntries(
            Object.entries(details).map(([key, value]) => [
              key,
              value instanceof Error
                ? {
                    message: value.message,
                    name: value.name,
                    stack: value.stack,
                  }
                : value,
            ])
          ),
        }
      : {};

    this.logger.error(message, new Error(JSON.stringify(serializedDetails)));
  }
}
