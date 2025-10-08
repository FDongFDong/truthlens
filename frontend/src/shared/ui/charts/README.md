# TruthLens 차트 컴포넌트

TruthLens AI 텍스트 검출 결과를 효과적으로 시각화하는 React 컴포넌트 라이브러리입니다.

## 🎯 주요 특징

- **반응형 디자인**: 모바일부터 데스크톱까지 모든 화면 크기 지원
- **접근성 준수**: WCAG 2.1 AA 표준 준수, 키보드 네비게이션 및 스크린 리더 지원
- **테마 지원**: 라이트/다크 테마 자동 감지 및 적용
- **고성능**: 대용량 데이터 처리 최적화 및 메모리 누수 방지
- **애니메이션**: Framer Motion 기반 부드러운 애니메이션
- **TypeScript**: 완전한 타입 안전성

## 📊 컴포넌트 목록

### 1. AIProbabilityGauge
AI 작성 확률을 반원형 게이지로 표시

**특징:**
- 0-100% 범위의 반원형 게이지
- 색상 구간: 녹색(0-30%), 노랑(30-70%), 빨강(70-100%)
- 애니메이션 효과와 신뢰도 표시기
- 4가지 크기 옵션 (sm, md, lg, xl)

**사용법:**
```tsx
import { AIProbabilityGauge } from '@/shared/ui/charts';

<AIProbabilityGauge
  value={75}
  label="AI 확률"
  size="md"
  confidence="high"
  animated={true}
  onValueChange={(value) => console.log(value)}
/>
```

### 2. TextSegmentChart
문장별 AI 확률을 하이라이팅으로 표시

**특징:**
- 텍스트 세그먼트별 색상 코딩
- 호버 시 상세 정보 툴팁
- 클릭 시 세그먼트 상세 분석
- 위험도별 필터링 기능

**사용법:**
```tsx
import { TextSegmentChart } from '@/shared/ui/charts';

const segments = [
  {
    id: '1',
    text: '분석할 텍스트 내용',
    probability: 75,
    confidence: 'high',
    position: 0
  }
];

<TextSegmentChart
  segments={segments}
  onSegmentClick={(id) => console.log(id)}
  onSegmentHover={(id) => console.log(id)}
/>
```

### 3. KoreanMetricsChart
한국어 특화 메트릭 시각화

**특징:**
- 조사 사용 패턴 도넛 차트
- 높임법 일관성 바 차트
- 문체 분포 파이 차트
- 어휘 다양성 레이더 차트

**사용법:**
```tsx
import { KoreanMetricsChart } from '@/shared/ui/charts';

const koreanData = {
  particleUsage: {
    frequency: { '이/가': 15, '을/를': 12 },
    consistency: 87,
    naturalness: 92
  },
  honorifics: {
    level: 'formal',
    consistency: 95,
    violations: []
  },
  // ... 더 많은 메트릭
};

<KoreanMetricsChart data={koreanData} />
```

### 4. ProModeCharts
Pro 모드 고급 분석 결과 시각화

**특징:**
- 문서 구조 분석 트리맵
- 감정 분석 레이더 차트
- 가독성 점수 바 차트
- 개선 제안 우선순위 차트

**사용법:**
```tsx
import { ProModeCharts } from '@/shared/ui/charts';

const proData = {
  documentStructure: { /* 문서 구조 데이터 */ },
  sentiment: { /* 감정 분석 데이터 */ },
  readability: { /* 가독성 데이터 */ },
  recommendations: [ /* 개선 제안 */ ]
};

<ProModeCharts data={proData} />
```

### 5. ComparisonChart
이전 분석과의 비교 및 트렌드 표시

**특징:**
- 현재/이전/베이스라인 비교
- 시간별 변화 추이 그래프
- 개선/악화 지표 표시
- 탭 기반 다중 뷰

**사용법:**
```tsx
import { ComparisonChart } from '@/shared/ui/charts';

const comparisonData = {
  current: { /* 현재 분석 결과 */ },
  previous: { /* 이전 분석 결과 */ },
  timeSeries: [ /* 시계열 데이터 */ ]
};

<ComparisonChart
  data={comparisonData}
  title="분석 비교"
  comparisonType="previous"
/>
```

### 6. ChartContainer
모든 차트의 공통 래퍼 컴포넌트

**특징:**
- 로딩, 에러 상태 처리
- 제목, 설명, 액션 버튼
- 내보내기 및 확대 기능
- 일관된 스타일링

**사용법:**
```tsx
import { ChartContainer } from '@/shared/ui/charts';

<ChartContainer
  title="차트 제목"
  description="차트 설명"
  loading={false}
  error={null}
>
  {/* 차트 컴포넌트 */}
</ChartContainer>
```

## 🎨 테마 및 스타일링

