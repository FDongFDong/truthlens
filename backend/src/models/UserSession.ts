import { z } from 'zod';
import { randomUUID } from 'crypto';

/**
 * 세션 내 사용자 피드백 (UserFeedback과는 별개의 간소화된 버전)
 */
export interface SessionUserFeedback {
  id: string;
  analysisId: string;
  type: 'accuracy' | 'suggestion' | 'performance' | 'general';
  rating: 1 | 2 | 3 | 4 | 5;
  comment?: string | undefined;
  actualAiGenerated?: boolean | undefined;
  submittedAt: Date;
}

/**
 * 분석 기록 인터페이스
 *
 * 의도: 세션 내 분석 기록 관리 (원문 텍스트 미저장)
 * 전제: 프라이버시 보호를 위해 텍스트 해시와 길이만 저장
 * 한계: 최대 100개 기록으로 제한하여 메모리 최적화
 */
export interface AnalysisRecord {
  /** 분석 결과 ID (AnalysisResult 참조) */
  analysisId: string;

  /** 분석 수행 시각 */
  timestamp: Date;

  /** 분석된 텍스트 길이 (원문 미저장) */
  textLength: number;

  /** AI 작성 확률 (0-100%) */
  aiProbability: number;

  /** 사용된 분석 모드 */
  mode: 'lite' | 'pro';

  /** 사용자 피드백 (선택사항) */
  userFeedback?: ISessionUserFeedback | undefined;
}

/**
 * UI 사용자 설정 인터페이스
 *
 * 의도: 사용자 개인화 설정 관리
 * 전제: 브라우저 localStorage에 영구 저장
 * 한계: 현재 한국어/영어만 지원
 */
export interface UiSettings {
  /** UI 테마 */
  theme: 'light' | 'dark' | 'auto';

  /** 인터페이스 언어 */
  language: 'ko' | 'en';

  /** 기본 분석 모드 */
  defaultMode: 'lite' | 'pro';

  /** 실시간 분석 활성화 */
  realtimeAnalysis: boolean;

  /** 결과 표시 형식 */
  resultFormat: 'simple' | 'detailed';
}

/**
 * 데이터 수집 동의 인터페이스
 *
 * 의도: GDPR/개인정보보호법 준수를 위한 동의 관리
 * 전제: 사용자 명시적 동의 없이는 데이터 수집 안 함
 * 한계: 버전별 동의 관리로 정책 변경 시 재동의 필요
 */
export interface DataConsent {
  /** 로컬 저장소 사용 동의 */
  localStorage: boolean;

  /** 익명 분석 데이터 수집 동의 */
  analytics: boolean;

  /** 동의 날짜 */
  consentedAt: Date;

  /** 개인정보처리방침 버전 */
  version: string;
}

/**
 * 사용자 세션 인터페이스
 *
 * 의도: 프라이버시 우선 설계로 원문 저장 없이 세션 관리
 * 전제: 4시간 세션 타임아웃, 서버 재시작 시 초기화
 * 한계: 영구 저장소 없음, 분석 기록 최대 100개 제한
 */
export interface UserSession {
  /** 내부 세션 ID (데이터베이스용) */
  id: string;

  /** 클라이언트 세션 ID */
  sessionId: string;

  /** 세션 생성 시각 */
  createdAt: Date;

  /** 마지막 활동 시각 */
  lastAccessedAt: Date;

  /** 분석 기록 (최대 100개) */
  analysisHistory: IAnalysisRecord[];

  /** UI 개인화 설정 */
  uiPreferences: IUiSettings;

  /** 데이터 처리 동의 정보 */
  dataConsent: IDataConsent;
}

// =============================================================================
// Zod 스키마 정의 (런타임 검증용)
// =============================================================================

/**
 * SessionUserFeedback zod 스키마
 */
export const sessionUserFeedbackSchema = z
  .object({
    id: z.string().uuid('피드백 ID는 UUID 형식이어야 합니다'),
    analysisId: z.string().uuid('분석 ID는 UUID 형식이어야 합니다'),
    type: z.enum(['accuracy', 'suggestion', 'performance', 'general'], {
      errorMap: () => ({
        message:
          '피드백 타입은 accuracy, suggestion, performance, general 중 하나여야 합니다',
      }),
    }),
    rating: z.union(
      [z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)],
      {
        errorMap: () => ({ message: '평점은 1-5 사이의 정수여야 합니다' }),
      }
    ),
    comment: z
      .string()
      .max(1000, '피드백 내용은 1000자를 초과할 수 없습니다')
      .optional(),
    actualAiGenerated: z.boolean().optional(),
    submittedAt: z.date(),
  })
  .strict();

