/**
 * Error Tensor Types
 * 
 * Type definitions for T_error tensor
 */

// ═══════════════════════════════════════════════════════════════
// ERROR TENSOR
// ═══════════════════════════════════════════════════════════════

export interface ErrorTensor {
  /** Error type classification */
  errorTypes: ErrorTypeClassification;
  
  /** Recovery strategies */
  recovery: RecoveryStrategies;
  
  /** Error output configuration */
  errorOutput: ErrorOutputConfig;
  
  /** Circuit breaker configuration */
  circuitBreaker: CircuitBreakerConfig;
}

// ═══════════════════════════════════════════════════════════════
// ERROR CLASSIFICATION
// ═══════════════════════════════════════════════════════════════

export interface ErrorTypeClassification {
  /** Network-level errors */
  network: ErrorPattern[];
  
  /** Authentication errors */
  auth: ErrorPattern[];
  
  /** Rate limiting errors */
  rateLimit: ErrorPattern[];
  
  /** Server failure errors */
  serverFailure: ErrorPattern[];
  
  /** Client errors */
  clientError: ErrorPattern[];
  
  /** Parse/transform errors */
  parse: ErrorPattern[];
  
  /** Validation errors */
  validation: ErrorPattern[];
  
  /** Timeout errors */
  timeout: ErrorPattern[];
  
  /** Custom error types */
  custom?: Record<string, ErrorPattern[]>;
}

export type ErrorPattern = string | number | RegExp;

export type ErrorCategory = 
  | 'network'
  | 'auth'
  | 'rateLimit'
  | 'serverFailure'
  | 'clientError'
  | 'parse'
  | 'validation'
  | 'timeout'
  | 'unknown';

// ═══════════════════════════════════════════════════════════════
// RECOVERY STRATEGIES
// ═══════════════════════════════════════════════════════════════

export interface RecoveryStrategies {
  /** Network error recovery */
  network: RecoveryConfig;
  
  /** Auth error recovery */
  auth: AuthRecoveryConfig;
  
  /** Rate limit recovery */
  rateLimit: RateLimitRecoveryConfig;
  
  /** Server failure recovery */
  serverFailure: RecoveryConfig;
  
  /** Client error recovery */
  clientError: RecoveryConfig;
  
  /** Parse error recovery */
  parse: FallbackRecoveryConfig;
  
  /** Validation error recovery */
  validation: FallbackRecoveryConfig;
  
  /** Timeout recovery */
  timeout: RecoveryConfig;
  
  /** Default recovery for unclassified errors */
  default: RecoveryConfig;
}

export interface RecoveryConfig {
  /** Recovery strategy */
  strategy: RecoveryStrategy;
  
  /** Maximum recovery attempts */
  maxAttempts: number;
  
  /** Backoff multiplier for retries */
  backoffMultiplier: number;
  
  /** Maximum backoff time */
  maxBackoff: number;
  
  /** Jitter for backoff randomization */
  jitter: boolean;
  
  /** Actions after all attempts fail */
  onExhausted: ExhaustedAction;
}

export type RecoveryStrategy = 
  | 'retry'
  | 'retryWithBackoff'
  | 'fallback'
  | 'ignore'
  | 'abort'
  | 'queue'
  | 'custom';

export type ExhaustedAction = 
  | 'error'
  | 'fallback'
  | 'null'
  | 'lastValue';

export interface AuthRecoveryConfig extends RecoveryConfig {
  /** Refresh token before retry */
  refreshFirst: boolean;
  
  /** Redirect to login on failure */
  redirectToLogin: boolean;
  
  /** Login redirect URL */
  loginUrl?: string;
}

export interface RateLimitRecoveryConfig extends RecoveryConfig {
  /** How to determine wait time */
  waitTimeSource: 'header' | 'fixed' | 'exponential';
  
  /** Header name for retry-after */
  retryAfterHeader: string;
  
  /** Fixed wait time in ms */
  fixedWaitTime: number;
  
  /** Maximum wait time */
  maxWaitTime: number;
}

export interface FallbackRecoveryConfig extends RecoveryConfig {
  /** Fallback value to use */
  fallbackValue: unknown;
  
  /** Use default from mapper config */
  useMapperDefault: boolean;
  
