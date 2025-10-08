import {
  createUserSession,
  addAnalysisRecord,
  updateUiSettings,
  updateDataConsent,
  isSessionValid,
  touchSession,
} from '../models/UserSession';
import type {
  IUserSession,
  IAnalysisRecord,
  IUiSettings,
  IDataConsent,
  ISessionUserFeedback,
} from '../models/UserSession';
import { randomUUID } from 'crypto';

/**
 * 메모리 기반 세션 저장소 인터페이스
 */
interface SessionStore {
  /** sessionId -> UserSession 매핑 */
  sessions: Map<string, IUserSession>;
  /** 마지막 정리 작업 시간 */
  lastCleanup: Date;
}

/**
 * 세션 통계 정보
 */
export interface SessionStatistics {
  /** 현재 활성 세션 수 */
  activeSessions: number;
  /** 총 분석 수행 횟수 */
  totalAnalyses: number;
  /** 오늘 생성된 세션 수 */
  todayNewSessions: number;
  /** 마지막 정리 작업 시간 */
  lastCleanupAt: Date;
  /** 메모리 사용량 (추정치) */
  estimatedMemoryUsage: number;
}

/**
 * 사용자 세션 관리 서비스
 *
 * 의도: 프라이버시 우선 메모리 기반 세션 관리
 * 전제: 4시간 타임아웃, 서버 재시작 시 초기화, 100개 분석 기록 제한
 * 한계: 영구 저장소 없음, 메모리 기반으로 서버 재시작 시 모든 세션 초기화
 */
export class UserSessionService {
  private readonly store: SessionStore;
  private cleanupInterval: NodeJS.Timeout | null = null;
  private readonly CLEANUP_INTERVAL_MS = 30 * 60 * 1000; // 30분
  private readonly SESSION_TIMEOUT_HOURS = 4;
  private readonly MAX_ANALYSIS_RECORDS = 100;

  constructor() {
    this.store = {
      sessions: new Map(),
      lastCleanup: new Date(),
    };

    this.startCleanupInterval();
  }

  /**
   * 새로운 사용자 세션을 생성합니다.
   *
   * @returns 생성된 세션의 sessionId와 세션 데이터
   */
  async createSession(): Promise<{ sessionId: string; session: IUserSession }> {
    const session = createUserSession();

    try {
      // 성능 추적 시작
      const startTime = Date.now();

      this.store.sessions.set(session.sessionId, session);

      // 성능 검증 (100ms 이내)
      const duration = Date.now() - startTime;
      if (duration > 100) {
        console.warn(`세션 생성이 성능 기준을 초과했습니다: ${duration}ms`);
      }

      return {
        sessionId: session.sessionId,
        session,
      };
    } catch (error) {
      console.error('세션 생성 중 오류 발생:', error);
      throw new Error('세션 생성에 실패했습니다');
    }
  }

  /**
   * 세션 ID로 세션을 조회합니다.
   *
   * @param sessionId 클라이언트 세션 ID
   * @returns 세션 데이터 또는 null
   */
  async getSession(sessionId: Readonly<string>): Promise<IUserSession | null> {
    try {
      const startTime = Date.now();

      if (!this.isValidUUID(sessionId)) {
        return null;
      }

      const session = this.store.sessions.get(sessionId);

      if (session == null) {
        return null;
      }

      // 세션 유효성 검증
      if (!isSessionValid(session, this.SESSION_TIMEOUT_HOURS)) {
        await this.deleteSession(sessionId);
        return null;
      }

      // 성능 검증
      const duration = Date.now() - startTime;
      if (duration > 100) {
        console.warn(`세션 조회가 성능 기준을 초과했습니다: ${duration}ms`);
      }

      return session;
    } catch (error) {
      console.error('세션 조회 중 오류 발생:', error);
      return null;
    }
  }

