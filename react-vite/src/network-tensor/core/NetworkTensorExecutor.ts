/**
 * Network Tensor Executor
 * 
 * Core execution engine for network operations in React/TypeScript
 * 
 * @version 1.0.0
 * @author Auto-Workspace-AI
 */

import type {
  NetworkTensorConfig,
  ExecutionResult,
  ExecutionMetrics,
  ExecutionPhase,
  RequestInput,
  FormattedRequest,
  RawResponse,
  NetworkTensorError,
  NetworkTensorState,
  InterceptorSet,
} from '../types';
import { RequestBuilder } from './RequestBuilder';
import { ResponseTransformer } from './ResponseTransformer';
import { ErrorHandler } from './ErrorHandler';
import { StateManager } from './StateManager';
import { defaultConfig } from '../config/defaultConfig';

export class NetworkTensorExecutor {
  private config: NetworkTensorConfig;
  private stateManager: StateManager;
  private requestBuilder: RequestBuilder;
  private responseTransformer: ResponseTransformer;
  private errorHandler: ErrorHandler;
  private interceptors: InterceptorSet;
  private abortControllers: Map<string, AbortController>;

  constructor(config?: Partial<NetworkTensorConfig>) {
    this.config = this.mergeConfig(defaultConfig, config);
    this.stateManager = new StateManager(this.config.state);
    this.requestBuilder = new RequestBuilder(this.config.request);
    this.responseTransformer = new ResponseTransformer(this.config.transform);
    this.errorHandler = new ErrorHandler(this.config.error);
    this.interceptors = { request: [], response: [], error: [] };
    this.abortControllers = new Map();
  }

  // ═══════════════════════════════════════════════════════════════
  // MAIN EXECUTION PIPELINE
  // ═══════════════════════════════════════════════════════════════

  async execute<T = unknown>(input: RequestInput): Promise<ExecutionResult<T>> {
    const executionId = this.generateExecutionId();
    const startTime = Date.now();
    
    this.stateManager.setPhase('forming-request');
    console.log(`[${executionId}] ══ Network Tensor Execution Start ══`);

    try {
      // Phase 1: Form Request
      let request = await this.formRequest(input, executionId);
      if (!request) {
        return this.handlePhaseError<T>('REQUEST_FORMATION', new Error('Failed to form request'), executionId, startTime);
      }

      // Run request interceptors
      request = await this.runRequestInterceptors(request);

      // Phase 2: Preflight Check
      this.stateManager.setPhase('preflight');
      const preflightResult = await this.preflightCheck(request, executionId);
      if (!preflightResult.ok) {
        return this.handlePhaseError<T>('PREFLIGHT', new Error(preflightResult.error), executionId, startTime);
      }

      // Phase 3: Cache Check
      this.stateManager.setPhase('cache-check');
      const cachedResult = this.checkCache<T>(request, executionId);
      if (cachedResult) {
        return cachedResult;
      }

      // Phase 4: Execute Request
      this.stateManager.setPhase('fetching');
      const response = await this.executeWithRetry(request, executionId);
      if (response.error) {
        return this.handlePhaseError<T>('TRANSPORT', response.error, executionId, startTime);
      }

      // Run response interceptors
      const interceptedResponse = await this.runResponseInterceptors(response.data!, request);

      // Phase 5: Transform Response
      this.stateManager.setPhase('transforming');
      const transformed = await this.transformResponse<T>(interceptedResponse, executionId);
      if (transformed.error) {
        return this.handlePhaseError<T>('TRANSFORM', transformed.error, executionId, startTime);
      }

      // Phase 6: Validate Output
      this.stateManager.setPhase('validating');
      const validated = this.validateOutput<T>(transformed.data!, executionId);
      if (validated.error) {
        return this.handlePhaseError<T>('VALIDATION', validated.error, executionId, startTime);
      }

      // Success
      this.stateManager.setPhase('complete');
      this.stateManager.recordSuccess(response.data!.latency);
      this.updateCache(request, validated.data!);

      console.log(`[${executionId}] ══ Execution Complete: SUCCESS ══`);

      return {
        success: true,
        data: validated.data!,
        error: null,
        metrics: this.createMetrics(executionId, startTime, response.data!.status, transformed.transformsApplied || []),
        cached: false,
        stale: false,
      };

    } catch (error) {
      return this.handlePhaseError<T>('ERROR', error as Error, executionId, startTime);
    } finally {
      this.abortControllers.delete(executionId);
    }
  }

