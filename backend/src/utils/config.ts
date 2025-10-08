/**
 * 애플리케이션 설정 관리
 * 환경 변수 검증 및 타입 안전성 보장
 */

import { z } from 'zod';
import dotenv from 'dotenv';

// 환경 변수 로드 - ESLint 실행 중에는 로드하지 않음
try {
  if (
    typeof process !== 'undefined' &&
    process.env != null &&
    process.env['ESLINT_ENV'] == null &&
    process.env['SKIP_DOTENV'] == null
  ) {
    dotenv.config();
  }
} catch (error) {
  // 무시
}

/**
 * 환경 변수 스키마 정의
 * zod를 사용한 런타임 타입 검증
 */
const configSchema = z.object({
  // 서버 설정
  nodeEnv: z.enum(['development', 'production', 'test']).default('development'),
  port: z.coerce.number().int().min(1).max(65535).default(3000),
  host: z.string().default('localhost'),

  // 로그 설정
  logLevel: z
    .enum(['error', 'warn', 'info', 'debug', 'silent'])
    .default('info'),
  logFormat: z
    .enum(['combined', 'common', 'dev', 'short', 'tiny'])
    .default('combined'),

  // 보안 설정
  jwtSecret: z
    .string()
    .min(32)
    .default('your-super-secret-jwt-key-change-in-production'),
  jwtExpiresIn: z.string().default('24h'),
  bcryptRounds: z.coerce.number().int().min(8).max(15).default(12),

  // CORS 설정 - allowedOrigins는 기본적으로 string이지만 나중에 배열로 변환
  allowedOrigins: z
    .string()
    .default('http://localhost:3000,http://localhost:5173'),

  // 레이트 리미팅 설정
  rateLimitWindowMs: z.coerce.number().int().min(1000).default(900000), // 15분
  rateLimitMaxRequests: z.coerce.number().int().min(1).default(100),

  // API 설정
  apiPrefix: z.string().default('/api/v1'),
  apiVersion: z.string().default('1.0.0'),
});

/**
 * 기본 설정 타입
 */
type BaseConfigType = z.infer<typeof configSchema>;

/**
 * 최종 설정 타입 - allowedOrigins를 배열로 확장
 */
export interface ConfigType extends Omit<BaseConfigType, 'allowedOrigins'> {
  allowedOrigins: string[];
}

/**
 * 환경 변수 파싱 및 검증
 */
const parseConfig = (): ConfigType => {
  // ESLint 환경에서는 안전한 기본값 반환
  if (process.env['ESLINT_ENV'] === 'true') {
    return {
      nodeEnv: 'test' as const,
      port: 3001,
      host: 'localhost',
      logLevel: 'silent' as const,
      logFormat: 'combined' as const,
      jwtSecret: 'test-super-secret-jwt-key-with-more-than-32-characters',
      jwtExpiresIn: '24h',
      bcryptRounds: 12,
      allowedOrigins: ['http://localhost:3000', 'http://localhost:5173'],
      rateLimitWindowMs: 900000,
      rateLimitMaxRequests: 100,
      apiPrefix: '/api/v1',
      apiVersion: '1.0.0',
    };
  }

  const rawConfig = {
    nodeEnv: process.env['NODE_ENV'],
    port: process.env['PORT'],
    host: process.env['HOST'],
    logLevel: process.env['LOG_LEVEL'],
    logFormat: process.env['LOG_FORMAT'],
    jwtSecret: process.env['JWT_SECRET'],
    jwtExpiresIn: process.env['JWT_EXPIRES_IN'],
    bcryptRounds: process.env['BCRYPT_ROUNDS'],
    allowedOrigins: process.env['ALLOWED_ORIGINS'],
    rateLimitWindowMs: process.env['RATE_LIMIT_WINDOW_MS'],
    rateLimitMaxRequests: process.env['RATE_LIMIT_MAX_REQUESTS'],
    apiPrefix: process.env['API_PREFIX'],
    apiVersion: process.env['API_VERSION'],
  };

  try {
    const parsedConfig = configSchema.parse(rawConfig);

    // allowedOrigins를 배열로 변환
    const allowedOriginsArray = parsedConfig.allowedOrigins
      .split(',')
      .map(origin => origin.trim())
      .filter(origin => origin.length > 0);

    return {
      ...parsedConfig,
      allowedOrigins: allowedOriginsArray,
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      // 테스트 환경에서는 에러를 출력하되 프로세스를 종료하지 않음
      if (
        process.env['NODE_ENV'] === 'test' ||
        (process.env['CI'] != null && process.env['CI'].length > 0)
      ) {
        console.warn('⚠️ 환경 변수 검증 실패 (테스트 환경):');
        error.errors.forEach(err => {
          console.warn(`  - ${err.path.join('.')}: ${err.message}`);
        });
        // 기본값으로 fallback
        return {
          nodeEnv: 'test' as const,
          port: 3001,
          host: 'localhost',
          logLevel: 'silent' as const,
          logFormat: 'combined' as const,
          jwtSecret: 'test-super-secret-jwt-key-with-more-than-32-characters',
          jwtExpiresIn: '24h',
          bcryptRounds: 12,
          allowedOrigins: ['http://localhost:3000', 'http://localhost:5173'],
          rateLimitWindowMs: 900000,
          rateLimitMaxRequests: 100,
          apiPrefix: '/api/v1',
          apiVersion: '1.0.0',
        };
      } else {
        console.error('❌ 환경 변수 검증 실패:');
        error.errors.forEach(err => {
          console.error(`  - ${err.path.join('.')}: ${err.message}`);
        });
        process.exit(1);
      }
    }
    throw error;
  }
};

