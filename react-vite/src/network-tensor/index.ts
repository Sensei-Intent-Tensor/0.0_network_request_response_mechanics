/**
 * Network Tensor
 * 
 * A comprehensive network request/response framework
 * Built on Intent Tensor Theory for Auto-Workspace-AI
 * 
 * @version 1.0.0
 * @author Auto-Workspace-AI
 */

// Core
export { NetworkTensorExecutor, createNetworkTensorExecutor } from './core/NetworkTensorExecutor';
export { RequestBuilder } from './core/RequestBuilder';
export { ResponseTransformer } from './core/ResponseTransformer';
export { ErrorHandler } from './core/ErrorHandler';
export { StateManager } from './core/StateManager';

// Config
export { defaultConfig, createApiConfig, createScrapingConfig } from './config/defaultConfig';

// Context
export { NetworkTensorProvider, NetworkTensorContext } from './context/NetworkTensorProvider';

// Hooks
export {
  useNetworkTensor,
  useQuery,
  useMutation,
  useNetworkState,
  useLazyQuery,
} from './hooks';

// Types
export type {
  // Main types
  NetworkTensorConfig,
  ExecutionResult,
  ExecutionMetrics,
  ExecutionPhase,
  NetworkTensorError,
  
  // Request types
  RequestTensor,
  ResourceConfig,
  IntentConfig,
  HeaderConfig,
  PayloadConfig,
  AuthConfig,
  RequestInput,
  FormattedRequest,
  HttpMethod,
  
  // Response types
  TransportTensor,
  ResponseTensor,
  RawResponse,
  
  // Transform types
  TransformTensor,
  ParserConfig,
  NormalizerConfig,
  ValidatorConfig,
  MapperConfig,
  
  // Error types
  ErrorTensor,
  RecoveryConfig,
  CircuitBreakerConfig,
  
  // State types
  StateTensor,
  CacheTensor,
  NetworkTensorState,
  
  // Hook types
  UseQueryOptions,
  UseQueryResult,
  UseMutationOptions,
  UseMutationResult,
  
  // Context types
  NetworkTensorContextValue,
  InterceptorSet,
  RequestInterceptor,
  ResponseInterceptor,
  ErrorInterceptor,
} from './types';