  // ═══════════════════════════════════════════════════════════════
  // PHASE 1: REQUEST FORMATION
  // ═══════════════════════════════════════════════════════════════

  private async formRequest(input: RequestInput, executionId: string): Promise<FormattedRequest | null> {
    console.log(`[${executionId}] Phase 1: Forming request`);
    
    try {
      const request = this.requestBuilder.build(input);
      
      // Create abort controller
      const abortController = new AbortController();
      this.abortControllers.set(executionId, abortController);
      request.signal = input.signal || abortController.signal;

      console.log(`[${executionId}] Request formed: ${request.method} ${request.url}`);
      return request;
    } catch (error) {
      console.error(`[${executionId}] Request formation failed:`, error);
      return null;
    }
  }

  // ═══════════════════════════════════════════════════════════════
  // PHASE 2: PREFLIGHT CHECK
  // ═══════════════════════════════════════════════════════════════

  private async preflightCheck(
    request: FormattedRequest,
    executionId: string
  ): Promise<{ ok: boolean; error?: string }> {
    console.log(`[${executionId}] Phase 2: Preflight checks`);

    // Check circuit breaker
    if (this.stateManager.isCircuitBreakerOpen()) {
      console.log(`[${executionId}] Circuit breaker is open`);
      return { ok: false, error: 'CIRCUIT_BREAKER_OPEN' };
    }

    // Check rate limiting
    if (this.config.transport.throttle.enabled) {
      const throttleResult = await this.stateManager.checkThrottle();
      if (!throttleResult.allowed) {
        if (this.config.transport.throttle.throttleStrategy === 'error') {
          return { ok: false, error: 'RATE_LIMITED' };
        }
        // Wait for throttle
        await this.sleep(throttleResult.waitTime);
      }
    }

    return { ok: true };
  }

  // ═══════════════════════════════════════════════════════════════
  // PHASE 3: CACHE CHECK
  // ═══════════════════════════════════════════════════════════════

  private checkCache<T>(request: FormattedRequest, executionId: string): ExecutionResult<T> | null {
    if (!this.config.cache.enabled) return null;
    
    // Cache implementation would go here
    // For now, return null (cache miss)
    return null;
  }

  private updateCache<T>(request: FormattedRequest, data: T): void {
    if (!this.config.cache.enabled) return;
    // Cache update implementation would go here
  }

  // ═══════════════════════════════════════════════════════════════
  // PHASE 4: TRANSPORT EXECUTION
  // ═══════════════════════════════════════════════════════════════

  private async executeWithRetry(
    request: FormattedRequest,
    executionId: string
  ): Promise<{ data?: RawResponse; error?: Error }> {
    const { timing } = this.config.transport;
    let lastError: Error | null = null;
    let attempt = 0;

    while (attempt <= timing.maxRetries) {
      attempt++;
      console.log(`[${executionId}] Phase 4: Transport attempt ${attempt}`);

      try {
        const startTime = Date.now();
        this.stateManager.recordRequestStart();

        const response = await this.fetchWithTimeout(request, timing.timeout);
        const latency = Date.now() - startTime;

        console.log(`[${executionId}] Response: ${response.status} in ${latency}ms`);

        // Check if status indicates success
        const statusCategory = this.classifyStatus(response.status);
        
        if (statusCategory === 'success') {
          const body = await this.parseResponseBody(response);
          return {
            data: {
              ok: response.ok,
              status: response.status,
              statusText: response.statusText,
              headers: response.headers,
              body,
              latency,
            },
          };
        }

        // Handle retriable errors
        if (statusCategory === 'rateLimit' || statusCategory === 'serverFailure') {
          if (attempt <= timing.maxRetries) {
            const delay = this.calculateRetryDelay(attempt, response);
            console.log(`[${executionId}] ${statusCategory}, retrying in ${delay}ms`);
            await this.sleep(delay);
            continue;
          }
        }

        // Non-retriable error
        return {
          error: new Error(`HTTP_${response.status}: ${response.statusText}`),
        };

      } catch (error) {
        lastError = error as Error;
        console.log(`[${executionId}] Transport error: ${lastError.message}`);

        if (attempt <= timing.maxRetries) {
          const delay = timing.retryDelays[attempt - 1] || 4000;
          console.log(`[${executionId}] Retrying in ${delay}ms`);
          await this.sleep(delay);
        }
      }
    }

    return { error: lastError || new Error('MAX_RETRIES_EXCEEDED') };
  }

