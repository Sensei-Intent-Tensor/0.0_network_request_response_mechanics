/**
 * Network Tensor Type Definitions
 * 
 * Complete TypeScript type system for the Network Tensor framework
 * 
 * @version 1.0.0
 * @author Auto-Workspace-AI
 */

// Re-export all types
export * from './request.types';
export * from './response.types';
export * from './transform.types';
export * from './error.types';
export * from './state.types';

// ═══════════════════════════════════════════════════════════════
// MASTER TENSOR CONFIGURATION TYPE
// ═══════════════════════════════════════════════════════════════

import type { RequestTensor } from './request.types';
import type { TransportTensor, ResponseTensor } from './response.types';
import type { TransformTensor } from './transform.types';
import type { ErrorTensor } from './error.types';
import type { StateTensor, CacheTensor } from './state.types';

export interface NetworkTensorConfig {
  request: RequestTensor;
  transport: TransportTensor;
  response: ResponseTensor;
  transform: TransformTensor;
  error: ErrorTensor;
  state: StateTensor;
  cache: CacheTensor;
}

// ═══════════════════════════════════════════════════════════════
// EXECUTION TYPES
// ═══════════════════════════════════════════════════════════════

export type ExecutionPhase = 
  | 'IDLE'
  | 'REQUEST_FORMATION'
  | 'PREFLIGHT'
  | 'CACHE_CHECK'
  | 'TRANSPORT'
  | 'TRANSFORM'
  | 'VALIDATION'
  | 'COMPLETE'
  | 'ERROR';

export interface ExecutionMetrics {
  executionId: string;
  startTime: number;
  endTime: number;
  latency: number;
  statusCode: number | null;
  retryCount: number;
  cacheHit: boolean;
  transformsApplied: string[];
  phase: ExecutionPhase;
}

export interface ExecutionResult<T = unknown> {
  success: boolean;
  data: T | null;
  error: NetworkTensorError | null;
  metrics: ExecutionMetrics;
  cached: boolean;
  stale: boolean;
}

export interface NetworkTensorError {
  phase: ExecutionPhase;
  message: string;
  code: string;
  statusCode?: number;
  recoveryStrategy?: string;
  retryable: boolean;
  details?: Record<string, unknown>;
}

// ═══════════════════════════════════════════════════════════════
// INPUT/OUTPUT TYPES
// ═══════════════════════════════════════════════════════════════