/**
 * AnalysisRecord zod 스키마
 */
export const analysisRecordSchema = z
  .object({
    analysisId: z.string().uuid('분석 ID는 UUID 형식이어야 합니다'),
    timestamp: z.date(),
    textLength: z
      .number()
      .int()
      .nonnegative('텍스트 길이는 0 이상의 정수여야 합니다'),
    aiProbability: z
      .number()
      .min(0, 'AI 확률은 0% 이상이어야 합니다')
      .max(100, 'AI 확률은 100% 이하여야 합니다'),
    mode: z.enum(['lite', 'pro'], {
      errorMap: () => ({ message: '분석 모드는 lite 또는 pro여야 합니다' }),
    }),
    userFeedback: sessionUserFeedbackSchema.optional(),
  })
  .strict();

/**
 * UiSettings zod 스키마
 */
export const uiSettingsSchema = z
  .object({
    theme: z.enum(['light', 'dark', 'auto'], {
      errorMap: () => ({
        message: '테마는 light, dark, auto 중 하나여야 합니다',
      }),
    }),
    language: z.enum(['ko', 'en'], {
      errorMap: () => ({ message: '언어는 ko 또는 en이어야 합니다' }),
    }),
    defaultMode: z.enum(['lite', 'pro'], {
      errorMap: () => ({ message: '기본 모드는 lite 또는 pro여야 합니다' }),
    }),
    realtimeAnalysis: z.boolean(),
    resultFormat: z.enum(['simple', 'detailed'], {
      errorMap: () => ({
        message: '결과 형식은 simple 또는 detailed여야 합니다',
      }),
    }),
  })
  .strict();

/**
 * DataConsent zod 스키마
 */
export const dataConsentSchema = z
  .object({
    localStorage: z.boolean(),
    analytics: z.boolean(),
    consentedAt: z.date(),
    version: z
      .string()
      .regex(
        /^\d+\.\d+\.\d+$/,
        '버전은 semantic versioning 형식이어야 합니다 (예: 1.0.0)'
      ),
  })
  .strict();

/**
 * UserSession zod 스키마
 */
export const userSessionSchema = z
  .object({
    id: z.string().uuid('세션 ID는 UUID 형식이어야 합니다'),
    sessionId: z.string().uuid('클라이언트 세션 ID는 UUID 형식이어야 합니다'),
    createdAt: z.date(),
    lastAccessedAt: z.date(),
    analysisHistory: z
      .array(analysisRecordSchema)
      .max(100, '분석 기록은 최대 100개까지 저장할 수 있습니다'),
    uiPreferences: uiSettingsSchema,
    dataConsent: dataConsentSchema,
  })
  .strict()
  .refine(session => session.lastAccessedAt >= session.createdAt, {
    message: '마지막 접근 시간은 생성 시간보다 이후여야 합니다',
    path: ['lastAccessedAt'],
  });

// =============================================================================
// 유틸리티 함수
// =============================================================================

/**
 * 새로운 사용자 세션을 생성합니다.
 *
 * 의도: 기본 설정으로 새 세션 생성 (프라이버시 우선)
 * 전제: localStorage 동의는 필수, analytics는 옵트인
 * 한계: 서버 메모리에만 저장되어 재시작 시 초기화
 *
 * @returns 새로운 UserSession 객체
 */
export function createUserSession(): IUserSession {
  const now = new Date();

  return {
    id: randomUUID(),
    sessionId: randomUUID(),
    createdAt: now,
    lastAccessedAt: now,
    analysisHistory: [] as IAnalysisRecord[],
    uiPreferences: {
      theme: 'light',
      language: 'ko',
      defaultMode: 'lite',
      realtimeAnalysis: false,
      resultFormat: 'simple',
    },
    dataConsent: {
      localStorage: true, // 기본 기능 동의
      analytics: false, // 선택적 동의 (옵트인)
      consentedAt: now,
      version: '1.0.0',
    },
  };
}

