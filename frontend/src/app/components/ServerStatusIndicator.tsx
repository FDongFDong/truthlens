/**
 * 서버 상태 표시기 컴포넌트
 * 서버 연결 상태와 성능 정보를 표시
 */

import { AlertTriangle, Wifi, WifiOff } from 'lucide-react';
import { StateIndicator } from '../../shared/ui/state-indicator';

interface ServerStatusProps {
  isOnline: boolean;
  isLoading: boolean;
  hasError: boolean;
  health: {
    status: string;
    timestamp: string;
    uptime: number;
  } | undefined;
  performance: any;
  refetch: () => void;
}

export const ServerStatusIndicator = ({ status }: { status: ServerStatusProps }) => {
  const { isOnline, isLoading, hasError, health, performance, refetch } = status;

  // 로딩 상태
  if (isLoading) {
    return (
      <StateIndicator
        state="loading"
        message="서버 상태 확인 중..."
        size="sm"
        layout="horizontal"
      />
    );
  }

  // 에러 또는 오프라인 상태
  if (!isOnline || hasError) {
    return (
      <StateIndicator
        state="error"
        message={hasError ? "서버 연결 오류" : "서버 오프라인"}
        description="분석 기능을 사용할 수 없습니다."
        customIcon={hasError ? AlertTriangle : WifiOff}
        showBackground
        size="md"
        layout="horizontal"
        action={{
          label: "다시 시도",
          onClick: refetch,
          variant: "secondary"
        }}
        className="border-red-300 text-red-700"
      />
    );
  }

  // 정상 상태 - 간단한 인디케이터
  const statusMessage = [
    "온라인",
    health && `가동시간: ${Math.floor(health.uptime / 60)}분`,
    performance?.metrics && `응답시간: ${Math.round(performance.metrics.averageResponseTime || 0)}ms`
  ].filter(Boolean).join(' • ');

  return (
    <StateIndicator
      state="success"
      message={statusMessage}
      customIcon={Wifi}
      customColor="text-green-600"
      size="sm"
      layout="horizontal"
      className="text-xs"
    />
  );
};