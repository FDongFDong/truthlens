# Context7 MCP 호출 시스템

**의도**: 모든 외부 라이브러리 사용 전 Context7 MCP 호출을 강제하는 시스템

**전제**: Context7 MCP 서버가 활성화되어 있고 라이브러리 문서 조회가 가능한 상태

**한계**: MCP 서버 연결 실패 시 성능 저하 또는 기능 제한 발생 가능

**대안**: MCP 비활성화 시 경고 표시 후 기본 라이브러리 사용 허용

## 사용 방법

### 1. withMCP HOF 사용
```typescript
import { withMCP } from '@/mcp/withMCP';
import { useForm as _useForm } from 'react-hook-form';

// Context7에서 react-hook-form 문서 조회 후 사용
export const useForm = withMCP('react-hook-form', _useForm);
```

### 2. MCPProvider 래핑
```typescript
import { MCPProvider } from '@/mcp/MCPProvider';

function MyComponent() {
  return (
    <MCPProvider libraryId="@tanstack/react-query">
      {/* 이 컨텍스트 내에서는 react-query 사용이 허용됨 */}
      <QueryComponent />
    </MCPProvider>
  );
}
```

## 파일 구조

- `context7.ts`: Context7 MCP 연결 및 문서 조회 인터페이스
- `withMCP.ts`: HOF 형태의 MCP 호출 래퍼
- `MCPProvider.tsx`: Provider 형태의 MCP 컨텍스트 관리
- `types.ts`: MCP 관련 타입 정의
- `utils.ts`: MCP 유틸리티 함수들

## 헌법 준수

모든 외부 라이브러리 사용 전 Context7 MCP 호출이 강제되어야 합니다:

✅ **허용**: `withMCP('react-hook-form', useForm)`

❌ **금지**: 직접 `import { useForm } from 'react-hook-form'`