/**
 * UserSession 객체의 유효성을 검증합니다.
 *
 * 의도: 런타임에서 타입 안전성 보장
 * 전제: zod 스키마를 통한 엄격한 검증
 * 한계: 검증 실패 시 ZodError 발생
 *
 * @param data 검증할 데이터
 * @returns 검증된 UserSession 객체
 * @throws ZodError 검증 실패 시
 */
export function validateUserSession(data: Readonly<unknown>): IUserSession {
  return userSessionSchema.parse(data);
}

/**
 * 세션에 새로운 분석 기록을 추가합니다.
 *
 * 의도: 분석 기록 관리 및 메모리 최적화
 * 전제: 최대 100개 기록 제한으로 메모리 보호
 * 한계: 초과 시 오래된 기록부터 자동 삭제
 *
 * @param session 현재 세션
 * @param record 추가할 분석 기록
 * @returns 업데이트된 세션
 */
export function addAnalysisRecord(
  session: IUserSession,
  record: IAnalysisRecord
): IUserSession {
  const updatedHistory = [...session.analysisHistory, record];

  // 100개 제한 초과 시 오래된 기록 제거
  if (updatedHistory.length > 100) {
    updatedHistory.shift();
  }

  return {
    ...session,
    analysisHistory: updatedHistory,
    lastAccessedAt: new Date(),
  };
}

/**
 * UI 설정을 업데이트합니다.
 *
 * 의도: 사용자 개인화 설정 관리
 * 전제: 부분 업데이트 지원으로 기존 설정 유지
 * 한계: localStorage 동기화는 클라이언트 측에서 처리
 *
 * @param session 현재 세션
 * @param settings 업데이트할 설정 (부분 업데이트 가능)
 * @returns 업데이트된 세션
 */
export function updateUiSettings(
  session: IUserSession,
  settings: Partial<IUiSettings>
): IUserSession {
  return {
    ...session,
    uiPreferences: {
      ...session.uiPreferences,
      ...settings,
    },
    lastAccessedAt: new Date(),
  };
}

/**
 * 데이터 처리 동의 정보를 업데이트합니다.
 *
 * 의도: GDPR/개인정보보호법 준수를 위한 동의 관리
 * 전제: 사용자 명시적 동의만 유효
 * 한계: 정책 변경 시 새로운 버전으로 재동의 필요
 *
 * @param session 현재 세션
 * @param consent 업데이트할 동의 정보 (부분 업데이트 가능)
 * @returns 업데이트된 세션
 */
export function updateDataConsent(
  session: IUserSession,
  consent: Partial<IDataConsent>
): IUserSession {
  return {
    ...session,
    dataConsent: {
      ...session.dataConsent,
      ...consent,
    },
    lastAccessedAt: new Date(),
  };
}

/**
 * 세션이 유효한지 확인합니다 (타임아웃 체크).
 *
 * 의도: 메모리 누수 방지를 위한 세션 만료 관리
 * 전제: 4시간 비활성 시 세션 만료
 * 한계: 서버 재시작 시 모든 세션 초기화
 *
 * @param session 확인할 세션
 * @param timeoutHours 타임아웃 시간 (기본: 4시간)
 * @returns 세션 유효성 여부
 */
export function isSessionValid(
  session: IUserSession,
  timeoutHours: number = 4
): boolean {
  const now = new Date();
  const timeoutMs = timeoutHours * 60 * 60 * 1000;
  const timeSinceLastAccess = now.getTime() - session.lastAccessedAt.getTime();

  return timeSinceLastAccess < timeoutMs;
}

/**
 * 세션의 활동 시간을 업데이트합니다.
 *
 * 의도: 사용자 활동 추적으로 세션 유지
 * 전제: API 호출마다 자동 업데이트
 * 한계: 클라이언트 시간이 아닌 서버 시간 기준
 *
 * @param session 업데이트할 세션
 * @returns 업데이트된 세션
 */
export function touchSession(session: Readonly<IUserSession>): IUserSession {
  return {
    ...session,
    lastAccessedAt: new Date(),
  };
}

// ===== I-prefix 타입 별칭들 (하위 호환성) =====
export type ISessionUserFeedback = SessionUserFeedback;
export type IAnalysisRecord = AnalysisRecord;
export type IUiSettings = UiSettings;
export type IDataConsent = DataConsent;
export type IUserSession = UserSession;
