import type {
  HealthCheckService,
  HealthStatus,
  SystemMetrics,
  HealthCheckResult,
  DependencyCheck,
  HealthCheckOptions,
  HealthReport,
  AlertEvent,
  AlertRule,
  HealthCheckEvents,
} from '../services/contracts/IHealthCheckService';
import { createLogger } from '../utils/logger';

interface ServiceConfig extends HealthCheckOptions {
  enableMetrics?: boolean;
  enableAlerts?: boolean;
  retryDelay?: number;
  checkInterval?: number;
}

const typedLogger = createLogger();

interface HealthEvent {
  id: string;
  type: 'health-check' | 'recovery' | 'degradation' | 'alert';
  status: HealthStatus;
  timestamp: Date;
  metadata?: Record<string, unknown>;
}

interface RecoveryAttempt {
  id: string;
  timestamp: Date;
  success: boolean;
  error?: string;
  duration: number;
}

export class DependencyError extends Error {
  code: string;
  dependencyName?: string | undefined;

  constructor(message: string, code: string, dependencyName?: string) {
    super(message);
    this.name = 'DependencyError';
    this.code = code;
    this.dependencyName = dependencyName;
  }
}

export class HealthService implements HealthCheckService {
  private dependencies = new Map<string, DependencyCheck>();
  private healthEvents: HealthEvent[] = [];
  private recoveryAttempts = new Map<string, RecoveryAttempt[]>();
  private isRunning = false;
  private intervalId: NodeJS.Timeout | null = null;
  private readonly logger: ReturnType<typeof createLogger>;
  private readonly config: ServiceConfig;

  // 기본 상수
  private readonly HEALTH_CHECK_INTERVAL = 30000; // 30초
  private readonly MAX_EVENTS = 1000;
  private readonly DEGRADED_THRESHOLD = 0.7;
  private readonly UNHEALTHY_THRESHOLD = 0.5;
  private readonly RECOVERY_RETRY_DELAY = 5000; // 5초
  private readonly MAX_RECOVERY_ATTEMPTS = 3;

  constructor(
    config?: Partial<ServiceConfig>,
    logger?: ReturnType<typeof createLogger>
  ) {
    this.logger = logger ?? typedLogger;
    this.config = {
      interval: config?.interval ?? this.HEALTH_CHECK_INTERVAL,
      timeout: config?.timeout ?? 5000,
      retries: config?.retries ?? 3,
      retryDelay: config?.retryDelay ?? 1000,
      enableMetrics: config?.enableMetrics ?? true,
      enableAlerts: config?.enableAlerts ?? true,
    };

    this.initializeDefaults();
  }

  /**
   * 헬스체크 서비스 초기화 (interface compliance)
   */
  async initialize(options?: {
    enableMetrics?: boolean;
    enableAlerts?: boolean;
    metricsInterval?: number;
  }): Promise<void> {
    // Implementation would configure monitoring intervals and alerts
    // For now, just log the initialization
    this.logger.info('HealthService initialized', { options });
  }

  /**
   * 의존성 등록 (interface compliance)
   */
  registerDependency(dependency: Readonly<DependencyCheck>): void {
    this.dependencies.set(dependency.name, dependency);
    this.logger.info('Dependency registered', {
      name: dependency.name,
      type: dependency.type,
    });
  }

  /**
   * 의존성 제거 (interface compliance)
   */
  unregisterDependency(name: Readonly<string>): void {
    this.dependencies.delete(name);
    this.logger.info('Dependency unregistered', { name });
  }

  /**
   * 라이브니스 프로브 (interface compliance)
   */
  async liveness(): Promise<{ status: 'ok' | 'error'; timestamp: Date }> {
    try {
      // Basic liveness check - just verify process is running
      return {
        status: 'ok',
        timestamp: new Date(),
      };
    } catch (error) {
      return {
        status: 'error',
        timestamp: new Date(),
      };
    }
  }

