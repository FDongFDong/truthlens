/**
 * TruthLens Backend Entry Point
 * Express.js 애플리케이션 설정 및 미들웨어 구성
 */

import express, { type Request, type Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { requestLogger } from './middleware/requestLogger.js';
import { performanceMonitoringMiddleware } from './middleware/performanceMonitoring.js';
import { performanceMonitor as _performanceMonitor } from './services/PerformanceMonitoringService.js';

// Route imports - mix of default and named exports
import healthRouter from './routes/health.js';
import performanceRouter from './routes/performance.js';
import { createAnalysisRouter } from './routes/analysis.js';
import { resultsRouter } from './routes/results.js';
import logsRouter from './routes/logs.js';
import { truthLensRouter } from './routes/truthlens.js';

// Service imports for analysis router dependency injection
import { KoreanTextProcessor } from './services/KoreanTextProcessor.js';
import { AIDetectionService } from './services/AIDetectionService.js';
import suggestionGeneratorServiceClass from './services/SuggestionGeneratorService.js';
import { SimpleCachingService } from './services/SimpleCachingService.js';
import type { CacheConfig } from './services/contracts/ICachingService.js';
import { typedLogger } from './utils/logger.js';

const app = express();

// Trust proxy for proper IP detection (ngrok 환경 대응)
app.set('trust proxy', 1);

// Environment configuration with defaults
const PORT =
  process.env.PORT !== undefined && process.env.PORT !== ''
    ? parseInt(process.env.PORT, 10)
    : 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';
const ENV = NODE_ENV; // Alias for consistency
const isProduction = NODE_ENV === 'production';

console.log(
  `🚀 Starting TruthLens Backend in ${NODE_ENV} mode on port ${PORT}`
);

// Security middleware (Helmet)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: [],
      },
    },
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true,
    },
  })
);

// CORS configuration
const corsOptions = {
  origin: isProduction
    ? [
        'https://truthlens.app',
        'https://www.truthlens.app',
        'https://api.truthlens.app',
      ]
    : [
        'http://localhost:3000',
        'http://localhost:3001',
        'http://localhost:3010',
        'http://127.0.0.1:3000',
        'http://127.0.0.1:3001',
        'http://127.0.0.1:3010',
        // ngrok 도메인 허용 (개발용)
        /^https:\/\/.*\.ngrok-free\.app$/,
        /^https:\/\/.*\.ngrok\.io$/,
      ],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'X-Request-ID',
  ],
  credentials: true,
  maxAge: 86400, // 24 hours
};

app.use(cors(corsOptions));

// Compression middleware
app.use(compression());

// JSON parsing with size limits
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Middleware
app.use(requestLogger);
app.use(performanceMonitoringMiddleware);

// 서비스 인스턴스 생성 (의존성 주입용)
console.log('🔧 Initializing services for dependency injection...');

// 캐싱 서비스 설정
const cacheConfig: CacheConfig = {
  maxMemoryMB: 256,
  defaultTTL: 3600, // 1시간
  maxKeyLength: 250,
  maxValueSizeMB: 10,
  evictionPolicy: 'lru',
  compressionEnabled: true,
  persistenceEnabled: false,
  replicationEnabled: false,
  cleanupInterval: 300000, // 5분
};

const koreanTextProcessor = new KoreanTextProcessor();
const aiDetectionService = new AIDetectionService();
const suggestionGeneratorService = new suggestionGeneratorServiceClass();
const cachingService = new SimpleCachingService(cacheConfig);

// 분석 라우터 생성 (팩토리 함수에 의존성 주입)
const analysisRouter = createAnalysisRouter({
  koreanTextProcessor,
  aiDetectionService,
  suggestionGeneratorService,
  cachingService,
});
console.log('✅ Analysis router created with dependency injection');

// 헬스체크 라우트 (최우선)
app.use('/health', healthRouter);

// API 라우트들
const API_BASE = '/api/v1';

// API 경로에도 헬스체크 제공 (프론트엔드 호환성)
app.use('/api/health', healthRouter);
app.use(`${API_BASE}/analysis`, analysisRouter);
app.use(`${API_BASE}/results`, resultsRouter);
app.use(`${API_BASE}/performance`, performanceRouter);
app.use(`${API_BASE}/logs`, logsRouter);
app.use(`${API_BASE}/truthlens`, truthLensRouter);

// Root endpoint
app.get('/', (req: Readonly<Request>, res: Readonly<Response>) => {
  res.json({
    service: 'TruthLens Backend API',
    version: '1.0.0',
    environment: NODE_ENV,
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    endpoints: {
      health: '/health',
      analysis: `${API_BASE}/analysis`,
      results: `${API_BASE}/results`,
      performance: `${API_BASE}/performance`,
      logs: `${API_BASE}/logs`,
      truthlens: `${API_BASE}/truthlens`,
    },
  });
});

// 404 Handler
app.use(notFoundHandler);

// Error Handler (should be last)
app.use(errorHandler);

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('📦 SIGTERM received. Starting graceful shutdown...');

  try {
    // 캐싱 서비스 정리
    await cachingService.clear();
    console.log('✅ Cache cleared');

    console.log('✅ Graceful shutdown completed');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error during graceful shutdown:', error);
    process.exit(1);
  }
});

process.on('SIGINT', async () => {
  console.log('📦 SIGINT received. Starting graceful shutdown...');

  try {
    // 캐싱 서비스 정리
    await cachingService.clear();
    console.log('✅ Cache cleared');

    console.log('✅ Graceful shutdown completed');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error during graceful shutdown:', error);
    process.exit(1);
  }
});

// Start server
const server = app.listen(PORT, () => {
  console.log(`✅ TruthLens Backend running on port ${PORT}`);
  console.log(`📊 Environment: ${NODE_ENV}`);
  console.log(`🔗 API Base URL: http://localhost:${PORT}${API_BASE}`);
  console.log(`❤️  Health Check: http://localhost:${PORT}/health`);
});

// Handle server startup errors
server.on('error', (error: Readonly<NodeJS.ErrnoException>) => {
  if (error.code === 'EADDRINUSE') {
    console.error(
      `❌ Port ${PORT} is already in use. Please use a different port.`
    );
    typedLogger.error(`포트 ${PORT}가 이미 사용 중입니다`, {
      error,
      port: PORT,
      suggestion: '다른 포트를 사용하거나 실행 중인 프로세스를 종료하세요',
    });

    // 테스트 환경에서는 graceful shutdown
    if (ENV === 'test') {
      server.close();
      return;
    }
  } else {
    console.error('❌ Server startup error:', error);
    typedLogger.error('서버 시작 에러 발생', { error });

    // 테스트 환경에서는 graceful shutdown
    if (ENV === 'test') {
      server.close();
      return;
    }
  }
  process.exit(1);
});

export default app;