  private async fetchWithTimeout(request: FormattedRequest, timeout: number): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(request.url, {
        method: request.method,
        headers: request.headers,
        body: request.body,
        signal: request.signal || controller.signal,
        credentials: request.credentials,
      });
      return response;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  private async parseResponseBody(response: Response): Promise<unknown> {
    const contentType = response.headers.get('content-type') || '';
    
    if (contentType.includes('application/json')) {
      return response.json();
    } else if (contentType.includes('text/')) {
      return response.text();
    } else {
      return response.text();
    }
  }

  private classifyStatus(status: number): string {
    const { statusClassification } = this.config.response;
    
    if (statusClassification.success.includes(status)) return 'success';
    if (statusClassification.redirect.includes(status)) return 'redirect';
    if (status === 429) return 'rateLimit';
    if (statusClassification.serverError.includes(status)) return 'serverFailure';
    if (statusClassification.clientError.includes(status)) return 'clientError';
    return 'unknown';
  }

  private calculateRetryDelay(attempt: number, response: Response): number {
    const retryAfter = response.headers.get('Retry-After');
    if (retryAfter) {
      const seconds = parseInt(retryAfter, 10);
      if (!isNaN(seconds)) return seconds * 1000;
    }
    
    const { retryDelays } = this.config.transport.timing;
    return retryDelays[attempt - 1] || retryDelays[retryDelays.length - 1] || 4000;
  }

  // ═══════════════════════════════════════════════════════════════
  // PHASE 5: RESPONSE TRANSFORMATION
  // ═══════════════════════════════════════════════════════════════

  private async transformResponse<T>(
    response: RawResponse,
    executionId: string
  ): Promise<{ data?: T; error?: Error; transformsApplied?: string[] }> {
    console.log(`[${executionId}] Phase 5: Transforming response`);

    try {
      const result = await this.responseTransformer.transform<T>(response);
      console.log(`[${executionId}] Transforms applied: ${result.appliedTransforms.join(' → ')}`);
      
      return {
        data: result.data,
        transformsApplied: result.appliedTransforms,
      };
    } catch (error) {
      console.error(`[${executionId}] Transform error:`, error);
      return { error: error as Error };
    }
  }

  // ═══════════════════════════════════════════════════════════════
  // PHASE 6: OUTPUT VALIDATION
  // ═══════════════════════════════════════════════════════════════

  private validateOutput<T>(
    data: T,
    executionId: string
  ): { data?: T; error?: Error } {
    console.log(`[${executionId}] Phase 6: Validating output`);

    const { validator } = this.config.transform;

    // Required check
    if (validator.required && (data === null || data === undefined || data === '')) {
      return { error: new Error('VALIDATION_REQUIRED') };
    }

    // String validations
    if (typeof data === 'string') {
      if (validator.minLength && data.length < validator.minLength) {
        return { error: new Error('VALIDATION_MIN_LENGTH') };
      }
      if (validator.maxLength && data.length > validator.maxLength) {
        return { error: new Error('VALIDATION_MAX_LENGTH') };
      }
      if (validator.pattern) {
        const regex = typeof validator.pattern === 'string' 
          ? new RegExp(validator.pattern) 
          : validator.pattern;
        if (!regex.test(data)) {
          return { error: new Error('VALIDATION_PATTERN') };
        }
      }
    }

    console.log(`[${executionId}] Validation passed`);
    return { data };
  }

  // ═══════════════════════════════════════════════════════════════
  // ERROR HANDLING
  // ═══════════════════════════════════════════════════════════════