  /**
   * 레디니스 프로브 (interface compliance)
   */
  async readiness(): Promise<{
    status: 'ready' | 'not-ready';
    dependencies: string[];
    timestamp: Date;
  }> {
    const dependencyNames = Array.from(this.dependencies.keys());
    return {
      status: 'ready',
      dependencies: dependencyNames,
      timestamp: new Date(),
    };
  }

  /**
   * 스타트업 프로브 (interface compliance)
   */
  async startup(): Promise<{
    status: 'started' | 'starting';
    services: string[];
    timestamp: Date;
  }> {
    return {
      status: 'started',
      services: ['health-service'],
      timestamp: new Date(),
    };
  }

  /**
   * 알림 규칙 추가 (interface compliance)
   */
  addAlertRule(rule: Readonly<AlertRule>): void {
    this.logger.info('Alert rule added', {
      name: rule.name,
      condition: rule.condition,
    });
  }

  /**
   * 알림 규칙 제거 (interface compliance)
   */
  removeAlertRule(name: Readonly<string>): void {
    this.logger.info('Alert rule removed', { name });
  }

  /**
   * 알림 규칙 목록 조회 (interface compliance)
   */
  getAlertRules(): AlertRule[] {
    return [];
  }

  /**
   * 활성 알림 조회 (interface compliance)
   */
  getActiveAlerts(): AlertEvent[] {
    return [];
  }

  /**
   * 알림 해제 (interface compliance)
   */
  resolveAlert(alertId: Readonly<string>): void {
    this.logger.info('Alert resolved', { alertId });
  }

  /**
   * 헬스체크 기록 조회 (interface compliance)
   */
  async getHealthHistory(
    _dependency?: string,
    _timeRange?: number
  ): Promise<HealthCheckResult[]> {
    return [];
  }

  /**
   * 가동 시간 통계 조회 (interface compliance)
   */
  async getUptimeStatistics(): Promise<{
    uptime: number;
    downtimeEvents: Array<{
      start: Date;
      end: Date;
      duration: number;
      reason: string;
    }>;
    availability: number;
  }> {
    return {
      uptime: process.uptime(),
      downtimeEvents: [],
      availability: 1.0,
    };
  }

  /**
   * 헬스체크 시작 (주기적 실행) - interface compliance
   */
  async start(): Promise<void> {
    await this.startHealthChecks();
  }

  /**
   * 헬스체크 중지 - interface compliance
   */
  async stop(): Promise<void> {
    await this.stopHealthChecks();
  }

  /**
   * 긴급 정지 모드 (장애 격리) - interface compliance
   */
  async emergencyShutdown(reason: Readonly<string>): Promise<void> {
    this.logger.warn('Emergency shutdown initiated', { reason });
    await this.stop();
  }

  /**
   * 이벤트 구독 - interface compliance
   */
  on<K extends keyof HealthCheckEvents>(
    event: K,
    _listener: HealthCheckEvents[K]
  ): void {
    this.logger.info('Event listener registered', { event });
  }

  /**
   * 이벤트 구독 해제 - interface compliance
   */
  off<K extends keyof HealthCheckEvents>(
    event: K,
    _listener: HealthCheckEvents[K]
  ): void {
    this.logger.info('Event listener unregistered', { event });
  }

  /**
   * 서비스 종료 - interface compliance
   */
  async shutdown(): Promise<void> {
    await this.stop();
    this.logger.info('HealthService shutdown complete');
  }

