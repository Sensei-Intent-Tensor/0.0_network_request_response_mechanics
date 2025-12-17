/**
 * State & Cache Tensor Types
 * 
 * Type definitions for T_state tensor and caching
 */

// ═══════════════════════════════════════════════════════════════
// STATE TENSOR
// ═══════════════════════════════════════════════════════════════

export interface StateTensor {
  /** Pre-request state capture */
  preRequest: PreRequestStateConfig;
  
  /** Post-response state capture */
  postResponse: PostResponseStateConfig;
  
  /** Aggregate metrics configuration */
  aggregate: AggregateConfig;
  
  /** Feedback triggers */
  feedback: FeedbackConfig;
  
  /** State persistence */
  persistence: PersistenceConfig;
}

export interface PreRequestStateConfig {
  /** Capture timestamp */
  captureTimestamp: boolean;
  
  /** Capture input hash for deduplication */
  captureInputHash: boolean;
  
  /** Capture request size */
  captureRequestSize: boolean;
  
  /** Custom capture fields */
  customCapture?: (input: unknown) => Record<string, unknown>;
}

export interface PostResponseStateConfig {
  /** Capture timestamp */
  captureTimestamp: boolean;
  
  /** Capture latency */
  captureLatency: boolean;
  
  /** Capture response size */
  captureSizeBytes: boolean;
  
  /** Capture status code */
  captureStatusCode: boolean;
  
  /** Capture headers */
  captureHeaders: boolean;
  
  /** Custom capture fields */
  customCapture?: (response: unknown) => Record<string, unknown>;
}

export interface AggregateConfig {
  /** Track success rate */
  trackSuccessRate: boolean;
  
  /** Track average latency */
  trackAverageLatency: boolean;
  
  /** Track error distribution */
  trackErrorDistribution: boolean;
  
  /** Track cache hit rate */
  trackCacheHitRate: boolean;
  
  /** Rolling window size */
  windowSize: number;
  
  /** Window type */
  windowType: 'count' | 'time';
  
  /** Time window duration (ms) if windowType is 'time' */
  windowDuration?: number;
  
  /** Percentiles to track */
  percentiles: number[];
}

export interface FeedbackConfig {
  /** Success rate threshold trigger */
  onSuccessRateBelow: ThresholdTrigger;
  
  /** Latency threshold trigger */
  onLatencyAbove: ThresholdTrigger;
  
  /** Consecutive error trigger */
  onConsecutiveErrors: ThresholdTrigger;
  
  /** Cache hit rate trigger */
  onCacheHitRateBelow?: ThresholdTrigger;
  
  /** Custom triggers */
  customTriggers?: CustomTrigger[];
}

export interface ThresholdTrigger {
  /** Threshold value */
  threshold: number;
  
  /** Action to take */
  action: FeedbackAction;
  
  /** Cooldown between actions (ms) */
  cooldown?: number;
  
  /** Custom callback */
  callback?: (metrics: AggregateMetrics) => void;
}

export type FeedbackAction = 
  | 'reduceThrottle'
  | 'increaseThrottle'
  | 'increaseTimeout'
  | 'decreaseTimeout'
  | 'pauseRequests'
  | 'resumeRequests'
  | 'openCircuitBreaker'
  | 'clearCache'
  | 'alert'
  | 'custom';

export interface CustomTrigger {
  /** Trigger name */
  name: string;
  
  /** Condition to evaluate */
  condition: (metrics: AggregateMetrics) => boolean;
  
  /** Action to take */
  action: FeedbackAction | ((metrics: AggregateMetrics) => void);
  
  /** Cooldown between triggers (ms) */
  cooldown: number;
}

export interface AggregateMetrics {
  /** Total request count */
  totalRequests: number;
  
  /** Success count */
  successCount: number;
  
  /** Error count */
  errorCount: number;
  
  /** Success rate (0-1) */
  successRate: number;
  
  /** Consecutive errors */
  consecutiveErrors: number;
  
  /** Average latency (ms) */
  averageLatency: number;
  
  /** Latency percentiles */
  latencyPercentiles: Record<number, number>;
  
  /** Error distribution by type */
  errorDistribution: Record<string, number>;
  
  /** Cache hit count */
  cacheHits: number;
  
  /** Cache miss count */
  cacheMisses: number;
  
  /** Cache hit rate (0-1) */
  cacheHitRate: number;
  
  /** Window start time */
  windowStart: number;
  
  /** Window end time */
  windowEnd: number;
}

export interface PersistenceConfig {
  /** Enable state persistence */
  enabled: boolean;
  
  /** Storage type */
  storage: 'memory' | 'localStorage' | 'sessionStorage' | 'indexedDB';
  
  /** Storage key */
  key: string;
  
  /** Persist interval (ms) */
  persistInterval: number;
  
  /** State to persist */
  persistFields: (keyof AggregateMetrics)[];
}

// ═══════════════════════════════════════════════════════════════
// CACHE TENSOR
// ═══════════════════════════════════════════════════════════════

export interface CacheTensor {
  /** Enable caching */
  enabled: boolean;
  
  /** Cache strategy */
  strategy: CacheStrategy;
  