  private handlePhaseError<T>(
    phase: ExecutionPhase,
    error: Error,
    executionId: string,
    startTime: number
  ): ExecutionResult<T> {
    console.error(`[${executionId}] ══ ERROR in ${phase}: ${error.message} ══`);
    
    this.stateManager.setPhase('error');
    this.stateManager.recordError();

    const networkError: NetworkTensorError = {
      phase,
      message: error.message,
      code: this.errorHandler.classifyError(error),
      retryable: this.errorHandler.isRetryable(error),
    };

    // Try recovery
    const recovery = this.errorHandler.determineRecovery(error);
    if (recovery.strategy === 'fallback') {
      return {
        success: true,
        data: this.config.transform.mapper.defaultValues as T,
        error: null,
        metrics: this.createMetrics(executionId, startTime, null, [], phase),
        cached: false,
        stale: false,
      };
    }

    return {
      success: false,
      data: null,
      error: networkError,
      metrics: this.createMetrics(executionId, startTime, null, [], phase),
      cached: false,
      stale: false,
    };
  }

  // ═══════════════════════════════════════════════════════════════
  // INTERCEPTORS
  // ═══════════════════════════════════════════════════════════════

  private async runRequestInterceptors(request: FormattedRequest): Promise<FormattedRequest> {
    let result = request;
    for (const interceptor of this.interceptors.request) {
      result = await interceptor(result, this.config);
    }
    return result;
  }

  private async runResponseInterceptors(response: RawResponse, request: FormattedRequest): Promise<RawResponse> {
    let result = response;
    for (const interceptor of this.interceptors.response) {
      result = await interceptor(result, request, this.config);
    }
    return result;
  }

  addRequestInterceptor(interceptor: typeof this.interceptors.request[0]): () => void {
    this.interceptors.request.push(interceptor);
    return () => {
      const index = this.interceptors.request.indexOf(interceptor);
      if (index > -1) this.interceptors.request.splice(index, 1);
    };
  }

  addResponseInterceptor(interceptor: typeof this.interceptors.response[0]): () => void {
    this.interceptors.response.push(interceptor);
    return () => {
      const index = this.interceptors.response.indexOf(interceptor);
      if (index > -1) this.interceptors.response.splice(index, 1);
    };
  }

  // ═══════════════════════════════════════════════════════════════
  // PUBLIC METHODS
  // ═══════════════════════════════════════════════════════════════

  getMetrics(): NetworkTensorState {
    return this.stateManager.getMetrics();
  }

  reset(): void {
    this.stateManager.reset();
    this.abortControllers.forEach(controller => controller.abort());
    this.abortControllers.clear();
  }

  abort(executionId?: string): void {
    if (executionId) {
      const controller = this.abortControllers.get(executionId);
      if (controller) controller.abort();
    } else {
      this.abortControllers.forEach(controller => controller.abort());
    }
  }

  updateConfig(config: Partial<NetworkTensorConfig>): void {
    this.config = this.mergeConfig(this.config, config);
  }

  // ═══════════════════════════════════════════════════════════════
  // UTILITY METHODS
  // ═══════════════════════════════════════════════════════════════

  private generateExecutionId(): string {
    return `NTE-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private createMetrics(
    executionId: string,
    startTime: number,
    statusCode: number | null,
    transformsApplied: string[],
    phase: ExecutionPhase = 'COMPLETE'
  ): ExecutionMetrics {
    return {
      executionId,
      startTime,
      endTime: Date.now(),
      latency: Date.now() - startTime,
      statusCode,
      retryCount: 0,
      cacheHit: false,
      transformsApplied,
      phase,
    };
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private mergeConfig(
    base: NetworkTensorConfig,
    override?: Partial<NetworkTensorConfig>
  ): NetworkTensorConfig {
    if (!override) return base;
    return {
      ...base,
      ...override,
      request: { ...base.request, ...override.request },
      transport: { ...base.transport, ...override.transport },
      response: { ...base.response, ...override.response },
      transform: { ...base.transform, ...override.transform },
      error: { ...base.error, ...override.error },
      state: { ...base.state, ...override.state },
      cache: { ...base.cache, ...override.cache },
    };
  }
}

// Export singleton factory
export function createNetworkTensorExecutor(
  config?: Partial<NetworkTensorConfig>
): NetworkTensorExecutor {
  return new NetworkTensorExecutor(config);
}
