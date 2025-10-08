/**
 * 모델 인덱스 - 통합 내보내기 (중복 제거된 버전)
 */

// UserFeedback 모델들 import
import UserFeedback, {
  userFeedbackSchema,
  feedbackType,
  type IUserFeedbackType,
  type IFeedbackSummary,
} from './UserFeedback';

// UserSession 모델들 import
import {
  type IUserSession,
  type ISessionUserFeedback,
  type IAnalysisRecord,
  type IUiSettings,
  type IDataConsent,
  userSessionSchema,
  sessionUserFeedbackSchema,
  analysisRecordSchema,
  uiSettingsSchema,
  dataConsentSchema,
  createUserSession,
  validateUserSession,
  addAnalysisRecord,
  updateUiSettings,
  updateDataConsent,
  isSessionValid,
  touchSession,
} from './UserSession';

// AnalysisResult 모델들 import
import {
  type IAnalysisResult,
  type ITextMetrics,
  type IImprovementSuggestion,
  type SuggestionTypeType,
  type IKoreanMetrics,
  type IPosTagResult,
  type IWordFrequency,
  analysisResultSchema,
  textMetricsSchema,
  improvementSuggestionSchema,
  koreanMetricsSchema,
  posTagResultSchema,
  wordFrequencySchema,
  validateAnalysisResult,
  createAnalysisResult,
  createProAnalysisResult,
  createLiteAnalysisResult,
  isProResult,
  isLiteResult,
} from './AnalysisResult';

// ModelInfo 모델들 import
import {
  type IModelInfo,
  type ITrainingData,
  type IPerformanceMetrics,
  modelInfoSchema,
  trainingDataSchema,
  performanceMetricsSchema,
  createModelInfo,
  validateModelInfo,
  updatePerformanceMetrics,
  isModelActive,
  compareModelVersions,
  getLatestModelVersion,
  calculateModelScore,
  hasCapability,
  filterModelsByLanguage,
  filterModelsByPerformance,
} from './ModelInfo';

// UserFeedback exports
export { UserFeedback, userFeedbackSchema, feedbackType };
export type { IUserFeedbackType, IFeedbackSummary };

// UserSession exports
export {
  userSessionSchema,
  sessionUserFeedbackSchema,
  analysisRecordSchema,
  uiSettingsSchema,
  dataConsentSchema,
  createUserSession,
  validateUserSession,
  addAnalysisRecord,
  updateUiSettings,
  updateDataConsent,
  isSessionValid,
  touchSession,
};
export type {
  IUserSession,
  ISessionUserFeedback,
  IAnalysisRecord,
  IUiSettings,
  IDataConsent,
};

// AnalysisResult exports
export {
  analysisResultSchema,
  textMetricsSchema,
  improvementSuggestionSchema,
  koreanMetricsSchema,
  posTagResultSchema,
  wordFrequencySchema,
  validateAnalysisResult,
  createAnalysisResult,
  createProAnalysisResult,
  createLiteAnalysisResult,
  isProResult,
  isLiteResult,
};
export type {
  IAnalysisResult,
  ITextMetrics,
  IImprovementSuggestion,
  SuggestionTypeType,
  IKoreanMetrics,
  IPosTagResult,
  IWordFrequency,
};

// ModelInfo exports
export {
  modelInfoSchema,
  trainingDataSchema,
  performanceMetricsSchema,
  createModelInfo,
  validateModelInfo,
  updatePerformanceMetrics,
  isModelActive,
  compareModelVersions,
  getLatestModelVersion,
  calculateModelScore,
  hasCapability,
  filterModelsByLanguage,
  filterModelsByPerformance,
};
export type { IModelInfo, ITrainingData, IPerformanceMetrics };

// TextMetrics exports
export type {
  IExtendedTextMetrics,
  ILexicalDiversityMetrics,
  ISentenceRhythmMetrics,
  ICharacterDistributionMetrics,
  IFunctionalWordsMetrics,
  ITextCohesionMetrics,
  ILanguageModelMetrics,
  IErrorPatternsMetrics,
  IReadabilityMetrics,
  IPosTransitionMetrics,
  IStyleSignatureMetrics,
} from './TextMetrics.js';

// Common interfaces
export interface BaseModel {
  id: string;
  createdAt: Date;
}

export interface SearchableByHash {
  textHash: string;
}

export interface Resolvable {
  isResolved: boolean;
  markAsResolved(): void;
  markAsUnresolved(): void;
}

// Utility types
export type ModelId = string;
export type ModelType =
  | 'USER_FEEDBACK'
  | 'ANALYSIS_RESULT'
  | 'TEXT_METRICS'
  | 'USER_SESSION'
  | 'MODEL_INFO';
export type SortOrder = 'asc' | 'desc';

export interface PaginationOptions {
  page: number;
  limit: number;
  sortOrder?: SortOrder;
}

// Validation utilities
export function isValidModelId(id: string, prefix: Readonly<string>): boolean {
  return id.startsWith(`${prefix}_`) && id.length > prefix.length + 1;
}

export function isValidTextHash(hash: Readonly<string>): boolean {
  return /^[a-f0-9]{64}$/.test(hash);
}

export function isValidCreatedAt(date: Readonly<Date>): boolean {
  const now = new Date();
  const oneYearAgo = new Date(
    now.getFullYear() - 1,
    now.getMonth(),
    now.getDate()
  );
  return date >= oneYearAgo && date <= now;
}

// Default export (optional)
const Models = {
  UserFeedback,
  userFeedbackSchema,
  feedbackType,
  userSessionSchema,
  analysisRecordSchema,
  uiSettingsSchema,
  dataConsentSchema,
  createUserSession,
  validateUserSession,
  addAnalysisRecord,
  updateUiSettings,
  updateDataConsent,
  isSessionValid,
  touchSession,
  analysisResultSchema,
  textMetricsSchema,
  improvementSuggestionSchema,
  koreanMetricsSchema,
  posTagResultSchema,
  wordFrequencySchema,
  validateAnalysisResult,
  createAnalysisResult,
  createProAnalysisResult,
  createLiteAnalysisResult,
  isProResult,
  isLiteResult,
  modelInfoSchema,
  trainingDataSchema,
  performanceMetricsSchema,
  createModelInfo,
  validateModelInfo,
  updatePerformanceMetrics,
  isModelActive,
  compareModelVersions,
  getLatestModelVersion,
  calculateModelScore,
  hasCapability,
  filterModelsByLanguage,
  filterModelsByPerformance,
};

export default Models;
