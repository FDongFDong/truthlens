/**
 * TruthLens API 에러 처리 및 재시도 로직
 *
 * 의도: 네트워크 에러, 타임아웃, 서버 오류에 대한 포괄적 처리
 * 특징: 지수 백오프, 회로차단기, 에러 분류 및 로깅
 */

import { toast } from 'react-hot-toast';

/**
 * 에러 타입 분류
 */
export enum ErrorType {
  NETWORK = 'NETWORK',
  TIMEOUT = 'TIMEOUT',
  SERVER = 'SERVER',
  CLIENT = 'CLIENT',
  VALIDATION = 'VALIDATION',
  RATE_LIMIT = 'RATE_LIMIT',
  UNKNOWN = 'UNKNOWN'
}

/**
 * 재시도 설정
 */
export interface RetryConfig {
  maxAttempts: number;
  baseDelay: number; // ms
  maxDelay: number; // ms
  backoffMultiplier: number;
  jitter: boolean;
  retryCondition: (error: TruthLensError) => boolean;
}

/**
 * 회로차단기 상태
 */
export enum CircuitState {
  CLOSED = 'CLOSED',
  OPEN = 'OPEN',
  HALF_OPEN = 'HALF_OPEN'
}

/**
 * 향상된 에러 클래스
 */
export class TruthLensError extends Error {
  public readonly type: ErrorType;
  public readonly status?: number;
  public readonly code?: string;
  public readonly timestamp: string;
  public requestId?: string;
  public readonly retryable: boolean;
  public readonly userMessage: string;
  public readonly originalError?: Error;

  constructor(
    message: string,
    type: ErrorType = ErrorType.UNKNOWN,
    status?: number,
    code?: string,
    userMessage?: string,
    originalError?: Error,
    requestId?: string
  ) {
    super(message);
    this.name = 'TruthLensError';
    this.type = type;
    this.status = status;
    this.code = code;
    this.timestamp = new Date().toISOString();
    this.retryable = this.isRetryable();
    this.userMessage = userMessage || this.getDefaultUserMessage();
    this.originalError = originalError;
    this.requestId = requestId;
  }

  private isRetryable(): boolean {
    switch (this.type) {
      case ErrorType.NETWORK:
      case ErrorType.TIMEOUT:
        return true;
      case ErrorType.SERVER:
        return this.status ? this.status >= 500 || this.status === 429 : true;
      case ErrorType.RATE_LIMIT:
        return true;
      default:
        return false;
    }
  }

  private getDefaultUserMessage(): string {
    switch (this.type) {
      case ErrorType.NETWORK:
        return '네트워크 연결을 확인해주세요';
      case ErrorType.TIMEOUT:
        return '요청 시간이 초과되었습니다. 다시 시도해주세요';
      case ErrorType.SERVER:
        return '서버에 일시적인 문제가 발생했습니다';
      case ErrorType.CLIENT:
        return '요청 형식에 오류가 있습니다';
      case ErrorType.VALIDATION:
        return '입력 데이터를 확인해주세요';
      case ErrorType.RATE_LIMIT:
        return '요청이 너무 많습니다. 잠시 후 다시 시도해주세요';
      default:
        return '알 수 없는 오류가 발생했습니다';
    }
  }

  /**
   * 로깅용 직렬화
   */
  toLogObject() {
    return {
      name: this.name,
      message: this.message,
      type: this.type,
      status: this.status,
      code: this.code,
      timestamp: this.timestamp,
      requestId: this.requestId,
      retryable: this.retryable,
      userMessage: this.userMessage,
      stack: this.stack,
      originalError: this.originalError?.message
    };
  }
}

/**
 * 에러 분류기
 */
