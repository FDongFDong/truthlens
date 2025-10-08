/**
 * CachingService 계약 인터페이스
 * T024: 캐싱 서비스 및 성능 최적화 계약 정의
 */
import { z } from 'zod';

/**
 * 캐시 엔트리 스키마
 */
export const CacheEntrySchema = z.object({
  key: z.string().min(1, '캐시 키는 필수입니다'),
  value: z.unknown(),
  ttl: z.number().positive('TTL은 양수여야 합니다').optional(),
  tags: z.array(z.string()).default([]),
  metadata: z.object({
    createdAt: z.date(),
    accessCount: z.number().nonnegative(),
    lastAccessed: z.date(),
    size: z.number().nonnegative(),
  }),
});

export type CacheEntry = z.infer<typeof CacheEntrySchema>;

/**
 * 캐시 설정 스키마
 */
export const CacheConfigSchema = z.object({
  maxMemoryMB: z.number().positive().default(256),
  defaultTTL: z.number().positive().default(3600), // 1시간
  maxKeyLength: z.number().positive().default(250),
  maxValueSizeMB: z.number().positive().default(10),
  evictionPolicy: z.enum(['lru', 'lfu', 'ttl', 'random']).default('lru'),
  compressionEnabled: z.boolean().default(true),
  persistenceEnabled: z.boolean().default(false),
  replicationEnabled: z.boolean().default(false),
  maxSize: z.number().positive().optional(),
  cleanupInterval: z.number().positive().default(300000).optional(), // 5 minutes
});

export type CacheConfig = z.infer<typeof CacheConfigSchema>;

/**
 * 캐시 통계 정보
 */
export interface CacheStats {
  /** 총 캐시 히트 수 */
  totalHits: number;
  /** 총 캐시 미스 수 */
  totalMisses: number;
  /** 캐시 히트율 (0-1) */
  hitRate: number;
  /** 현재 캐시된 엔트리 수 */
  entryCount: number;
  /** 사용 중인 메모리 (MB) */
  memoryUsageMB: number;
  /** 메모리 사용률 (0-1) */
  memoryUtilization: number;
  /** 평균 응답 시간 (밀리초) */
  averageResponseTime: number;
  /** 만료된 엔트리 수 */
  expiredEntries: number;
  /** 제거된 엔트리 수 */
  evictedEntries: number;
}

/**
 * 캐시 성능 계약
 */
export interface CachePerformanceContract {
  /** 캐시 히트 시 최대 응답 시간 (밀리초) */
  readonly CACHE_HIT_MAX_TIME: 50;
  /** 캐시 미스 시 최대 응답 시간 (밀리초) */
  readonly CACHE_MISS_MAX_TIME: 100;
  /** 캐시 설정 시 최대 응답 시간 (밀리초) */
  readonly CACHE_SET_MAX_TIME: 100;
  /** 캐시 삭제 시 최대 응답 시간 (밀리초) */
  readonly CACHE_DELETE_MAX_TIME: 50;
  /** 최소 캐시 히트율 임계값 */
  readonly MIN_CACHE_HIT_RATE: 0.8;
  /** 메모리 사용률 경고 임계값 */
  readonly MEMORY_WARNING_THRESHOLD: 0.8;
  /** 메모리 사용률 위험 임계값 */
  readonly MEMORY_CRITICAL_THRESHOLD: 0.95;
}

/**
 * 캐시 신뢰성 계약
 */
export interface CacheReliabilityContract {
  /** 캐시 일관성 보장 */
  readonly CONSISTENCY_GUARANTEED: true;
  /** 동시성 안전성 보장 */
  readonly THREAD_SAFE: true;
  /** 메모리 누수 방지 보장 */
  readonly MEMORY_LEAK_PROTECTED: true;
  /** 캐시 내용 무결성 보장 */
  readonly DATA_INTEGRITY_ASSURED: true;
}

/**
 * CachingService 계약 인터페이스
 */
