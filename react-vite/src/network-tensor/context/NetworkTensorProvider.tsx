/**
 * Network Tensor Provider
 * 
 * React context provider for the Network Tensor system
 */

import React, { useMemo, useCallback, useState, ReactNode } from 'react';
import { NetworkTensorContext } from './NetworkTensorContext';
import { NetworkTensorExecutor } from '../core/NetworkTensorExecutor';
import { defaultConfig } from '../config/defaultConfig';
import type {
  NetworkTensorConfig,
  NetworkTensorContextValue,
  NetworkTensorState,
  RequestInput,
  ExecutionResult,
  InterceptorSet,
  RequestInterceptor,
  ResponseInterceptor,
  ErrorInterceptor,
} from '../types';

interface NetworkTensorProviderProps {
  children: ReactNode;
  config?: Partial<NetworkTensorConfig>;
}

export function NetworkTensorProvider({ children, config: userConfig }: NetworkTensorProviderProps) {
  const [config, setConfigState] = useState<NetworkTensorConfig>(() => ({
    ...defaultConfig,
    ...userConfig,
  }));

  const executor = useMemo(() => new NetworkTensorExecutor(config), [config]);
  
  const [interceptors] = useState<InterceptorSet>({
    request: [],
    response: [],
    error: [],
  });

  const [state, setState] = useState<NetworkTensorState>({
    totalRequests: 0,
    successCount: 0,
    errorCount: 0,
    consecutiveErrors: 0,
    averageLatency: 0,
    cacheHitRate: 0,
    circuitBreakerOpen: false,
  });

  const execute = useCallback(async <T,>(input: RequestInput): Promise<ExecutionResult<T>> => {
    const result = await executor.execute<T>(input);
    setState(executor.getMetrics());
    return result;
  }, [executor]);

  const invalidateQueries = useCallback((keyPattern?: string | RegExp) => {
    // Cache invalidation logic would go here
    console.log('Invalidating queries:', keyPattern);
  }, []);

  const prefetch = useCallback(async (input: RequestInput): Promise<void> => {
    await executor.execute(input);
  }, [executor]);

  const setConfig = useCallback((newConfig: Partial<NetworkTensorConfig>) => {
    setConfigState(prev => ({
      ...prev,
      ...newConfig,
    }));
  }, []);

  const addInterceptor = useCallback((
    type: keyof InterceptorSet,
    interceptor: RequestInterceptor | ResponseInterceptor | ErrorInterceptor
  ): () => void => {
    if (type === 'request') {
      return executor.addRequestInterceptor(interceptor as RequestInterceptor);
    } else if (type === 'response') {
      return executor.addResponseInterceptor(interceptor as ResponseInterceptor);
    }
    return () => {};
  }, [executor]);

  const contextValue: NetworkTensorContextValue = useMemo(() => ({
    config,
    executor,
    cache: null as any, // Cache implementation would go here
    interceptors,
    state,
    execute,
    invalidateQueries,
    prefetch,
    setConfig,
    addInterceptor,
  }), [config, executor, interceptors, state, execute, invalidateQueries, prefetch, setConfig, addInterceptor]);

  return (
    <NetworkTensorContext.Provider value={contextValue}>
      {children}
    </NetworkTensorContext.Provider>
  );
}

export { NetworkTensorContext };
