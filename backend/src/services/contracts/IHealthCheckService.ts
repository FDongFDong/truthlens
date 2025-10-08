/**
 * Health Check Service Contract
 * T032: 헬스체크 및 메트릭 계약 테스트
 *
 * 헌법 준수:
 * - 성능 목표: 헬스체크 ≤100ms
 * - 운영 안정성: 자동 복구, 고가용성
 * - 모니터링: 실시간 메트릭, 알림, 대시보드
 */

export type HealthStatus = 'healthy' | 'degraded' | 'unhealthy' | 'unknown';

export interface HealthCheckOptions {
  /** 체크 간격 (ms) */
  interval: number;
  /** 타임아웃 (ms) - 기본 100ms */
  timeout?: number;
  /** 재시도 횟수 */
  retries?: number;
  /** 실패 임계값 */
  failureThreshold?: number;
  /** 성공 임계값 */
  successThreshold?: number;
  /** 자동 복구 활성화 */
  enableAutoRecover?: boolean;
}

export interface DependencyCheck {
  /** 의존성 이름 */
  name: string;
  /** 체크 타입 */
  type:
    | 'database'
    | 'redis'
    | 'api'
    | 'filesystem'
    | 'memory'
    | 'cpu'
    | 'disk'
    | 'network';
  /** 체크 함수 */
  check: () => Promise<HealthCheckResult>;
  /** 체크 옵션 */
  options: HealthCheckOptions;
  /** 중요도 (critical은 전체 상태에 영향) */
  criticality: 'critical' | 'major' | 'minor';
}

export interface HealthCheckResult {
  /** 상태 */
  status: HealthStatus;
  /** 응답 시간 (ms) */
  responseTime: number;
  /** 상세 정보 */
  details?: Record<string, unknown>;
  /** 에러 메시지 */
  error?: string;
  /** 타임스탬프 */
  timestamp: Date;
  /** 메타데이터 */
  metadata?: Record<string, unknown>;
}

export interface SystemMetrics {
  /** CPU 사용률 (%) */
  cpuUsage: number;
  /** 메모리 사용률 (%) */
  memoryUsage: number;
  /** 디스크 사용률 (%) */
  diskUsage: number;
  /** 네트워크 I/O */
  networkIO: {
    bytesIn: number;
    bytesOut: number;
    packetsIn: number;
    packetsOut: number;
  };
  /** 활성 연결 수 */
  activeConnections: number;
  /** 평균 응답 시간 (ms) */
  avgResponseTime: number;
  /** 초당 요청 수 */
  requestsPerSecond: number;
  /** 에러율 (%) */
  errorRate: number;
}

export interface HealthReport {
  /** 전체 상태 */
  status: HealthStatus;
  /** 마지막 체크 시간 */
  timestamp: Date;
  /** 가동 시간 (초) */
  uptime: number;
  /** 버전 정보 */
  version: string;
  /** 환경 정보 */
  environment: string;
  /** 시스템 메트릭 */
  metrics: SystemMetrics;
  /** 의존성 상태 */
  dependencies: Record<string, HealthCheckResult>;
  /** 체크 요약 */
  summary: {
    total: number;
    healthy: number;
    degraded: number;
    unhealthy: number;
    unknown: number;
  };
}

export interface AlertRule {
  /** 규칙 이름 */
  name: string;
  /** 조건 */
  condition: string;
  /** 임계값 */
  threshold: number;
  /** 심각도 */
  severity: 'low' | 'medium' | 'high' | 'critical';
  /** 알림 채널 */
  channels: string[];
  /** 쿨다운 시간 (초) */
  cooldown: number;
  /** 활성화 여부 */
  enabled: boolean;
}

export interface AlertEvent {
  /** 알림 ID */
  id: string;
  /** 규칙 이름 */
  ruleName: string;
  /** 심각도 */
  severity: 'low' | 'medium' | 'high' | 'critical';
  /** 메시지 */
  message: string;
  /** 현재 값 */
  currentValue: number;
  /** 임계값 */
  threshold: number;
  /** 발생 시간 */
  timestamp: Date;
  /** 상태 (firing, resolved) */
  status: 'firing' | 'resolved';
  /** 메타데이터 */
  metadata?: Record<string, unknown>;
}

