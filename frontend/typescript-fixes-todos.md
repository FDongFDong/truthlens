# TypeScript Fixes - Frontend Chart and UI Components

## Critical Issues to Fix

### 1. chart-helpers.ts
- [ ] ChartConfigFunction not exported from withChartWrapper
- [ ] optionsFactory property missing/incorrect type
- [ ] Fix dataFactory and optionsFactory function signatures

### 2. withChartWrapper.tsx
- [ ] ChartConfigFunction type export issues
- [ ] WrappedChartProps type export issues
- [ ] Fix argument mismatches in useChart call
- [ ] Component type incompatibilities

### 3. KoreanMetricsChart.tsx
- [ ] Multiple implicit 'any' parameter types in callbacks
- [ ] Fix all 'any' types with proper Chart.js types
- [ ] Type annotation for context parameters

### 4. ProModeCharts.tsx
- [ ] ChartConfigFunction/WrappedChartProps import issues
- [ ] Multiple implicit 'any' types in tooltip callbacks
- [ ] Fix all Chart.js context types

### 5. TextSegmentChart.tsx
- [ ] Type mismatches with number[] vs number in progress bars
- [ ] Fix hard-coded values to use actual data
- [ ] Proper type definitions for segment features

### 6. useChart.ts
- [ ] Wrong argument count in useChart hook
- [ ] Missing properties in chart configuration
- [ ] Fix Chart.js configuration type mismatches

### 7. navigation-button.tsx
- [ ] buttonVariants not exported from button.tsx
- [ ] Fix import path to use button-variants.ts

## Type Definitions Needed
- [ ] Create ChartConfigFunction interface with proper generics
- [ ] Create WrappedChartProps type with proper inheritance
- [ ] Add Chart.js context types for tooltips and callbacks
- [ ] Fix optionsFactory and dataFactory function types

## Export Issues
- [ ] Export ChartConfigFunction from withChartWrapper
- [ ] Export WrappedChartProps from withChartWrapper
- [ ] Export buttonVariants from button.tsx or fix imports

## Chart.js Integration
- [ ] Fix Chart.js callback context types
- [ ] Ensure proper Chart.js v4 compatibility
- [ ] Add type guards where Chart.js requires 'any'