  /** Default TTL (ms) */
  defaultTtl: number;
  
  /** Stale-while-revalidate time (ms) */
  staleTime: number;
  
  /** Maximum cache size */
  maxSize: number;
  
  /** Size calculation method */
  sizeCalculation: 'count' | 'bytes';
  
  /** Eviction policy */
  evictionPolicy: EvictionPolicy;
  
  /** Cache key generation */
  keyGeneration: KeyGenerationConfig;
  
  /** Cache storage */
  storage: CacheStorageConfig;
  
  /** Request deduplication */
  deduplication: DeduplicationConfig;
}

export type CacheStrategy = 
  | 'cache-first'
  | 'network-first'
  | 'stale-while-revalidate'
  | 'cache-only'
  | 'network-only';

export type EvictionPolicy = 
  | 'lru'      // Least Recently Used
  | 'lfu'      // Least Frequently Used
  | 'fifo'     // First In First Out
  | 'ttl';     // Time To Live based

export interface KeyGenerationConfig {
  /** Include URL in key */
  includeUrl: boolean;
  
  /** Include method in key */
  includeMethod: boolean;
  
  /** Include headers in key */
  includeHeaders: string[];
  
  /** Include body in key */
  includeBody: boolean;
  
  /** Custom key generator */
  customGenerator?: (request: CacheKeyInput) => string;
  
  /** Hash algorithm */
  hashAlgorithm: 'md5' | 'sha1' | 'sha256' | 'none';
}

export interface CacheKeyInput {
  url: string;
  method: string;
  headers: Record<string, string>;
  body?: unknown;
}

export interface CacheStorageConfig {
  /** Storage type */
  type: 'memory' | 'localStorage' | 'sessionStorage' | 'indexedDB';
  
  /** IndexedDB database name */
  dbName?: string;
  
  /** IndexedDB store name */
  storeName?: string;
  
  /** Serialize/deserialize functions */
  serializer?: {
    serialize: (value: unknown) => string;
    deserialize: (value: string) => unknown;
  };
}

export interface DeduplicationConfig {
  /** Enable request deduplication */
  enabled: boolean;
  
  /** Deduplication window (ms) */
  window: number;
  
  /** Methods to deduplicate */
  methods: string[];
}

// ═══════════════════════════════════════════════════════════════
// CACHE ENTRY TYPES
// ═══════════════════════════════════════════════════════════════

export interface CacheEntry<T = unknown> {
  /** Cache key */
  key: string;
  
  /** Cached value */
  value: T;
  
  /** Creation timestamp */
  createdAt: number;
  
  /** Last accessed timestamp */
  accessedAt: number;
  
  /** Access count */
  accessCount: number;
  
  /** Time to live (ms) */
  ttl: number;
  
  /** Stale time (ms) */
  staleTime: number;
  
  /** Size in bytes */
  size: number;
  
  /** Tags for invalidation */
  tags: string[];
  
  /** Associated request metadata */
  metadata?: CacheMetadata;
}

export interface CacheMetadata {
  url: string;
  method: string;
  statusCode: number;
  headers: Record<string, string>;
  etag?: string;
  lastModified?: string;
}

export interface CacheStats {
  /** Number of entries */
  size: number;
  
  /** Total size in bytes */
  bytes: number;
  
  /** Hit count */
  hits: number;
  
  /** Miss count */
  misses: number;
  
  /** Hit rate (0-1) */
  hitRate: number;
  
  /** Eviction count */
  evictions: number;
  
  /** Oldest entry age (ms) */
  oldestEntry: number;
  
  /** Average entry age (ms) */
  averageAge: number;
}

// ═══════════════════════════════════════════════════════════════
// OBSERVABLE STATE
// ═══════════════════════════════════════════════════════════════

export interface ObservableState {
  /** Current execution phase */
  phase: ExecutionPhase;
  
  /** Active requests count */
  activeRequests: number;
  
  /** Pending requests in queue */
  queuedRequests: number;
  
  /** Circuit breaker state */
  circuitBreaker: CircuitBreakerState;
  
  /** Current throttle state */
  throttleState: ThrottleState;
  
  /** Aggregate metrics */
  metrics: AggregateMetrics;
  
  /** Cache stats */
  cacheStats: CacheStats;
  
  /** Last error */
  lastError: NetworkError | null;
  
  /** Last successful request time */
  lastSuccessTime: number | null;
}

export type ExecutionPhase = 
  | 'idle'
  | 'forming-request'
  | 'preflight'
  | 'cache-check'
  | 'fetching'
  | 'transforming'
  | 'validating'
  | 'complete'
  | 'error';

export interface CircuitBreakerState {
  state: 'closed' | 'open' | 'half-open';
  failureCount: number;
  successCount: number;
  openedAt: number | null;
  nextAttempt: number | null;
}

export interface ThrottleState {
  /** Current requests per second */
  currentRate: number;
  
  /** Allowed requests per second */
  allowedRate: number;
  
  /** Queue size */
  queueSize: number;
  
  /** Is throttled */
  isThrottled: boolean;
  
  /** Time until next allowed request */
  nextAllowedAt: number;
}

// Import NetworkError from error.types
import type { NetworkError } from './error.types';