  /** Custom fallback function */
  fallbackFn?: (error: Error, context: ErrorContext) => unknown;
}

export interface ErrorContext {
  /** Original request */
  request: {
    url: string;
    method: string;
    headers: Record<string, string>;
  };
  
  /** Response if available */
  response?: {
    status: number;
    statusText: string;
    headers: Record<string, string>;
    body?: string;
  };
  
  /** Number of attempts made */
  attemptCount: number;
  
  /** Total elapsed time */
  elapsedTime: number;
  
  /** Execution ID */
  executionId: string;
}

// ═══════════════════════════════════════════════════════════════
// ERROR OUTPUT
// ═══════════════════════════════════════════════════════════════

export interface ErrorOutputConfig {
  /** Capture stack traces */
  captureStack: boolean;
  
  /** Include request details in error */
  includeRequest: boolean;
  
  /** Include response details in error */
  includeResponse: boolean;
  
  /** Sanitize sensitive data */
  sanitize: boolean;
  
  /** Fields to redact */
  redactFields: string[];
  
  /** Error destination */
  destination: ErrorDestination;
  
  /** Custom error reporter */
  reporter?: ErrorReporter;
  
  /** Alert threshold for consecutive errors */
  alertThreshold: number;
  
  /** Alert callback */
  onAlert?: (errors: NetworkError[]) => void;
}

export type ErrorDestination = 
  | 'console'
  | 'memory'
  | 'callback'
  | 'silent';

export type ErrorReporter = (
  error: NetworkError,
  context: ErrorContext
) => void | Promise<void>;

export interface NetworkError {
  /** Error category */
  category: ErrorCategory;
  
  /** Error code */
  code: string;
  
  /** Human-readable message */
  message: string;
  
  /** HTTP status code if applicable */
  statusCode?: number;
  
  /** Original error */
  cause?: Error;
  
  /** Stack trace */
  stack?: string;
  
  /** Timestamp */
  timestamp: number;
  
  /** Execution ID */
  executionId: string;
  
  /** Is retryable */
  retryable: boolean;
  
  /** Recovery strategy used */
  recoveryStrategy?: RecoveryStrategy;
  
  /** Additional details */
  details?: Record<string, unknown>;
}

// ═══════════════════════════════════════════════════════════════
// CIRCUIT BREAKER
// ═══════════════════════════════════════════════════════════════

export interface CircuitBreakerConfig {
  /** Enable circuit breaker */
  enabled: boolean;
  
  /** Failure threshold to open circuit */
  failureThreshold: number;
  
  /** Success threshold to close circuit */
  successThreshold: number;
  
  /** Time to wait before half-open (ms) */
  resetTimeout: number;
  
  /** Monitor window size (ms) */
  monitorWindow: number;
  
  /** Volume threshold (min requests before opening) */
  volumeThreshold: number;
  
  /** Callback when circuit opens */
  onOpen?: (state: CircuitBreakerState) => void;
  
  /** Callback when circuit closes */
  onClose?: (state: CircuitBreakerState) => void;
  
  /** Callback when circuit half-opens */
  onHalfOpen?: (state: CircuitBreakerState) => void;
}

export interface CircuitBreakerState {
  /** Current state */
  state: 'closed' | 'open' | 'half-open';
  
  /** Failure count in current window */
  failureCount: number;
  
  /** Success count in current window */
  successCount: number;
  
  /** Time circuit opened */
  openedAt?: number;
  
  /** Next reset attempt time */
  nextAttempt?: number;
  
  /** Total requests in window */
  totalRequests: number;
  
  /** Current failure rate */
  failureRate: number;
}

// ═══════════════════════════════════════════════════════════════
// ERROR UTILITIES
// ═══════════════════════════════════════════════════════════════

export interface RetryContext {
  /** Current attempt number (1-based) */
  attempt: number;
  
  /** Previous errors */
  previousErrors: NetworkError[];
  
  /** Total elapsed time */
  elapsedTime: number;
  
  /** Calculated delay before next retry */
  nextDelay: number;
  
  /** Should continue retrying */
  shouldRetry: boolean;
}

export type RetryDecider = (
  error: NetworkError,
  context: RetryContext
) => boolean;

export type DelayCalculator = (
  attempt: number,
  config: RecoveryConfig
) => number;
