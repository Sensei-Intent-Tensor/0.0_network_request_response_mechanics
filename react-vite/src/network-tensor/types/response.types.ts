/**
 * Response & Transport Tensor Types
 * 
 * Type definitions for T_transport and T_response tensors
 */

// ═══════════════════════════════════════════════════════════════
// TRANSPORT TENSOR
// ═══════════════════════════════════════════════════════════════

export interface TransportTensor {
  /** Fetch engine configuration */
  engine: EngineConfig;
  
  /** Timing configuration */
  timing: TimingConfig;
  
  /** Rate limiting configuration */
  throttle: ThrottleConfig;
  
  /** Batch processing configuration */
  batch: BatchConfig;
  
  /** Connection configuration */
  connection: ConnectionConfig;
}

export interface EngineConfig {
  /** Fetch implementation to use */
  provider: 'fetch' | 'axios' | 'custom';
  
  /** Custom fetch function */
  customFetch?: typeof fetch;
  
  /** Request mode */
  mode: RequestMode;
  
  /** Credentials mode */
  credentials: RequestCredentials;
  
  /** Cache mode */
  cache: RequestCache;
  
  /** Redirect mode */
  redirect: RequestRedirect;
  
  /** Referrer policy */
  referrerPolicy: ReferrerPolicy;
}

export interface TimingConfig {
  /** Request timeout in milliseconds */
  timeout: number;
  
  /** Retry delays for each attempt (exponential backoff) */
  retryDelays: number[];
  
  /** Maximum number of retry attempts */
  maxRetries: number;
  
  /** Minimum delay between requests */
  minRequestInterval: number;
}

export interface ThrottleConfig {
  /** Enable rate limiting */
  enabled: boolean;
  
  /** Maximum requests per second */
  requestsPerSecond: number;
  
  /** Maximum requests per minute */
  requestsPerMinute: number;
  
  /** Burst allowance above rate limit */
  burstAllowance: number;
  
  /** Strategy when rate limited */
  throttleStrategy: 'queue' | 'drop' | 'error';
  
  /** Maximum queue size */
  maxQueueSize: number;
}

export interface BatchConfig {
  /** Enable batch processing */
  enabled: boolean;
  
  /** Number of requests per batch */
  batchSize: number;
  
  /** Number of parallel batches */
  parallelBatches: number;
  
  /** Delay between batches in ms */
  delayBetweenBatches: number;
  
  /** Continue on individual request failure */
  continueOnError: boolean;
}

export interface ConnectionConfig {
  /** Keep-alive setting */
  keepAlive: boolean;
  
  /** Keep-alive timeout */
  keepAliveTimeout: number;
  
  /** Maximum concurrent connections */
  maxConnections: number;
  
  /** DNS prefetch */
  dnsPrefetch: boolean;
}

// ═══════════════════════════════════════════════════════════════
// RESPONSE TENSOR
// ═══════════════════════════════════════════════════════════════

export interface ResponseTensor {
  /** Status code classification */
  statusClassification: StatusClassification;
  
  /** Response capture settings */
  capture: CaptureConfig;
  
  /** Content handling configuration */
  contentHandler: ContentHandlerConfig;
  
  /** Metrics collection */
  metrics: MetricsConfig;
}

export interface StatusClassification {
  /** Success status codes */
  success: number[];
  
  /** Redirect status codes */
  redirect: number[];
  
  /** Client error status codes */
  clientError: number[];
  
  /** Server error status codes */
  serverError: number[];
  
  /** Custom classifications */
  custom?: Record<string, number[]>;
}

export interface CaptureConfig {
  /** Capture response headers */
  captureHeaders: boolean;
  
  /** Capture response body */
  captureBody: boolean;
  
  /** Capture timing information */
  captureTimings: boolean;
  
  /** Maximum body size to capture (bytes) */
  maxBodySize: number;
  
  /** Capture specific headers only */
  headerWhitelist?: string[];
  
  /** Headers to exclude from capture */
  headerBlacklist?: string[];
}

export interface ContentHandlerConfig {
  /** Expected response content type */
  expectedType: ContentType;
  
  /** Fallback type if expected fails */
  fallbackType: ContentType;
  
  /** Character encoding */
  encoding: BufferEncoding;
  
  /** Auto-detect content type from headers */
  autoDetect: boolean;
  
  /** Content type overrides by URL pattern */
  typeOverrides?: Record<string, ContentType>;
}

export type ContentType = 
  | 'json'
  | 'text'
  | 'html'
  | 'xml'
  | 'binary'
  | 'blob'
  | 'arrayBuffer'
  | 'formData';

export interface MetricsConfig {
  /** Track request latency */
  trackLatency: boolean;
  
  /** Track response size */
  trackSize: boolean;
  
  /** Track retry count */
  trackRetries: boolean;
  
  /** Track cache hits */
  trackCacheHits: boolean;
  
  /** Metrics destination */
  destination: 'memory' | 'console' | 'callback';
  
  /** Custom metrics callback */
  onMetrics?: (metrics: RequestMetrics) => void;
}

export interface RequestMetrics {
  executionId: string;
  url: string;
  method: string;
  startTime: number;
  endTime: number;
  latency: number;
  statusCode: number;
  responseSize: number;
  retryCount: number;
  cacheHit: boolean;
  error?: string;
}

// ═══════════════════════════════════════════════════════════════
// RESPONSE DATA TYPES
// ═══════════════════════════════════════════════════════════════

export interface ParsedResponse<T = unknown> {
  /** Parsed response data */
  data: T;
  
  /** Raw response text */
  raw: string;
  
  /** Response headers */
  headers: Record<string, string>;
  
  /** HTTP status code */
  status: number;
  
  /** Status text */
  statusText: string;
  
  /** Response timing */
  timing: ResponseTiming;
}

export interface ResponseTiming {
  /** DNS lookup time */
  dns?: number;
  
  /** TCP connection time */
  connect?: number;
  
  /** TLS handshake time */
  tls?: number;
  
  /** Time to first byte */
  ttfb: number;
  
  /** Total request time */
  total: number;
  
  /** Download time */
  download: number;
}

export type StatusCategory = 
  | 'success'
  | 'redirect'
  | 'clientError'
  | 'serverError'
  | 'rateLimit'
  | 'unknown';