export interface HealthCheckEvents {
  /** 상태 변경 */
  'health:status-changed': (
    oldStatus: HealthStatus,
    newStatus: HealthStatus
  ) => void;
  /** 의존성 실패 */
  'health:dependency-failed': (name: string, result: HealthCheckResult) => void;
  /** 의존성 복구 */
  'health:dependency-recovered': (
    name: string,
    result: HealthCheckResult
  ) => void;
  /** 알림 발생 */
  'health:alert': (alert: AlertEvent) => void;
  /** 메트릭 임계값 초과 */
  'health:threshold-exceeded': (
    metric: string,
    value: number,
    threshold: number
  ) => void;
  /** 자동 복구 시도 */
  'health:auto-recovery-attempt': (dependency: string, attempt: number) => void;
}

export interface HealthCheckService {
  /**
   * 헬스체크 서비스 초기화
   */
  initialize(options?: {
    enableMetrics?: boolean;
    enableAlerts?: boolean;
    metricsInterval?: number;
  }): Promise<void>;

  /**
   * 의존성 등록
   */
  registerDependency(dependency: Readonly<DependencyCheck>): void;

  /**
   * 의존성 제거
   */
  unregisterDependency(name: Readonly<string>): void;

  /**
   * 전체 헬스체크 수행
   * 성능 목표: ≤100ms
   */
  check(): Promise<HealthReport>;

  /**
   * 특정 의존성 체크
   */
  checkDependency(name: Readonly<string>): Promise<HealthCheckResult>;

  /**
   * 현재 상태 조회 (캐시된 결과)
   */
  getStatus(): HealthReport;

  /**
   * 시스템 메트릭 수집
   */
  collectMetrics(): Promise<SystemMetrics>;

  /**
   * 라이브니스 프로브 (기본 생존 확인)
   * 성능 목표: ≤50ms
   */
  liveness(): Promise<{ status: 'ok' | 'error'; timestamp: Date }>;

  /**
   * 레디니스 프로브 (서비스 준비 상태)
   * 성능 목표: ≤100ms
   */
  readiness(): Promise<{
    status: 'ready' | 'not-ready';
    dependencies: string[];
    timestamp: Date;
  }>;

  /**
   * 스타트업 프로브 (초기화 완료 여부)
   */
  startup(): Promise<{
    status: 'started' | 'starting';
    services: string[];
    timestamp: Date;
  }>;

  /**
   * 자동 복구 실행
   */
  attemptRecovery(dependency: Readonly<string>): Promise<boolean>;

  /**
   * 알림 규칙 추가
   */
  addAlertRule(rule: Readonly<AlertRule>): void;

  /**
   * 알림 규칙 제거
   */
  removeAlertRule(name: Readonly<string>): void;

  /**
   * 알림 규칙 목록 조회
   */
  getAlertRules(): AlertRule[];

  /**
   * 활성 알림 조회
   */
  getActiveAlerts(): AlertEvent[];

  /**
   * 알림 해제
   */
  resolveAlert(alertId: Readonly<string>): void;

  /**
   * 헬스체크 기록 조회
   * @param dependency 의존성 이름 (선택사항)
   * @param timeRange 시간 범위 (시간)
   */
  getHealthHistory(
    dependency?: string,
    timeRange?: number
  ): Promise<HealthCheckResult[]>;

  /**
   * 가동 시간 통계 조회
   */
  getUptimeStatistics(): Promise<{
    uptime: number;
    downtimeEvents: Array<{
      start: Date;
      end: Date;
      duration: number;
      reason: string;
    }>;
    availability: number;
  }>;

  /**
   * 성능 벤치마크 실행
   */
  benchmark(): Promise<{
    checkDuration: number;
    dependencyResults: Record<string, number>;
    systemLoad: SystemMetrics;
  }>;

  /**
   * 헬스체크 시작 (주기적 실행)
   */
  start(): Promise<void>;

  /**
   * 헬스체크 중지
   */
  stop(): Promise<void>;

  /**
   * 긴급 정지 모드 (장애 격리)
   */
  emergencyShutdown(reason: Readonly<string>): Promise<void>;

  /**
   * 이벤트 구독
   */
  on<K extends keyof HealthCheckEvents>(
    event: K,
    listener: HealthCheckEvents[K]
  ): void;

  /**
   * 이벤트 구독 해제
   */
  off<K extends keyof HealthCheckEvents>(
    event: K,
    listener: HealthCheckEvents[K]
  ): void;

  /**
   * 서비스 종료
   */
  shutdown(): Promise<void>;
}