/**
 * 검증된 설정 객체
 */
let configCache: ConfigType | null = null;

/**
 * Config를 지연 로딩하는 함수
 */
export const loadConfig = (): ConfigType => {
  if (configCache === null) {
    try {
      configCache = parseConfig();
    } catch (error) {
      // ESLint나 다른 도구에서 config를 로드할 때 에러가 발생하면 기본값 사용
      if (
        typeof process !== 'undefined' &&
        process.env != null &&
        process.env['NODE_ENV'] !== 'test'
      ) {
        console.warn('⚠️ Config 로드 실패, 기본값 사용:', error);
      }
      configCache = {
        nodeEnv:
          (process.env?.['NODE_ENV'] as
            | 'development'
            | 'production'
            | 'test') ?? 'test',
        port: 3001,
        host: 'localhost',
        logLevel: 'silent' as const,
        logFormat: 'combined' as const,
        jwtSecret: 'test-super-secret-jwt-key-with-more-than-32-characters',
        jwtExpiresIn: '24h',
        bcryptRounds: 12,
        allowedOrigins: ['http://localhost:3000', 'http://localhost:5173'],
        rateLimitWindowMs: 900000,
        rateLimitMaxRequests: 100,
        apiPrefix: '/api/v1',
        apiVersion: '1.0.0',
      };
    }
  }
  return configCache;
};

/**
 * Config 객체 - 조건부 로딩으로 ESLint 문제 해결
 */
export const config =
  typeof process !== 'undefined' && process.env != null
    ? {
        get nodeEnv(): ConfigType['nodeEnv'] {
          return loadConfig().nodeEnv;
        },
        get port(): ConfigType['port'] {
          return loadConfig().port;
        },
        get host(): ConfigType['host'] {
          return loadConfig().host;
        },
        get logLevel(): ConfigType['logLevel'] {
          return loadConfig().logLevel;
        },
        get logFormat(): ConfigType['logFormat'] {
          return loadConfig().logFormat;
        },
        get jwtSecret(): ConfigType['jwtSecret'] {
          return loadConfig().jwtSecret;
        },
        get jwtExpiresIn(): ConfigType['jwtExpiresIn'] {
          return loadConfig().jwtExpiresIn;
        },
        get bcryptRounds(): ConfigType['bcryptRounds'] {
          return loadConfig().bcryptRounds;
        },
        get allowedOrigins(): ConfigType['allowedOrigins'] {
          return loadConfig().allowedOrigins;
        },
        get rateLimitWindowMs(): ConfigType['rateLimitWindowMs'] {
          return loadConfig().rateLimitWindowMs;
        },
        get rateLimitMaxRequests(): ConfigType['rateLimitMaxRequests'] {
          return loadConfig().rateLimitMaxRequests;
        },
        get apiPrefix(): ConfigType['apiPrefix'] {
          return loadConfig().apiPrefix;
        },
        get apiVersion(): ConfigType['apiVersion'] {
          return loadConfig().apiVersion;
        },
      }
    : {
        nodeEnv: 'test' as const,
        port: 3001,
        host: 'localhost',
        logLevel: 'silent' as const,
        logFormat: 'combined' as const,
        jwtSecret: 'test-super-secret-jwt-key-with-more-than-32-characters',
        jwtExpiresIn: '24h',
        bcryptRounds: 12,
        allowedOrigins: ['http://localhost:3000', 'http://localhost:5173'],
        rateLimitWindowMs: 900000,
        rateLimitMaxRequests: 100,
        apiPrefix: '/api/v1',
        apiVersion: '1.0.0',
      };

/**
 * 개발 환경 여부 확인
 */
export const isDevelopment = (): boolean => config.nodeEnv === 'development';

/**
 * 프로덕션 환경 여부 확인
 */
export const isProduction = (): boolean => config.nodeEnv === 'production';

/**
 * 테스트 환경 여부 확인
 */
export const isTest = (): boolean => config.nodeEnv === 'test';