export class ErrorClassifier {
  static classify(error: Error | Response | unknown): TruthLensError {
    // 이미 분류된 에러
    if (error instanceof TruthLensError) {
      return error;
    }

    // Response 객체 (fetch API)
    if (error instanceof Response) {
      return this.classifyHttpResponse(error);
    }

    // DOMException (AbortError 등)
    if (error instanceof DOMException) {
      if (error.name === 'AbortError') {
        return new TruthLensError(
          'Request was aborted',
          ErrorType.TIMEOUT,
          408,
          'TIMEOUT',
          '요청이 취소되었습니다',
          error
        );
      }
    }

    // TypeError (네트워크 에러)
    if (error instanceof TypeError && error.message.includes('fetch')) {
      return new TruthLensError(
        'Network error occurred',
        ErrorType.NETWORK,
        0,
        'NETWORK_ERROR',
        '네트워크 연결을 확인해주세요',
        error
      );
    }

    // 일반 Error
    if (error instanceof Error) {
      return new TruthLensError(
        error.message,
        ErrorType.UNKNOWN,
        undefined,
        'UNKNOWN_ERROR',
        '알 수 없는 오류가 발생했습니다',
        error
      );
    }

    // 알 수 없는 타입
    return new TruthLensError(
      'Unknown error occurred',
      ErrorType.UNKNOWN,
      undefined,
      'UNKNOWN_ERROR',
      '알 수 없는 오류가 발생했습니다'
    );
  }

  private static classifyHttpResponse(response: Response): TruthLensError {
    const status = response.status;
    const statusText = response.statusText;

    let type: ErrorType;
    let code: string;

    if (status >= 400 && status < 500) {
      if (status === 429) {
        type = ErrorType.RATE_LIMIT;
        code = 'RATE_LIMIT';
      } else if (status === 400 || status === 422) {
        type = ErrorType.VALIDATION;
        code = 'VALIDATION_ERROR';
      } else {
        type = ErrorType.CLIENT;
        code = 'CLIENT_ERROR';
      }
    } else if (status >= 500) {
      type = ErrorType.SERVER;
      code = 'SERVER_ERROR';
    } else {
      type = ErrorType.UNKNOWN;
      code = 'HTTP_ERROR';
    }

    return new TruthLensError(
      `HTTP ${status}: ${statusText}`,
      type,
      status,
      code
    );
  }
}

/**
 * 재시도 로직
 */
export class RetryManager {
  private static readonly DEFAULT_CONFIG: RetryConfig = {
    maxAttempts: 3,
    baseDelay: 1000,
    maxDelay: 30000,
    backoffMultiplier: 2,
    jitter: true,
    retryCondition: (error) => error.retryable
  };

  static async executeWithRetry<T>(
    operation: () => Promise<T>,
    config: Partial<RetryConfig> = {}
  ): Promise<T> {
    const finalConfig = { ...this.DEFAULT_CONFIG, ...config };
    let lastError: TruthLensError;

    for (let attempt = 1; attempt <= finalConfig.maxAttempts; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = ErrorClassifier.classify(error);

        // 재시도 불가능한 에러
        if (!finalConfig.retryCondition(lastError)) {
          throw lastError;
        }

        // 마지막 시도
        if (attempt === finalConfig.maxAttempts) {
          throw lastError;
        }

        // 지연 시간 계산
        const delay = this.calculateDelay(
          attempt,
          finalConfig.baseDelay,
          finalConfig.maxDelay,
          finalConfig.backoffMultiplier,
          finalConfig.jitter
        );

        console.warn(`재시도 ${attempt}/${finalConfig.maxAttempts} - ${delay}ms 후 재시도`, {
          error: lastError.toLogObject(),
          attempt,
          delay
        });

        await this.sleep(delay);
      }
    }

    throw lastError!;
  }

  private static calculateDelay(
    attempt: number,
    baseDelay: number,
    maxDelay: number,
    multiplier: number,
    jitter: boolean
  ): number {
    let delay = baseDelay * Math.pow(multiplier, attempt - 1);
    delay = Math.min(delay, maxDelay);

    if (jitter) {
      // ±25% 지터 추가
      const jitterAmount = delay * 0.25;
      delay += (Math.random() - 0.5) * 2 * jitterAmount;
    }

    return Math.max(delay, 0);
  }

  private static sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

/**
 * 회로차단기 패턴
 */
export class CircuitBreaker {
  private state: CircuitState = CircuitState.CLOSED;
  private failureCount = 0;
  private lastFailureTime = 0;
  private nextAttemptTime = 0;

  constructor(
    private readonly threshold: number = 5,
    private readonly timeout: number = 60000, // 1분
    private readonly monitoringPeriod: number = 10000 // 10초
  ) {}