  /**
   * 세션의 활동 시간을 업데이트합니다.
   *
   * @param sessionId 클라이언트 세션 ID
   * @returns 업데이트된 세션 또는 null
   */
  async touchSession(
    sessionId: Readonly<string>
  ): Promise<IUserSession | null> {
    try {
      const startTime = Date.now();

      const session = await this.getSession(sessionId);
      if (session == null) {
        return null;
      }

      const updatedSession = touchSession(session);
      this.store.sessions.set(sessionId, updatedSession);

      // 성능 검증
      const duration = Date.now() - startTime;
      if (duration > 100) {
        console.warn(`세션 터치가 성능 기준을 초과했습니다: ${duration}ms`);
      }

      return updatedSession;
    } catch (error) {
      console.error('세션 터치 중 오류 발생:', error);
      return null;
    }
  }

  /**
   * 세션을 검증합니다 (존재 여부와 유효성).
   *
   * @param sessionId 클라이언트 세션 ID
   * @returns 세션이 유효한지 여부
   */
  async validateSession(sessionId: Readonly<string>): Promise<boolean> {
    try {
      const session = await this.getSession(sessionId);
      return session !== null;
    } catch (error) {
      console.error('세션 검증 중 오류 발생:', error);
      return false;
    }
  }

  /**
   * 세션에 분석 기록을 추가합니다.
   *
   * @param sessionId 클라이언트 세션 ID
   * @param record 분석 기록
   * @returns 업데이트된 세션 또는 null
   */
  async addAnalysisRecord(
    sessionId: string,
    record: IAnalysisRecord
  ): Promise<IUserSession | null> {
    try {
      const startTime = Date.now();

      const session = await this.getSession(sessionId);
      if (session == null) {
        return null;
      }

      // 분석 기록 개수 제한 검증
      if (session.analysisHistory.length >= this.MAX_ANALYSIS_RECORDS) {
        console.warn(
          `세션 ${sessionId}의 분석 기록이 최대 개수(${this.MAX_ANALYSIS_RECORDS})에 도달했습니다`
        );
      }

      const updatedSession = addAnalysisRecord(session, record);
      this.store.sessions.set(sessionId, updatedSession);

      // 성능 검증
      const duration = Date.now() - startTime;
      if (duration > 100) {
        console.warn(
          `분석 기록 추가가 성능 기준을 초과했습니다: ${duration}ms`
        );
      }

      return updatedSession;
    } catch (error) {
      console.error('분석 기록 추가 중 오류 발생:', error);
      return null;
    }
  }

  /**
   * 세션의 UI 설정을 업데이트합니다.
   *
   * @param sessionId 클라이언트 세션 ID
   * @param settings 업데이트할 UI 설정 (부분 업데이트 가능)
   * @returns 업데이트된 세션 또는 null
   */
  async updateUiSettings(
    sessionId: string,
    settings: Partial<IUiSettings>
  ): Promise<IUserSession | null> {
    try {
      const startTime = Date.now();

      const session = await this.getSession(sessionId);
      if (session == null) {
        return null;
      }

      const updatedSession = updateUiSettings(session, settings);
      this.store.sessions.set(sessionId, updatedSession);

      // 성능 검증
      const duration = Date.now() - startTime;
      if (duration > 100) {
        console.warn(
          `UI 설정 업데이트가 성능 기준을 초과했습니다: ${duration}ms`
        );
      }

      return updatedSession;
    } catch (error) {
      console.error('UI 설정 업데이트 중 오류 발생:', error);
      return null;
    }
  }

  /**
   * 세션의 데이터 동의 정보를 업데이트합니다.
   *
   * @param sessionId 클라이언트 세션 ID
   * @param consent 업데이트할 동의 정보 (부분 업데이트 가능)
   * @returns 업데이트된 세션 또는 null
   */
  async updateDataConsent(
    sessionId: string,
    consent: Partial<IDataConsent>
  ): Promise<IUserSession | null> {
    try {
      const startTime = Date.now();

      const session = await this.getSession(sessionId);
      if (session == null) {
        return null;
      }

      const updatedSession = updateDataConsent(session, consent);
      this.store.sessions.set(sessionId, updatedSession);

      // 성능 검증
      const duration = Date.now() - startTime;
      if (duration > 100) {
        console.warn(
          `데이터 동의 업데이트가 성능 기준을 초과했습니다: ${duration}ms`
        );
      }

      return updatedSession;
    } catch (error) {
      console.error('데이터 동의 업데이트 중 오류 발생:', error);
      return null;
    }
  }

