/**
 * Configuration Service Contract
 * T030: 설정 관리 계약 테스트
 *
 * 헌법 준수:
 * - 보안 설정: 민감 정보 암호화, 설정 검증
 * - 성능 목표: 설정 로드 ≤500ms
 * - 운영 안정성: 동적 재로드, 환경별 설정
 */

export interface ConfigurationOptions {
  /** 환경 타입 (development, test, production) */
  environment: 'development' | 'test' | 'production';
  /** 설정 파일 경로들 */
  configPaths?: string[];
  /** 암호화 키 */
  encryptionKey?: string;
  /** 동적 재로드 활성화 */
  enableReload?: boolean;
  /** 캐시 만료 시간 (ms) */
  cacheTtl?: number;
}

export interface ConfigurationMetrics {
  /** 설정 로드 시간 (ms) */
  loadTime: number;
  /** 마지막 로드 시각 */
  lastLoaded: Date;
  /** 로드 성공률 */
  successRate: number;
  /** 캐시 적중률 */
  cacheHitRate: number;
  /** 검증 실패 횟수 */
  validationFailures: number;
}

export interface ConfigurationEvents {
  /** 설정 로드 완료 */
  'config:loaded': (config: Record<string, unknown>) => void;
  /** 설정 변경 감지 */
  'config:changed': (key: string, oldValue: unknown, newValue: unknown) => void;
  /** 설정 검증 실패 */
  'config:validation-failed': (errors: string[]) => void;
  /** 설정 로드 오류 */
  'config:load-error': (error: Error) => void;
  /** 암호화/복호화 오류 */
  'config:encryption-error': (key: string, error: Error) => void;
}

export interface ConfigurationService {
  /**
   * 설정 서비스 초기화
   * 성능 목표: ≤500ms
   */
  initialize(options: Readonly<ConfigurationOptions>): Promise<void>;

  /**
   * 설정값 조회
   * @param key 설정 키 (점 표기법 지원: 'database.host')
   * @param defaultValue 기본값
   */
  get<T = unknown>(key: string, defaultValue?: T): T;

  /**
   * 설정값 설정 (런타임)
   * @param key 설정 키
   * @param value 설정값
   * @param persist 파일에 영구 저장 여부
   */
  set(key: string, value: unknown, persist?: boolean): Promise<void>;

  /**
   * 민감 정보 암호화하여 저장
   * @param key 설정 키
   * @param value 암호화할 값
   */
  setSecure(key: string, value: string): Promise<void>;

  /**
   * 민감 정보 복호화하여 조회
   * @param key 설정 키
   */
  getSecure(key: Readonly<string>): string | null;

  /**
   * 설정 존재 여부 확인
   * @param key 설정 키
   */
  has(key: Readonly<string>): boolean;

  /**
   * 환경별 설정 조회
   * @param environment 환경 타입
   */
  getEnvironmentConfig(environment: Readonly<string>): Record<string, unknown>;

  /**
   * 모든 설정 조회 (보안 정보 제외)
   */
  getAll(): Record<string, unknown>;

  /**
   * 설정 파일 다시 로드
   * 성능 목표: ≤500ms
   */
  reload(): Promise<void>;

  /**
   * 설정 검증
   * @param schema 검증 스키마
   */
  validate(schema: Record<string, unknown>): Promise<boolean>;

  /**
   * 설정 변경 감시 시작
   * @param paths 감시할 파일 경로들
   */
  watchChanges(paths: Readonly<string[]>): Promise<void>;

  /**
   * 설정 변경 감시 중지
   */
  stopWatching(): Promise<void>;

  /**
   * 설정 백업
   * @param backupPath 백업 파일 경로
   */
  backup(backupPath: Readonly<string>): Promise<void>;

  /**
   * 설정 복원
   * @param backupPath 백업 파일 경로
   */
  restore(backupPath: Readonly<string>): Promise<void>;

  /**
   * 서비스 메트릭 조회
   */
  getMetrics(): ConfigurationMetrics;

  /**
   * 이벤트 구독
   */
  on<K extends keyof ConfigurationEvents>(
    event: K,
    listener: ConfigurationEvents[K]
  ): void;

  /**
   * 이벤트 구독 해제
   */
  off<K extends keyof ConfigurationEvents>(
    event: K,
    listener: ConfigurationEvents[K]
  ): void;

  /**
   * 서비스 종료
   */
  shutdown(): Promise<void>;
}