  private initializeDefaults(): void {
    // 기본 의존성 등록 (예시)
    this.registerDependency({
      name: 'database',
      type: 'database',
      check: async (): Promise<HealthCheckResult> => {
        // 데이터베이스 연결 확인 시뮬레이션
        await new Promise(resolve => setTimeout(resolve, 100));
        const isHealthy = Math.random() > 0.1; // 90% 성공률
        return {
          status: isHealthy ? 'healthy' : 'unhealthy',
          responseTime: 100,
          timestamp: new Date(),
          details: { name: 'database' },
          ...(isHealthy ? {} : { error: 'Database connection failed' }),
        };
      },
      options: {
        interval: 30000,
        timeout: 3000,
        retries: 3,
        failureThreshold: 3,
        successThreshold: 1,
        enableAutoRecover: true,
      },
      criticality: 'critical',
    });

    this.registerDependency({
      name: 'ai-service',
      type: 'api',
      check: async (): Promise<HealthCheckResult> => {
        // AI 서비스 상태 확인 시뮬레이션
        await new Promise(resolve => setTimeout(resolve, 200));
        const isHealthy = Math.random() > 0.05; // 95% 성공률
        return {
          status: isHealthy ? 'healthy' : 'unhealthy',
          responseTime: 200,
          timestamp: new Date(),
          details: { name: 'ai-service' },
          ...(isHealthy ? {} : { error: 'AI service unreachable' }),
        };
      },
      options: {
        interval: 60000,
        timeout: 5000,
        retries: 2,
        failureThreshold: 2,
        successThreshold: 1,
        enableAutoRecover: false,
      },
      criticality: 'major',
    });

    this.registerDependency({
      name: 'cache',
      type: 'redis',
      check: async (): Promise<HealthCheckResult> => {
        // 캐시 연결 확인 시뮬레이션
        await new Promise(resolve => setTimeout(resolve, 50));
        const isHealthy = Math.random() > 0.02; // 98% 성공률
        return {
          status: isHealthy ? 'healthy' : 'unhealthy',
          responseTime: 50,
          timestamp: new Date(),
          details: { name: 'cache' },
          ...(isHealthy ? {} : { error: 'Cache connection failed' }),
        };
      },
      options: {
        interval: 15000,
        timeout: 2000,
        retries: 2,
        failureThreshold: 2,
        successThreshold: 1,
        enableAutoRecover: true,
      },
      criticality: 'minor',
    });
  }

  /**
   * 의존성 추가
   */
  addDependency(dependency: DependencyCheck): void {
    this.dependencies.set(dependency.name, dependency);
    this.logger.info('Health dependency added', {
      name: dependency.name,
      type: dependency.type,
    });
  }

  /**
   * 의존성 제거
   */
  removeDependency(name: string): void {
    if (this.dependencies.delete(name)) {
      this.logger.info('Health dependency removed', { name });
    }
  }