  async execute<T>(operation: () => Promise<T>): Promise<T> {
    if (this.state === CircuitState.OPEN) {
      if (Date.now() < this.nextAttemptTime) {
        throw new TruthLensError(
          'Circuit breaker is open',
          ErrorType.SERVER,
          503,
          'CIRCUIT_OPEN',
          '서비스가 일시적으로 중단되었습니다'
        );
      }
      this.state = CircuitState.HALF_OPEN;
    }

    try {
      const result = await operation();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  private onSuccess(): void {
    this.failureCount = 0;
    this.state = CircuitState.CLOSED;
  }

  private onFailure(): void {
    this.failureCount++;
    this.lastFailureTime = Date.now();

    if (this.failureCount >= this.threshold) {
      this.state = CircuitState.OPEN;
      this.nextAttemptTime = Date.now() + this.timeout;
    }
  }

  getState(): CircuitState {
    return this.state;
  }

  getMetrics() {
    return {
      state: this.state,
      failureCount: this.failureCount,
      lastFailureTime: this.lastFailureTime,
      nextAttemptTime: this.nextAttemptTime
    };
  }
}

/**
 * 에러 로거
 */
export class ErrorLogger {
  private static errors: TruthLensError[] = [];
  private static readonly MAX_ERRORS = 100;

  static log(error: TruthLensError): void {
    // 메모리에 저장
    this.errors.unshift(error);
    if (this.errors.length > this.MAX_ERRORS) {
      this.errors.pop();
    }

    // 콘솔 로그
    const logLevel = this.getLogLevel(error);
    console[logLevel]('TruthLens Error:', error.toLogObject());

    // 사용자 알림
    this.notifyUser(error);

    // 외부 로깅 서비스로 전송 (개발 환경에서는 건너뛰기)
    if (process.env.NODE_ENV === 'production') {
      this.sendToExternalLogger(error);
    }
  }

  private static getLogLevel(error: TruthLensError): 'error' | 'warn' | 'info' {
    switch (error.type) {
      case ErrorType.SERVER:
      case ErrorType.UNKNOWN:
        return 'error';
      case ErrorType.NETWORK:
      case ErrorType.TIMEOUT:
        return 'warn';
      default:
        return 'info';
    }
  }

  private static notifyUser(error: TruthLensError): void {
    // 중복 토스트 방지
    const recentSimilarError = this.errors
      .slice(0, 5)
      .find(e => e.type === error.type && e.code === error.code);

    if (!recentSimilarError || Date.now() - new Date(recentSimilarError.timestamp).getTime() > 5000) {
      toast.error(error.userMessage, {
        id: `${error.type}-${error.code}`,
        duration: 5000
      });
    }
  }

  private static async sendToExternalLogger(error: TruthLensError): Promise<void> {
    try {
      // 실제 프로덕션에서는 Sentry, LogRocket 등으로 전송
      await fetch('/api/v1/logs/errors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(error.toLogObject())
      });
    } catch (logError) {
      console.warn('Failed to send error to external logger:', logError);
    }
  }

  static getRecentErrors(count: number = 10): TruthLensError[] {
    return this.errors.slice(0, count);
  }

  static getErrorStats() {
    const errorsByType = this.errors.reduce((acc, error) => {
      acc[error.type] = (acc[error.type] || 0) + 1;
      return acc;
    }, {} as Record<ErrorType, number>);

    const recentErrors = this.errors.filter(
      error => Date.now() - new Date(error.timestamp).getTime() < 60000 // 1분 이내
    );

    return {
      total: this.errors.length,
      recent: recentErrors.length,
      byType: errorsByType,
      errorRate: recentErrors.length / Math.max(1, this.errors.length)
    };
  }

  static clearErrors(): void {
    this.errors = [];
  }
}

// 전역 회로차단기 인스턴스
export const globalCircuitBreaker = new CircuitBreaker();

/**
 * 기본 에러 처리 설정
 */
export const defaultRetryConfig: RetryConfig = {
  maxAttempts: 3,
  baseDelay: 1000,
  maxDelay: 30000,
  backoffMultiplier: 2,
  jitter: true,
  retryCondition: (error) => {
    // 네트워크, 타임아웃, 5xx 서버 에러, Rate limit은 재시도
    return [
      ErrorType.NETWORK,
      ErrorType.TIMEOUT,
      ErrorType.SERVER,
      ErrorType.RATE_LIMIT
    ].includes(error.type);
  }
};