### 테마 커스터마이징
```tsx
import { useChartTheme } from '@/shared/ui/charts';

const MyChart = () => {
  const theme = useChartTheme('dark'); // 'light', 'dark', 'auto'

  // 테마 기반 스타일링
  return <div style={{ color: theme.text.primary }}>...</div>;
};
```

### 색상 시스템
- **안전 (0-30%)**: 녹색 계열 (`#48bb78`)
- **주의 (30-70%)**: 주황색 계열 (`#ed8936`)
- **위험 (70-90%)**: 빨강색 계열 (`#f56565`)
- **긴급 (90-100%)**: 진한 빨강 (`#e53e3e`)

## 🚀 성능 최적화

### 대용량 데이터 처리
- 가상화를 통한 메모리 사용량 최적화
- 지연 로딩으로 초기 렌더링 속도 향상
- 디바운스/쓰로틀을 통한 인터랙션 최적화

### 애니메이션 최적화
- `useAnimatedValue` 훅으로 부드러운 값 변화
- `useInViewAnimation`으로 뷰포트 기반 애니메이션
- `useStaggeredAnimation`으로 순차적 요소 표시

## ♿ 접근성 기능

### 키보드 네비게이션
- Tab/Shift+Tab으로 포커스 이동
- Enter/Space로 요소 활성화
- 화살표 키로 차트 내비게이션

### 스크린 리더 지원
- ARIA 라벨 및 설명 제공
- 라이브 영역으로 동적 콘텐츠 알림
- 의미있는 차트 대체 텍스트

### 색상 대비
- WCAG AA 기준 4.5:1 이상 대비
- `checkColorContrast` 유틸리티로 검증
- 색상 외에도 패턴/텍스처로 정보 전달

## 📱 반응형 디자인

### 브레이크포인트
- **sm**: < 640px (모바일)
- **md**: 640px ~ 1024px (태블릿)
- **lg**: 1024px ~ 1280px (소형 데스크톱)
- **xl**: > 1280px (대형 데스크톱)

### 적응형 레이아웃
```tsx
import { useChartResize } from '@/shared/ui/charts';

const MyChart = () => {
  const { dimensions, isSmall } = useChartResize({
    baseSize: 'md',
    aspectRatio: 16/9
  });

  return (
    <div style={{ width: dimensions.width, height: dimensions.height }}>
      {/* 차트 내용 */}
    </div>
  );
};
```

## 🔧 커스텀 훅

### useChartTheme
테마 관리 및 색상 시스템
```tsx
const theme = useChartTheme(); // 자동 감지
const darkTheme = useChartTheme('dark'); // 강제 다크 모드
```

### useChartAnimation
애니메이션 제어
```tsx
const animation = useChartAnimation(true, 'fadeIn');
// animation.ref, animation.animate, animation.animateProps 등 제공
```

### useChartResize
반응형 크기 조정
```tsx
const { ref, dimensions, breakpoint } = useChartResize({
  baseSize: 'md',
  aspectRatio: 4/3
});
```

## 📤 내보내기 기능

### 지원 형식
- **PNG**: 고해상도 이미지 (2x 스케일)
- **PDF**: 벡터 기반 문서
- **SVG**: 확장 가능한 벡터 그래픽
- **CSV**: 차트 데이터 (구현 필요)

### 사용법
```tsx
import { exportChart } from '@/shared/ui/charts';

const handleExport = async () => {
  await exportChart(chartElement, {
    format: 'png',
    filename: 'ai-probability-chart',
    quality: 0.9
  });
};
```

## 🧪 테스트

### 유닛 테스트
```bash
npm run test
```

### E2E 테스트
```bash
npm run test:e2e
```

### 시각적 회귀 테스트
```bash
npm run test:visual
```

## 📚 데모

인터랙티브 데모는 `ChartsDemo` 컴포넌트를 통해 확인할 수 있습니다:

```tsx
import { ChartsDemo } from '@/shared/ui/charts/demo/ChartsDemo';

// 개발 서버에서 /charts-demo 경로로 접근
<ChartsDemo />
```

## 🛠️ 개발

### 새 차트 컴포넌트 추가
1. `src/shared/ui/charts/`에 컴포넌트 파일 생성
2. `types.ts`에 props 타입 추가
3. `index.ts`에 export 추가
4. 테스트 및 문서화

### 기여 가이드라인
- TypeScript 타입 완전성 유지
- 접근성 기준 준수
- 성능 테스트 통과
- 시각적 회귀 테스트 업데이트

## 🔄 버전 히스토리

### v1.0.0 (2024-01-XX)
- 초기 릴리스
- 5개 주요 차트 컴포넌트
- 완전한 접근성 지원
- 반응형 디자인

---

**문의사항이나 버그 리포트는 이슈 트래커를 통해 제출해 주세요.**