export interface RequestInput {
  url?: string;
  endpoint?: string;
  method?: HttpMethod;
  headers?: Record<string, string>;
  params?: Record<string, string | number | boolean>;
  body?: unknown;
  timeout?: number;
  signal?: AbortSignal;
  [key: string]: unknown;
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'HEAD' | 'OPTIONS';

export interface FormattedRequest {
  url: string;
  method: HttpMethod;
  headers: Record<string, string>;
  body: string | FormData | null;
  signal?: AbortSignal;
  credentials?: RequestCredentials;
}

export interface RawResponse {
  ok: boolean;
  status: number;
  statusText: string;
  headers: Headers;
  body: unknown;
  latency: number;
}

// ═══════════════════════════════════════════════════════════════
// INTERCEPTOR TYPES
// ═══════════════════════════════════════════════════════════════

export type RequestInterceptor = (
  request: FormattedRequest,
  config: NetworkTensorConfig
) => FormattedRequest | Promise<FormattedRequest>;

export type ResponseInterceptor = (
  response: RawResponse,
  request: FormattedRequest,
  config: NetworkTensorConfig
) => RawResponse | Promise<RawResponse>;

export type ErrorInterceptor = (
  error: NetworkTensorError,
  request: FormattedRequest,
  config: NetworkTensorConfig
) => NetworkTensorError | ExecutionResult | Promise<NetworkTensorError | ExecutionResult>;

export interface InterceptorSet {
  request: RequestInterceptor[];
  response: ResponseInterceptor[];
  error: ErrorInterceptor[];
}

// ═══════════════════════════════════════════════════════════════
// HOOK TYPES
// ═══════════════════════════════════════════════════════════════

export interface UseQueryOptions<T = unknown> {
  enabled?: boolean;
  refetchInterval?: number | false;
  refetchOnWindowFocus?: boolean;
  refetchOnReconnect?: boolean;
  staleTime?: number;
  cacheTime?: number;
  retry?: number | boolean;
  retryDelay?: number | ((attempt: number) => number);
  onSuccess?: (data: T) => void;
  onError?: (error: NetworkTensorError) => void;
  onSettled?: (data: T | null, error: NetworkTensorError | null) => void;
  select?: (data: unknown) => T;
  placeholderData?: T | (() => T);
  keepPreviousData?: boolean;
}

export interface UseQueryResult<T = unknown> {
  data: T | undefined;
  error: NetworkTensorError | null;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  isSuccess: boolean;
  isStale: boolean;
  status: 'idle' | 'loading' | 'error' | 'success';
  refetch: () => Promise<ExecutionResult<T>>;
  remove: () => void;
}

export interface UseMutationOptions<TData = unknown, TVariables = unknown> {
  onMutate?: (variables: TVariables) => Promise<unknown> | unknown;
  onSuccess?: (data: TData, variables: TVariables, context: unknown) => void;
  onError?: (error: NetworkTensorError, variables: TVariables, context: unknown) => void;
  onSettled?: (data: TData | null, error: NetworkTensorError | null, variables: TVariables, context: unknown) => void;
  retry?: number | boolean;
}

export interface UseMutationResult<TData = unknown, TVariables = unknown> {
  data: TData | undefined;
  error: NetworkTensorError | null;
  isLoading: boolean;
  isError: boolean;
  isSuccess: boolean;
  isIdle: boolean;
  status: 'idle' | 'loading' | 'error' | 'success';
  mutate: (variables: TVariables) => void;
  mutateAsync: (variables: TVariables) => Promise<TData>;
  reset: () => void;
}

export interface UseInfiniteQueryOptions<T = unknown> extends UseQueryOptions<T> {
  getNextPageParam?: (lastPage: T, allPages: T[]) => unknown;
  getPreviousPageParam?: (firstPage: T, allPages: T[]) => unknown;
}

export interface UseInfiniteQueryResult<T = unknown> extends Omit<UseQueryResult<T[]>, 'data'> {
  data: { pages: T[]; pageParams: unknown[] } | undefined;
  fetchNextPage: () => Promise<void>;
  fetchPreviousPage: () => Promise<void>;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  isFetchingNextPage: boolean;
  isFetchingPreviousPage: boolean;
}

// ═══════════════════════════════════════════════════════════════
// CONTEXT TYPES
// ═══════════════════════════════════════════════════════════════

export interface NetworkTensorContextValue {
  config: NetworkTensorConfig;
  executor: NetworkTensorExecutorInterface;
  cache: CacheManagerInterface;
  interceptors: InterceptorSet;
  state: NetworkTensorState;
  
  // Methods
  execute: <T>(input: RequestInput) => Promise<ExecutionResult<T>>;
  invalidateQueries: (keyPattern?: string | RegExp) => void;
  prefetch: (input: RequestInput) => Promise<void>;
  setConfig: (config: Partial<NetworkTensorConfig>) => void;
  addInterceptor: (type: keyof InterceptorSet, interceptor: RequestInterceptor | ResponseInterceptor | ErrorInterceptor) => () => void;
}

export interface NetworkTensorState {
  totalRequests: number;
  successCount: number;
  errorCount: number;
  consecutiveErrors: number;
  averageLatency: number;
  cacheHitRate: number;
  circuitBreakerOpen: boolean;
}

// ═══════════════════════════════════════════════════════════════
// INTERFACE CONTRACTS
// ═══════════════════════════════════════════════════════════════

export interface NetworkTensorExecutorInterface {
  execute<T>(input: RequestInput): Promise<ExecutionResult<T>>;
  getMetrics(): NetworkTensorState;
  reset(): void;
  abort(executionId?: string): void;
}

export interface CacheManagerInterface {
  get<T>(key: string): CacheEntry<T> | null;
  set<T>(key: string, value: T, options?: CacheSetOptions): void;
  delete(key: string): boolean;
  clear(): void;
  has(key: string): boolean;
  invalidate(pattern: string | RegExp): number;
  getStats(): CacheStats;
}

export interface CacheEntry<T = unknown> {
  key: string;
  value: T;
  timestamp: number;
  ttl: number;
  staleTime: number;
  tags?: string[];
}

export interface CacheSetOptions {
  ttl?: number;
  staleTime?: number;
  tags?: string[];
}

export interface CacheStats {
  size: number;
  hits: number;
  misses: number;
  hitRate: number;
}

// ═══════════════════════════════════════════════════════════════
// UTILITY TYPES
// ═══════════════════════════════════════════════════════════════

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export type RecursiveRequired<T> = {
  [P in keyof T]-?: T[P] extends object ? RecursiveRequired<T[P]> : T[P];
};

export type QueryKey = string | readonly unknown[];

export type MutationKey = string | readonly unknown[];