export interface CachingService
  extends CachePerformanceContract,
    CacheReliabilityContract {
  /**
   * 캐시에서 값 조회
   * @param key 캐시 키
   * @returns 캐시된 값 (없으면 null)
   * @throws {CacheError} 캐시 조회 오류 시
   */
  get<T = unknown>(key: string): Promise<T | null>;

  /**
   * 캐시에 값 저장
   * @param key 캐시 키
   * @param value 저장할 값
   * @param ttl TTL (초, 선택적)
   * @param tags 태그 목록 (선택적)
   * @throws {CacheError} 캐시 저장 오류 시
   */
  set<T = unknown>(
    key: string,
    value: T,
    ttl?: number,
    tags?: string[]
  ): Promise<void>;

  /**
   * 캐시에서 값 삭제
   * @param key 캐시 키
   * @returns 삭제 성공 여부
   * @throws {CacheError} 캐시 삭제 오류 시
   */
  delete(key: Readonly<string>): Promise<boolean>;

  /**
   * 태그별 캐시 일괄 삭제
   * @param tags 삭제할 태그 목록
   * @returns 삭제된 엔트리 수
   * @throws {CacheError} 캐시 삭제 오류 시
   */
  deleteByTags(tags: Readonly<string[]>): Promise<number>;

  /**
   * 캐시 존재 여부 확인
   * @param key 캐시 키
   * @returns 존재 여부
   * @throws {CacheError} 캐시 확인 오류 시
   */
  exists(key: Readonly<string>): Promise<boolean>;

  /**
   * 캐시 TTL 갱신
   * @param key 캐시 키
   * @param ttl 새로운 TTL (초)
   * @returns 갱신 성공 여부
   * @throws {CacheError} TTL 갱신 오류 시
   */
  updateTTL(key: string, ttl: number): Promise<boolean>;

  /**
   * 캐시 전체 초기화
   * @throws {CacheError} 캐시 초기화 오류 시
   */
  clear(): Promise<void>;

  /**
   * 만료된 엔트리 정리
   * @returns 정리된 엔트리 수
   * @throws {CacheError} 정리 오류 시
   */
  cleanup(): Promise<number>;

  /**
   * 캐시 통계 조회
   * @returns 캐시 사용 통계
   */
  getStats(): Promise<ICacheStats>;

  /**
   * 캐시 설정 조회
   * @returns 현재 캐시 설정
   */
  getConfig(): Promise<CacheConfig>;

  /**
   * 캐시 설정 변경
   * @param config 새로운 설정
   * @throws {CacheError} 설정 변경 오류 시
   */
  updateConfig(config: Readonly<Partial<CacheConfig>>): Promise<void>;

  /**
   * 캐시 상태 확인
   * @returns 캐시 서비스 가용 여부
   */
  isHealthy(): Promise<boolean>;

  /**
   * 캐시 워밍업 (사전 데이터 로딩)
   * @param entries 사전 로딩할 엔트리 목록
   * @returns 로딩된 엔트리 수
   * @throws {CacheError} 워밍업 오류 시
   */
  warmup(
    entries: Array<{ key: string; value: unknown; ttl?: number }>
  ): Promise<number>;

  /**
   * 캐시 키 패턴 검색
   * @param pattern 검색 패턴 (glob 스타일)
   * @returns 매칭되는 키 목록
   * @throws {CacheError} 검색 오류 시
   */
  findKeys(pattern: Readonly<string>): Promise<string[]>;

  /**
   * 캐시 백업
   * @param destination 백업 대상
   * @returns 백업된 엔트리 수
   * @throws {CacheError} 백업 오류 시
   */
  backup(destination: Readonly<string>): Promise<number>;

  /**
   * 캐시 복원
   * @param source 복원 소스
   * @returns 복원된 엔트리 수
   * @throws {CacheError} 복원 오류 시
   */
  restore(source: Readonly<string>): Promise<number>;

  /**
   * 분산 캐시 동기화
   * @returns 동기화 성공 여부
   * @throws {CacheError} 동기화 오류 시
   */
  sync(): Promise<boolean>;
}

/**
 * 캐시 에러 타입들
 */
export class CacheError extends Error {
  constructor(
    message: string,
    public operation?: string,
    public key?: string
  ) {
    super(message);
    this.name = 'CacheError';
  }
}

export class CacheCapacityError extends Error {
  constructor(
    message: string,
    public currentSize?: number,
    public maxSize?: number
  ) {
    super(message);
    this.name = 'CacheCapacityError';
  }
}

export class CacheConfigurationError extends Error {
  constructor(
    message: string,
    public configKey?: string
  ) {
    super(message);
    this.name = 'CacheConfigurationError';
  }
}

/**
 * 캐시 이벤트 타입
 */
export interface CacheEvents {
  hit: { key: string; value: unknown; responseTime: number };
  miss: { key: string; responseTime: number };
  set: { key: string; size: number; ttl?: number };
  delete: { key: string; reason: 'manual' | 'expired' | 'evicted' };
  clear: { entryCount: number };
  error: { operation: string; error: Error; key?: string };
  warning: { type: 'memory' | 'performance'; message: string; value: number };
}

// I-prefix 타입 별칭 (하위 호환성)
export type ICachingService = CachingService;
export type ICacheEntry = CacheEntry;
export type ICacheConfig = CacheConfig;
export type ICacheStats = CacheStats;
export type ICachePerformanceContract = CachePerformanceContract;
export type ICacheReliabilityContract = CacheReliabilityContract;
export type ICacheEvents = CacheEvents;