  /**
   * 분석 기록에 사용자 피드백을 추가합니다.
   *
   * @param sessionId 클라이언트 세션 ID
   * @param analysisId 분석 결과 ID
   * @param feedback 사용자 피드백
   * @returns 업데이트된 세션 또는 null
   */
  async addUserFeedback(
    sessionId: string,
    analysisId: string,
    feedback: Omit<ISessionUserFeedback, 'id' | 'analysisId' | 'submittedAt'>
  ): Promise<IUserSession | null> {
    try {
      const startTime = Date.now();

      const session = await this.getSession(sessionId);
      if (session == null) {
        return null;
      }

      // 해당 분석 기록 찾기
      const recordIndex = session.analysisHistory.findIndex(
        record => record.analysisId === analysisId
      );
      if (recordIndex === -1) {
        console.warn(
          `세션 ${sessionId}에서 분석 ID ${analysisId}를 찾을 수 없습니다`
        );
        return null;
      }

      // 피드백 생성
      const userFeedback: ISessionUserFeedback = {
        id: randomUUID(),
        analysisId,
        ...feedback,
        submittedAt: new Date(),
      };

      // 분석 기록 업데이트
      const updatedHistory = [...session.analysisHistory];
      const existingRecord = updatedHistory[recordIndex];
      if (existingRecord != null) {
        updatedHistory[recordIndex] = {
          analysisId: existingRecord.analysisId,
          timestamp: existingRecord.timestamp,
          textLength: existingRecord.textLength,
          aiProbability: existingRecord.aiProbability,
          mode: existingRecord.mode,
          userFeedback,
        };
      }

      const updatedSession: IUserSession = {
        ...session,
        analysisHistory: updatedHistory,
        lastAccessedAt: new Date(),
      };

      this.store.sessions.set(sessionId, updatedSession);

      // 성능 검증
      const duration = Date.now() - startTime;
      if (duration > 100) {
        console.warn(
          `사용자 피드백 추가가 성능 기준을 초과했습니다: ${duration}ms`
        );
      }

      return updatedSession;
    } catch (error) {
      console.error('사용자 피드백 추가 중 오류 발생:', error);
      return null;
    }
  }

  /**
   * 세션을 삭제합니다.
   *
   * @param sessionId 클라이언트 세션 ID
   * @returns 삭제 성공 여부
   */
  async deleteSession(sessionId: Readonly<string>): Promise<boolean> {
    try {
      const startTime = Date.now();

      const deleted = this.store.sessions.delete(sessionId);

      // 성능 검증
      const duration = Date.now() - startTime;
      if (duration > 100) {
        console.warn(`세션 삭제가 성능 기준을 초과했습니다: ${duration}ms`);
      }

      return deleted;
    } catch (error) {
      console.error('세션 삭제 중 오류 발생:', error);
      return false;
    }
  }

  /**
   * 만료된 세션들을 정리합니다.
   *
   * @returns 정리된 세션 수
   */
  async cleanupExpiredSessions(): Promise<number> {
    try {
      const startTime = Date.now();
      let cleanedCount = 0;

      const sessionEntries = Array.from(this.store.sessions.entries());
      for (const [sessionId, session] of sessionEntries) {
        if (!isSessionValid(session, this.SESSION_TIMEOUT_HOURS)) {
          this.store.sessions.delete(sessionId);
          cleanedCount++;
        }
      }

      this.store.lastCleanup = new Date();

      // 성능 검증 (500ms 이내)
      const duration = Date.now() - startTime;
      if (duration > 500) {
        console.warn(`세션 정리가 성능 기준을 초과했습니다: ${duration}ms`);
      }

      if (cleanedCount > 0) {
        console.info(`${cleanedCount}개의 만료된 세션을 정리했습니다`);
      }

      return cleanedCount;
    } catch (error) {
      console.error('세션 정리 중 오류 발생:', error);
      return 0;
    }
  }