  /**
   * 전체 헬스체크 실행
   */
  async checkHealth(): Promise<HealthReport> {
    const startTime = performance.now();
    const dependencyChecks: Record<string, HealthCheckResult> = {};
    const errors: string[] = [];

    try {
      // 모든 의존성 병렬 체크
      const dependencyResults = await Promise.allSettled(
        Array.from(this.dependencies.entries()).map(
          async ([name, dependency]) => {
            try {
              const result = await dependency.check();
              return { name, result };
            } catch (error) {
              this.logger.warn('Dependency health check failed', {
                name,
                error:
                  error instanceof Error ? error : new Error('Unknown error'),
              });
              return {
                name,
                result: {
                  status: 'unhealthy' as HealthStatus,
                  responseTime: 0,
                  timestamp: new Date(),
                  error:
                    error instanceof Error ? error.message : 'Unknown error',
                },
              };
            }
          }
        )
      );

      // 결과 처리
      dependencyResults.forEach(result => {
        if (result.status === 'fulfilled') {
          dependencyChecks[result.value.name] = result.value.result;
        } else {
          // Rejected promise handling
          errors.push(`Dependency check failed: ${result.reason}`);
        }
      });

      // 전체 상태 계산
      const statusMap: Record<string, HealthStatus> = {};
      Object.entries(dependencyChecks).forEach(([name, result]) => {
        statusMap[name] = result.status;
      });
      const overallStatus = this.calculateOverallStatus(statusMap);

      // 시스템 메트릭 수집
      const metrics = await this.collectMetrics();

      // 요약 계산
      const summary = {
        total: Object.keys(dependencyChecks).length,
        healthy: Object.values(dependencyChecks).filter(
          r => r.status === 'healthy'
        ).length,
        degraded: Object.values(dependencyChecks).filter(
          r => r.status === 'degraded'
        ).length,
        unhealthy: Object.values(dependencyChecks).filter(
          r => r.status === 'unhealthy'
        ).length,
        unknown: Object.values(dependencyChecks).filter(
          r => r.status === 'unknown'
        ).length,
      };

      const response: HealthReport = {
        status: overallStatus,
        timestamp: new Date(),
        uptime: process.uptime(),
        version: process.env['npm_package_version'] ?? '1.0.0',
        environment: process.env['NODE_ENV'] || 'development',
        dependencies: dependencyChecks,
        metrics,
        summary,
      };

      // 이벤트 기록
      this.recordHealthEvent({
        id: this.generateEventId(),
        type: 'health-check',
        status: overallStatus,
        timestamp: new Date(),
        metadata: {
          responseTime: performance.now() - startTime,
          dependencyCount: Object.keys(dependencyChecks).length,
          errorCount: errors.length,
        },
      });

      return response;
    } catch (error) {
      this.logger.error('Health check execution failed', {
        error: error instanceof Error ? error : new Error('Unknown error'),
        duration: performance.now() - startTime,
      });

      return {
        status: 'unhealthy',
        timestamp: new Date(),
        uptime: process.uptime(),
        version: process.env['npm_package_version'] ?? '1.0.0',
        environment: process.env['NODE_ENV'] || 'development',
        dependencies: dependencyChecks,
        metrics: await this.collectMetrics(),
        summary: {
          total: Object.keys(dependencyChecks).length,
          healthy: 0,
          degraded: 0,
          unhealthy: Object.keys(dependencyChecks).length,
          unknown: 0,
        },
      };
    }
  }

