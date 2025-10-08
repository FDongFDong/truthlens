/**
 * 텍스트 분석 상태 관리 스토어
 * 분석 진행 상태, 결과, 히스토리를 중앙 집중식으로 관리
 */

import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import type { AnalysisRequest, AnalysisResponse, AnalysisMode } from '../../shared/types';

export interface AnalysisProgress {
  stage: 'idle' | 'preprocessing' | 'ai-detection' | 'advanced-analysis' | 'suggestions' | 'completed' | 'error';
  progress: number; // 0-100
  message: string;
  estimatedTimeRemaining?: number; // 초 단위
}

interface AnalysisState {
  // 현재 분석
  currentRequest?: AnalysisRequest;
  currentResult?: AnalysisResponse;
  progress: AnalysisProgress;
  isAnalyzing: boolean;
  error?: string;

  // 히스토리
  history: AnalysisResponse[];
  maxHistorySize: number;

  // UI 상태
  selectedMode: AnalysisMode;
  showAdvancedMetrics: boolean;
  autoSaveResults: boolean;
}

interface AnalysisActions {
  // 분석 시작/종료
  startAnalysis: (request: AnalysisRequest) => void;
  updateProgress: (progress: Partial<AnalysisProgress>) => void;
  completeAnalysis: (result: AnalysisResponse) => void;
  errorAnalysis: (error: string) => void;
  resetAnalysis: () => void;

  // 히스토리 관리
  addToHistory: (result: AnalysisResponse) => void;
  removeFromHistory: (textHash: string) => void;
  clearHistory: () => void;
  getHistoryByMode: (mode: AnalysisMode) => AnalysisResponse[];

  // UI 설정
  setSelectedMode: (mode: AnalysisMode) => void;
  toggleAdvancedMetrics: () => void;
  setAutoSaveResults: (enabled: boolean) => void;

  // 유틸리티
  getAnalysisByHash: (textHash: string) => AnalysisResponse | undefined;
  isTextAnalyzed: (textHash: string, mode: AnalysisMode) => boolean;
}

type AnalysisStore = AnalysisState & AnalysisActions;

export const useAnalysisStore = create<AnalysisStore>()(
  subscribeWithSelector((set, get) => ({
    // 초기 상태
    progress: {
      stage: 'idle',
      progress: 0,
      message: '분석 대기 중',
    },
    isAnalyzing: false,
    history: [],
    maxHistorySize: 50,
    selectedMode: 'lite',
    showAdvancedMetrics: false,
    autoSaveResults: true,

    // 분석 시작
    startAnalysis: (request: AnalysisRequest) => {
      set({
        currentRequest: request,
        currentResult: undefined,
        isAnalyzing: true,
        error: undefined,
        progress: {
          stage: 'preprocessing',
          progress: 0,
          message: '텍스트 전처리 중...',
          estimatedTimeRemaining: request.mode === 'lite' ? 2 : 5,
        },
      });

      // 분석 진행 시뮬레이션 (실제로는 API 응답에 따라 업데이트)
      simulateAnalysisProgress(request.mode);
    },

    // 진행 상태 업데이트
    updateProgress: (progressUpdate: Partial<AnalysisProgress>) => {
      set(state => ({
        progress: { ...state.progress, ...progressUpdate }
      }));
    },

    // 분석 완료
    completeAnalysis: (result: AnalysisResponse) => {
      const { autoSaveResults, addToHistory } = get();

      set({
        currentResult: result,
        isAnalyzing: false,
        error: undefined,
        progress: {
          stage: 'completed',
          progress: 100,
          message: '분석 완료',
        },
      });

      // 자동 저장이 활성화된 경우 히스토리에 추가
      if (autoSaveResults) {
        addToHistory(result);
      }
    },

    // 분석 에러
    errorAnalysis: (error: string) => {
      set({
        isAnalyzing: false,
        error,
        progress: {
          stage: 'error',
          progress: 0,
          message: error,
        },
      });
    },

    // 분석 상태 리셋
    resetAnalysis: () => {
      set({
        currentRequest: undefined,
        currentResult: undefined,
        isAnalyzing: false,
        error: undefined,
        progress: {
          stage: 'idle',
          progress: 0,
          message: '분석 대기 중',
        },
      });
    },

    // 히스토리에 추가
    addToHistory: (result: AnalysisResponse) => {
      set(state => {
        const filtered = state.history.filter(
          item => !(item.textHash === result.textHash && item.mode === result.mode)
        );

        const newHistory = [result, ...filtered].slice(0, state.maxHistorySize);

        return { history: newHistory };
      });
    },

    // 히스토리에서 제거
    removeFromHistory: (textHash: string) => {
      set(state => ({
        history: state.history.filter(item => item.textHash !== textHash)
      }));
    },

    // 히스토리 전체 삭제
    clearHistory: () => {
      set({ history: [] });
    },

    // 모드별 히스토리 조회
    getHistoryByMode: (mode: AnalysisMode) => {
      return get().history.filter(item => item.mode === mode);
    },

    // 모드 설정
    setSelectedMode: (mode: AnalysisMode) => {
      set({ selectedMode: mode });
    },

    // 고급 메트릭 표시 토글
    toggleAdvancedMetrics: () => {
      set(state => ({ showAdvancedMetrics: !state.showAdvancedMetrics }));
    },

    // 자동 저장 설정
    setAutoSaveResults: (enabled: boolean) => {
      set({ autoSaveResults: enabled });
    },

    // 해시로 분석 결과 조회
    getAnalysisByHash: (textHash: string) => {
      return get().history.find(item => item.textHash === textHash);
    },

    // 텍스트가 이미 분석되었는지 확인
    isTextAnalyzed: (textHash: string, mode: AnalysisMode) => {
      return get().history.some(item => item.textHash === textHash && item.mode === mode);
    },
  }))
);

