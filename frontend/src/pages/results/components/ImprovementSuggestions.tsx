/**
 * 개선 제안 컴포넌트
 * Pro 모드에서 제공되는 글쓰기 개선 제안들을 표시
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Lightbulb, 
  AlertTriangle, 
  Info, 
  CheckCircle,
  Copy,
  Eye,
  EyeOff,
  Filter,
  RotateCcw
} from 'lucide-react';
import { Button } from '../../../shared/ui/button';
import { toast } from 'react-hot-toast';

interface Suggestion {
  id: string;
  type: 'grammar' | 'style' | 'readability' | 'structure' | 'vocabulary';
  priority: number;
  content: string;
  before: string;
  after: string;
  confidence: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  originalText: string;
  position: {
    start: number;
    end: number;
  };
  reasoning: string;
}

interface ImprovementSuggestionsProps {
  suggestions: Suggestion[];
}

const typeLabels = {
  grammar: '문법',
  style: '문체',
  readability: '가독성',
  structure: '구조',
  vocabulary: '어휘',
};

const severityLabels = {
  low: '낮음',
  medium: '중간',
  high: '높음',
};

// Priority를 severity로 변환하는 함수
const priorityToSeverity = (priority: number): 'low' | 'medium' | 'high' => {
  if (priority >= 4) return 'high';
  if (priority >= 2) return 'medium';
  return 'low';
};

const typeColors = {
  grammar: {
    text: 'text-red-700',
    bg: 'bg-red-50',
    border: 'border-red-200',
    icon: 'text-red-600',
  },
  style: {
    text: 'text-blue-700',
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    icon: 'text-blue-600',
  },
  readability: {
    text: 'text-green-700',
    bg: 'bg-green-50',
    border: 'border-green-200',
    icon: 'text-green-600',
  },
  structure: {
    text: 'text-purple-700',
    bg: 'bg-purple-50',
    border: 'border-purple-200',
    icon: 'text-purple-600',
  },
  vocabulary: {
    text: 'text-yellow-700',
    bg: 'bg-yellow-50',
    border: 'border-yellow-200',
    icon: 'text-yellow-600',
  },
};

const severityColors = {
  low: 'text-green-600',
  medium: 'text-yellow-600',
  high: 'text-red-600',
};

export const ImprovementSuggestions = ({ suggestions }: ImprovementSuggestionsProps) => {
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedSeverity, setSelectedSeverity] = useState<string>('all');
  const [expandedSuggestions, setExpandedSuggestions] = useState<Set<number>>(new Set());
  const [appliedSuggestions, setAppliedSuggestions] = useState<Set<number>>(new Set());
  
  // 필터링
  const filteredSuggestions = suggestions.filter(suggestion => {
    const typeMatch = selectedType === 'all' || suggestion.type === selectedType;
    const severityMatch = selectedSeverity === 'all' || priorityToSeverity(suggestion.priority) === selectedSeverity;
    return typeMatch && severityMatch;
  });
  
  // 통계
  const stats = {
    total: suggestions.length,
    high: suggestions.filter(s => s.severity === 'high').length,
    medium: suggestions.filter(s => s.severity === 'medium').length,
    low: suggestions.filter(s => s.severity === 'low').length,
    byType: Object.fromEntries(
      Object.keys(typeLabels).map(type => [
        type, 
        suggestions.filter(s => s.type === type).length
      ])
    ),
  };
  
  const toggleExpanded = (index: number) => {
    const newExpanded = new Set(expandedSuggestions);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedSuggestions(newExpanded);
  };
  
  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('케새보드에 복사되었습니다');
    } catch (error) {
      toast.error('복사에 실패했습니다');
    }
  };
  
  const applySuggestion = (index: number) => {
    const newApplied = new Set(appliedSuggestions);
    if (newApplied.has(index)) {
      newApplied.delete(index);
    } else {
      newApplied.add(index);
    }
    setAppliedSuggestions(newApplied);
    
    if (!newApplied.has(index)) {
      toast.success('제안이 적용되었습니다');
    }
  };
  
  if (suggestions.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-neutral-200 p-6">
        <div className="text-center py-8">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h3 className="text-lg font-semibold text-neutral-900 mb-2">
            훌륭한 텍스트입니다!
          </h3>
          <p className="text-neutral-600">
            개선이 필요한 부분이 발견되지 않았습니다.
          </p>
        </div>
      </div>
    );
  }
  
  return (
    <div className="bg-white rounded-xl border border-neutral-200 p-6 space-y-6">
      {/* 헤더 */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
          <Lightbulb className="w-5 h-5 text-blue-600" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-neutral-900">
            개선 제안 ({stats.total}개)
          </h3>
          <p className="text-sm text-neutral-600">
            더 나은 글쓰기를 위한 맞춤 제안
          </p>
        </div>
      </div>
      
      {/* 통계 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-red-50 rounded-lg p-3 text-center">
          <div className="text-lg font-bold text-red-600">{stats.high}</div>
          <div className="text-xs text-red-700">높음</div>
        </div>
        <div className="bg-yellow-50 rounded-lg p-3 text-center">
          <div className="text-lg font-bold text-yellow-600">{stats.medium}</div>
          <div className="text-xs text-yellow-700">중간</div>
        </div>
        <div className="bg-green-50 rounded-lg p-3 text-center">
          <div className="text-lg font-bold text-green-600">{stats.low}</div>
          <div className="text-xs text-green-700">낮음</div>
        </div>
        <div className="bg-blue-50 rounded-lg p-3 text-center">
          <div className="text-lg font-bold text-blue-600">{appliedSuggestions.size}</div>
          <div className="text-xs text-blue-700">적용됨</div>
        </div>
      </div>
      
      {/* 필터 */}
      <div className="flex flex-wrap gap-2 items-center">
        <Filter className="w-4 h-4 text-neutral-500" />
        <span className="text-sm text-neutral-600">필터:</span>
        
        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
          className="text-sm border border-neutral-300 rounded px-2 py-1"
        >
          <option value="all">모든 유형</option>
          {Object.entries(typeLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label} ({stats.byType[value]})
            </option>
          ))}
        </select>
        
        <select
          value={selectedSeverity}
          onChange={(e) => setSelectedSeverity(e.target.value)}
          className="text-sm border border-neutral-300 rounded px-2 py-1"
        >
          <option value="all">모든 심각도</option>
          <option value="high">높음 ({stats.high})</option>
          <option value="medium">중간 ({stats.medium})</option>
          <option value="low">낮음 ({stats.low})</option>
        </select>
        
        {(selectedType !== 'all' || selectedSeverity !== 'all') && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSelectedType('all');
              setSelectedSeverity('all');
            }}
          >
            <RotateCcw className="w-3 h-3 mr-1" />
            초기화
          </Button>
        )}
      </div>
      
      {/* 제안 목록 */}
      <div className="space-y-3">
        <AnimatePresence>
          {filteredSuggestions.map((suggestion, index) => {
            const isExpanded = expandedSuggestions.has(index);
            const isApplied = appliedSuggestions.has(index);
            const colors = typeColors[suggestion.type] || typeColors.style; // 기본값으로 style 사용
            
            return (
              <motion.div
                key={index}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className={`
                  border rounded-lg transition-all hover:shadow-sm
                  ${isApplied ? 'bg-green-50 border-green-200' : `${colors.bg} ${colors.border}`}
                `}
              >
                {/* 요약 */}
                <div 
                  className="p-4 cursor-pointer"
                  onClick={() => toggleExpanded(index)}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <span className={`
                          text-xs font-medium px-2 py-1 rounded-full
                          ${colors.bg} ${colors.text}
                        `}>
                          {typeLabels[suggestion.type]}
                        </span>
                        
                        <span className={`
                          text-xs font-medium
                          ${severityColors[priorityToSeverity(suggestion.priority)]}
                        `}>
                          {severityLabels[priorityToSeverity(suggestion.priority)]}
                        </span>
                        
                        <span className="text-xs text-neutral-500">
                          신뢰도: {(suggestion.confidence * 100).toFixed(0)}%
                        </span>
                        
                        {isApplied && (
                          <span className="text-xs text-green-700 font-medium">
                            ✓ 적용됨
                          </span>
                        )}
                      </div>
                      
                      <h4 className={`font-medium ${isApplied ? 'text-green-800' : colors.text}`}>
                        {suggestion.content}
                      </h4>
                      
                      <p className={`text-sm ${isApplied ? 'text-green-600' : 'text-neutral-600'}`}>
                        {suggestion.content}
                      </p>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleExpanded(index);
                        }}
                      >
                        {isExpanded ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
                
                {/* 상세 내용 */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="border-t px-4 pb-4 space-y-4"
                    >
                      {/* 원문과 수정안 */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <h5 className="text-sm font-medium text-neutral-700">
                              원문
                            </h5>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => copyToClipboard(suggestion.before)}
                            >
                              <Copy className="w-3 h-3" />
                            </Button>
                          </div>
                          <div className="p-3 bg-neutral-100 rounded-lg text-sm font-mono">
                            {suggestion.before}
                          </div>
                        </div>
                        
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <h5 className="text-sm font-medium text-neutral-700">
                              수정안
                            </h5>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => copyToClipboard(suggestion.after)}
                            >
                              <Copy className="w-3 h-3" />
                            </Button>
                          </div>
                          <div className="p-3 bg-green-100 rounded-lg text-sm font-mono">
                            {suggestion.after}
                          </div>
                        </div>
                      </div>
                      
                      {/* 이유 */}
                      <div className="space-y-2">
                        <h5 className="text-sm font-medium text-neutral-700">
                          수정 이유
                        </h5>
                        <div className="p-3 bg-blue-50 rounded-lg text-sm text-blue-800">
                          개선 제안 (우선도: {suggestion.priority})
                        </div>
                      </div>
                      
                      {/* 액션 버튼 */}
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => applySuggestion(index)}
                        >
                          {isApplied ? (
                            <>
                              <RotateCcw className="w-3 h-3 mr-1" />
                              적용 취소
                            </>
                          ) : (
                            <>
                              <CheckCircle className="w-3 h-3 mr-1" />
                              제안 적용
                            </>
                          )}
                        </Button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
      
      {filteredSuggestions.length === 0 && (
        <div className="text-center py-8">
          <div className="w-16 h-16 bg-neutral-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Filter className="w-8 h-8 text-neutral-400" />
          </div>
          <h3 className="text-lg font-semibold text-neutral-900 mb-2">
            필터 결과 없음
          </h3>
          <p className="text-neutral-600">
            선택한 조건에 맞는 제안이 없습니다.
          </p>
        </div>
      )}
    </div>
  );
};