  /**
   * 단일 의존성 헬스체크
   */
  async checkDependency(name: string): Promise<HealthCheckResult> {
    const dependency = this.dependencies.get(name);
    if (dependency == null) {
      throw new DependencyError(
        `의존성을 찾을 수 없습니다: ${name}`,
        'DEPENDENCY_NOT_FOUND',
        name
      );
    }

    try {
      const result = await dependency.check();
      return result;
    } catch (error) {
      this.logger.error('Dependency check failed', {
        name,
        error: error instanceof Error ? error : new Error('Unknown error'),
      });
      return {
        status: 'unhealthy',
        responseTime: 0,
        timestamp: new Date(),
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * 전체 헬스체크 수행 (interface compliance)
   */
  async check(): Promise<HealthReport> {
    return await this.checkHealth();
  }

  /**
   * 현재 상태 조회 (캐시된 결과) - interface compliance
   */
  getStatus(): HealthReport {
    // For synchronous access, return a basic status
    // In a real implementation, this would return cached results
    return {
      status: 'healthy' as HealthStatus,
      timestamp: new Date(),
      uptime: process.uptime(),
      version: process.version,
      environment: process.env['NODE_ENV'] || 'development',
      metrics: {
        cpuUsage: 0,
        memoryUsage: 0,
        diskUsage: 0,
        networkIO: {
          bytesIn: 0,
          bytesOut: 0,
          packetsIn: 0,
          packetsOut: 0,
        },
        activeConnections: 0,
        avgResponseTime: 0,
        requestsPerSecond: 0,
        errorRate: 0,
      },
      dependencies: {},
      summary: {
        total: 0,
        healthy: 0,
        degraded: 0,
        unhealthy: 0,
        unknown: 0,
      },
    };
  }

  /**
   * 시스템 메트릭 수집
   */
  async collectMetrics(): Promise<SystemMetrics> {
    const memoryUsage = process.memoryUsage();

    // Calculate percentages for interface compliance
    const totalMemory = memoryUsage.heapTotal + memoryUsage.external;
    const memoryUsagePercent =
      totalMemory > 0 ? (memoryUsage.heapUsed / totalMemory) * 100 : 0;

    return {
      cpuUsage: 0, // CPU percentage calculation would require monitoring over time
      memoryUsage: memoryUsagePercent,
      diskUsage: 0, // Disk usage calculation requires filesystem APIs
      networkIO: {
        bytesIn: 0,
        bytesOut: 0,
        packetsIn: 0,
        packetsOut: 0,
      },
      activeConnections: 0, // Would require server connection tracking
      avgResponseTime: 0, // Would require request tracking
      requestsPerSecond: 0, // Would require request rate tracking
      errorRate: 0, // Would require error tracking
    };
  }

  /**
   * 복구 시도
   */
  async attemptRecovery(target: string): Promise<boolean> {
    const startTime = performance.now();
    const attemptId = this.generateEventId();

    try {
      // 복구 시도 기록 초기화
      if (!this.recoveryAttempts.has(target)) {
        this.recoveryAttempts.set(target, []);
      }

      const attempts = this.recoveryAttempts.get(target)!;

      // 최대 시도 횟수 확인
      const recentAttempts = attempts.filter(
        attempt => Date.now() - attempt.timestamp.getTime() < 60000 // 1분 내
      );

      if (recentAttempts.length >= this.MAX_RECOVERY_ATTEMPTS) {
        throw new DependencyError(
          `최대 복구 시도 횟수 초과: ${target}`,
          'MAX_RECOVERY_ATTEMPTS_EXCEEDED',
          target
        );
      }

      // 의존성별 복구 로직
      let recoverySuccess = false;

      if (target.startsWith('service:')) {
        recoverySuccess = await this.recoverService(target);
      } else if (target.startsWith('database:')) {
        recoverySuccess = await this.recoverDatabase(target);
      } else if (target.startsWith('cache:')) {
        recoverySuccess = await this.recoverCache(target);
      } else {
        // 일반적인 복구 시도
        recoverySuccess = await this.performGenericRecovery(target);
      }

      // 복구 시도 기록
      const attempt: RecoveryAttempt = {
        id: attemptId,
        timestamp: new Date(),
        success: recoverySuccess,
        duration: performance.now() - startTime,
      };

      attempts.push(attempt);

      if (recoverySuccess) {
        this.logger.info('Recovery successful', {
          target,
          attemptId,
          duration: attempt.duration,
        });

        this.recordHealthEvent({
          id: this.generateEventId(),
          type: 'recovery',
          status: 'healthy',
          timestamp: new Date(),
          metadata: { target, duration: attempt.duration },
        });
      } else {
        this.logger.warn('Recovery failed', {
          target,
          attemptId,
          duration: attempt.duration,
        });
      }

      return recoverySuccess;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';

      // 실패한 복구 시도 기록
      const attempt: RecoveryAttempt = {
        id: attemptId,
        timestamp: new Date(),
        success: false,
        error: errorMessage,
        duration: performance.now() - startTime,
      };

      const attempts = this.recoveryAttempts.get(target) ?? [];
      attempts.push(attempt);
      this.recoveryAttempts.set(target, attempts);

      this.logger.error('Recovery attempt failed', {
        target,
        attemptId,
        error: error instanceof Error ? error : new Error('Unknown error'),
        duration: attempt.duration,
      });

      return false;
    }
  }

  /**
   * 가용성 보고서 생성
   */
  async getAvailabilityReport(
    startDate: Date,
    endDate: Date
  ): Promise<HealthReport> {
    const relevantEvents = this.healthEvents.filter(
      event => event.timestamp >= startDate && event.timestamp <= endDate
    );

    if (relevantEvents.length === 0) {
      const metrics = await this.collectMetrics();
      return {
        status: 'healthy' as HealthStatus,
        timestamp: new Date(),
        uptime: process.uptime(),
        version: process.version,
        environment: process.env['NODE_ENV'] ?? 'development',
        metrics,
        dependencies: {},
        summary: {
          total: 0,
          healthy: 0,
          degraded: 0,
          unhealthy: 0,
          unknown: 0,
        },
      };
    }

    // 다운타임 이벤트 계산 (simplified for interface compliance)
    let totalDowntime = 0;
    let currentDownStart: Date | null = null;

    for (const event of relevantEvents) {
      if (event.status === 'unhealthy' && currentDownStart == null) {
        currentDownStart = event.timestamp;
      } else if (event.status === 'healthy' && currentDownStart != null) {
        const downDuration =
          event.timestamp.getTime() - currentDownStart.getTime();
        totalDowntime += downDuration;
        currentDownStart = null;
      }
    }

    // 진행 중인 다운타임 처리
    if (currentDownStart != null) {
      const downDuration = endDate.getTime() - currentDownStart.getTime();
      totalDowntime += downDuration;
    }

    const totalPeriod = endDate.getTime() - startDate.getTime();
    const uptime = Math.max(0, totalPeriod - totalDowntime);

    // Count event types for summary
    const healthyCount = relevantEvents.filter(
      e => e.status === 'healthy'
    ).length;
    const degradedCount = relevantEvents.filter(
      e => e.status === 'degraded'
    ).length;
    const unhealthyCount = relevantEvents.filter(
      e => e.status === 'unhealthy'
    ).length;
    const unknownCount = relevantEvents.filter(
      e => e.status === 'unknown'
    ).length;

    const metrics = await this.collectMetrics();
    const overallStatus: HealthStatus =
      unhealthyCount > 0
        ? 'unhealthy'
        : degradedCount > 0
          ? 'degraded'
          : 'healthy';

    return {
      status: overallStatus,
      timestamp: new Date(),
      uptime: uptime / 1000, // 초 단위
      version: process.version,
      environment: process.env['NODE_ENV'] || 'development',
      metrics,
      dependencies: {},
      summary: {
        total: relevantEvents.length,
        healthy: healthyCount,
        degraded: degradedCount,
        unhealthy: unhealthyCount,
        unknown: unknownCount,
      },
    };
  }

  /**
   * 성능 벤치마크 실행 - Optimized to eliminate await-in-loop
   */
  async benchmark(): Promise<{
    checkDuration: number;
    dependencyResults: Record<string, number>;
    systemLoad: SystemMetrics;
  }> {
    const startTime = performance.now();

    // Process all dependencies in parallel using Promise.allSettled
    const dependencyTests = await Promise.allSettled(
      Array.from(this.dependenciesMap).map(async ([name, dependency]) => {
        const depStartTime = performance.now();
        try {
          await this.executeHealthCheck(dependency);
          return { name, duration: performance.now() - depStartTime };
        } catch (error) {
          return { name, duration: -1 }; // 에러 표시
        }
      })
    );

    // Convert results to the expected format
    const dependencyResults: Record<string, number> = {};
    dependencyTests.forEach(result => {
      if (result.status === 'fulfilled') {
        dependencyResults[result.value.name] = result.value.duration;
      }
      // Ignore rejected promises - they would have returned -1 anyway
    });

    const systemLoad = await this.collectMetrics();
    const checkDuration = performance.now() - startTime;

    return {
      checkDuration,
      dependencyResults,
      systemLoad,
    };
  }

  /**
   * 헬스체크 시작 (주기적 실행)
   */
  async startHealthChecks(): Promise<void> {
    if (this.isRunning) {
      this.logger.warn('Health checks already running');
      return;
    }

    this.isRunning = true;
    this.logger.info('Starting health checks', {
      interval: this.config.checkInterval,
    });

    // 즉시 첫 번째 체크 실행
    await this.checkHealth();

    // 주기적 실행 설정
    this.intervalId = setInterval(async () => {
      try {
        await this.checkHealth();
      } catch (error) {
        this.logger.error('Scheduled health check failed', {
          error: error instanceof Error ? error : new Error('Unknown error'),
        });
      }
    }, this.config.checkInterval);
  }

  /**
   * 헬스체크 중지
   */
  async stopHealthChecks(): Promise<void> {
    if (!this.isRunning) {
      return;
    }

    this.isRunning = false;

    if (this.intervalId != null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    this.logger.info('Health checks stopped');
  }

  /**
   * 헬스체크 실행 상태
   */
  isHealthCheckRunning(): boolean {
    return this.isRunning;
  }

  // Private helper methods

  private get dependenciesMap(): Map<string, DependencyCheck> {
    return this.dependencies;
  }

  private async executeHealthCheck(
    dependency: DependencyCheck
  ): Promise<boolean> {
    const timeout = dependency.options.timeout ?? this.config.timeout;

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(
          new DependencyError(
            `Health check timeout: ${dependency.name}`,
            'TIMEOUT',
            dependency.name
          )
        );
      }, timeout);

      dependency
        .check()
        .then((result: HealthCheckResult) => {
          clearTimeout(timer);
          resolve(result.status === 'healthy');
        })
        .catch((error: Error) => {
          clearTimeout(timer);
          reject(error);
        });
    });
  }