// 분석 진행 시뮬레이션 (실제로는 WebSocket이나 실시간 API로 대체)
function simulateAnalysisProgress(mode: AnalysisMode) {
  const { updateProgress } = useAnalysisStore.getState();

  const stages = mode === 'lite'
    ? [
        { stage: 'preprocessing' as const, duration: 300, message: '텍스트 전처리 중...' },
        { stage: 'ai-detection' as const, duration: 1200, message: 'AI 검출 분석 중...' },
        { stage: 'completed' as const, duration: 200, message: '결과 생성 중...' },
      ]
    : [
        { stage: 'preprocessing' as const, duration: 500, message: '텍스트 상세 분석 준비...' },
        { stage: 'ai-detection' as const, duration: 2000, message: '고급 AI 모델로 정밀 분석...' },
        { stage: 'advanced-analysis' as const, duration: 1500, message: '문체, 감정, 복잡도 분석...' },
        { stage: 'suggestions' as const, duration: 800, message: '개선 제안 생성...' },
        { stage: 'completed' as const, duration: 200, message: '상세 결과 정리...' },
      ];

  let totalDuration = 0;
  const totalTime = stages.reduce((sum, stage) => sum + stage.duration, 0);

  stages.forEach((stage, index) => {
    setTimeout(() => {
      totalDuration += stage.duration;
      const progress = (totalDuration / totalTime) * 100;

      updateProgress({
        stage: stage.stage,
        progress: Math.min(progress, 100),
        message: stage.message,
        estimatedTimeRemaining: Math.max(0, Math.round((totalTime - totalDuration) / 1000)),
      });
    }, totalDuration);

    totalDuration += stage.duration;
  });
}

// Selectors for optimized re-renders
export const selectAnalysisState = (state: AnalysisStore) => ({
  isAnalyzing: state.isAnalyzing,
  progress: state.progress,
  error: state.error,
});

export const selectCurrentResult = (state: AnalysisStore) => state.currentResult;
export const selectHistory = (state: AnalysisStore) => state.history;
export const selectUISettings = (state: AnalysisStore) => ({
  selectedMode: state.selectedMode,
  showAdvancedMetrics: state.showAdvancedMetrics,
  autoSaveResults: state.autoSaveResults,
});