  /**
   * 세션 통계를 조회합니다.
   *
   * @returns 세션 통계 정보
   */
  async getStatistics(): Promise<SessionStatistics> {
    try {
      const now = new Date();
      const todayStart = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
      );

      let totalAnalyses = 0;
      let todayNewSessions = 0;
      let estimatedMemoryUsage = 0;

      const sessions = Array.from(this.store.sessions.values());
      for (const session of sessions) {
        // 총 분석 수 계산
        totalAnalyses += session.analysisHistory.length;

        // 오늘 생성된 세션 수 계산
        if (session.createdAt >= todayStart) {
          todayNewSessions++;
        }

        // 메모리 사용량 추정 (대략적)
        estimatedMemoryUsage += this.estimateSessionMemoryUsage(session);
      }

      return {
        activeSessions: this.store.sessions.size,
        totalAnalyses,
        todayNewSessions,
        lastCleanupAt: this.store.lastCleanup,
        estimatedMemoryUsage,
      };
    } catch (error) {
      console.error('세션 통계 조회 중 오류 발생:', error);
      return {
        activeSessions: 0,
        totalAnalyses: 0,
        todayNewSessions: 0,
        lastCleanupAt: this.store.lastCleanup,
        estimatedMemoryUsage: 0,
      };
    }
  }

  /**
   * 모든 세션을 초기화합니다 (개발/테스트용).
   *
   * @returns 삭제된 세션 수
   */
  async clearAllSessions(): Promise<number> {
    try {
      const count = this.store.sessions.size;
      this.store.sessions.clear();
      this.store.lastCleanup = new Date();

      console.info(`모든 세션(${count}개)을 초기화했습니다`);
      return count;
    } catch (error) {
      console.error('세션 초기화 중 오류 발생:', error);
      return 0;
    }
  }

  /**
   * 서비스를 종료하고 정리 작업을 수행합니다.
   */
  async shutdown(): Promise<void> {
    try {
      if (this.cleanupInterval) {
        clearInterval(this.cleanupInterval);
        this.cleanupInterval = null;
      }

      // 마지막 정리 작업 수행
      await this.cleanupExpiredSessions();

      console.info('UserSessionService가 정상적으로 종료되었습니다');
    } catch (error) {
      console.error('UserSessionService 종료 중 오류 발생:', error);
    }
  }

  // =============================================================================
  // Private 메서드
  // =============================================================================

  /**
   * 자동 정리 작업 인터벌을 시작합니다.
   */
  private startCleanupInterval(): void {
    this.cleanupInterval = setInterval(async () => {
      await this.cleanupExpiredSessions();
    }, this.CLEANUP_INTERVAL_MS);

    console.info(
      `세션 자동 정리가 시작되었습니다 (${this.CLEANUP_INTERVAL_MS / 1000}초 간격)`
    );
  }

  /**
   * UUID 형식인지 검증합니다.
   */
  private isValidUUID(uuid: Readonly<string>): boolean {
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
  }

  /**
   * 세션의 메모리 사용량을 추정합니다.
   */
  private estimateSessionMemoryUsage(session: Readonly<IUserSession>): number {
    // JSON 문자열 길이로 대략적인 메모리 사용량 추정
    try {
      const jsonString = JSON.stringify(session);
      return jsonString.length * 2; // UTF-16이므로 x2
    } catch {
      return 1000; // 기본값 (1KB)
    }
  }
}

/**
 * UserSessionService 싱글톤 인스턴스
 */
let userSessionServiceInstance: UserSessionService | null = null;

/**
 * UserSessionService 싱글톤 인스턴스를 반환합니다.
 */
export function getUserSessionService(): UserSessionService {
  if (!userSessionServiceInstance) {
    userSessionServiceInstance = new UserSessionService();
  }
  return userSessionServiceInstance;
}

/**
 * UserSessionService를 종료합니다 (주로 테스트용).
 */
export async function shutdownUserSessionService(): Promise<void> {
  if (userSessionServiceInstance) {
    await userSessionServiceInstance.shutdown();
    userSessionServiceInstance = null;
  }
}