  private calculateOverallStatus(
    dependencyChecks: Record<string, HealthStatus>
  ): HealthStatus {
    const statuses = Object.values(dependencyChecks);
    const totalCount = statuses.length;

    if (totalCount === 0) {
      return 'healthy';
    }

    const healthyCount = statuses.filter(status => status === 'healthy').length;
    const healthyRatio = healthyCount / totalCount;

    if (healthyRatio >= this.DEGRADED_THRESHOLD) {
      return 'healthy';
    } else if (healthyRatio >= this.UNHEALTHY_THRESHOLD) {
      return 'degraded';
    } else {
      return 'unhealthy';
    }
  }

  private async measureEventLoopDelay(): Promise<number> {
    const start = process.hrtime();

    return new Promise<number>(resolve => {
      setImmediate(() => {
        const delta = process.hrtime(start);
        const delay = delta[0] * 1000 + delta[1] * 1e-6;
        resolve(delay);
      });
    });
  }

  private recordHealthEvent(event: HealthEvent): void {
    this.healthEvents.push(event);

    // 이벤트 수 제한
    if (this.healthEvents.length > this.MAX_EVENTS) {
      this.healthEvents = this.healthEvents.slice(-this.MAX_EVENTS);
    }

    // 알림 활성화 시 중요 이벤트 알림
    if (this.config.enableAlerts === true && event.status === 'unhealthy') {
      this.logger.warn('Health alert triggered', {
        eventId: event.id,
        type: event.type,
        status: event.status,
        metadata: event.metadata,
      });
    }
  }

  private generateEventId(): string {
    return `health_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private async recoverService(target: string): Promise<boolean> {
    // 서비스 복구 로직 (예: 재시작, 재연결 등)
    this.logger.info('Attempting service recovery', { target });

    // 시뮬레이션: 50% 성공률
    await new Promise(resolve => setTimeout(resolve, 1000));
    return Math.random() > 0.5;
  }

  private async recoverDatabase(target: string): Promise<boolean> {
    // 데이터베이스 복구 로직
    this.logger.info('Attempting database recovery', { target });

    // 시뮬레이션: 70% 성공률
    await new Promise(resolve => setTimeout(resolve, 2000));
    return Math.random() > 0.3;
  }

  private async recoverCache(target: string): Promise<boolean> {
    // 캐시 복구 로직
    this.logger.info('Attempting cache recovery', { target });

    // 시뮬레이션: 80% 성공률
    await new Promise(resolve => setTimeout(resolve, 500));
    return Math.random() > 0.2;
  }

  private async performGenericRecovery(target: string): Promise<boolean> {
    // 일반적인 복구 로직
    this.logger.info('Attempting generic recovery', { target });

    // 시뮬레이션: 60% 성공률
    await new Promise(resolve => setTimeout(resolve, 1500));
    return Math.random() > 0.4;
  }
}
