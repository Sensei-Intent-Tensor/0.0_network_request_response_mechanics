/**
 * Network Tensor React Hooks
 * 
 * React hooks for data fetching with the Network Tensor system
 */

import { useState, useEffect, useCallback, useRef, useContext } from 'react';
import type {
  UseQueryOptions,
  UseQueryResult,
  UseMutationOptions,
  UseMutationResult,
  ExecutionResult,
  NetworkTensorError,
  RequestInput,
} from '../types';
import { NetworkTensorContext } from '../context/NetworkTensorContext';

// ═══════════════════════════════════════════════════════════════
// useNetworkTensor - Base hook for direct executor access
// ═══════════════════════════════════════════════════════════════

export function useNetworkTensor() {
  const context = useContext(NetworkTensorContext);
  
  if (!context) {
    throw new Error('useNetworkTensor must be used within a NetworkTensorProvider');
  }
  
  return context;
}

// ═══════════════════════════════════════════════════════════════
// useQuery - Data fetching hook
// ═══════════════════════════════════════════════════════════════

export function useQuery<T = unknown>(
  input: RequestInput | string,
  options: UseQueryOptions<T> = {}
): UseQueryResult<T> {
  const { executor } = useNetworkTensor();
  
  const [data, setData] = useState<T | undefined>(options.placeholderData as T);
  const [error, setError] = useState<NetworkTensorError | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(false);
  const [isStale, setIsStale] = useState(false);
  
  const mountedRef = useRef(true);
  const staleTimeoutRef = useRef<NodeJS.Timeout>();
  const refetchIntervalRef = useRef<NodeJS.Timeout>();

  const requestInput: RequestInput = typeof input === 'string' ? { url: input } : input;

  const fetchData = useCallback(async (): Promise<ExecutionResult<T>> => {
    if (!options.enabled && options.enabled !== undefined) {
      return {
        success: false,
        data: null,
        error: { phase: 'IDLE', message: 'Query disabled', code: 'DISABLED', retryable: false },
        metrics: { executionId: '', startTime: 0, endTime: 0, latency: 0, statusCode: null, retryCount: 0, cacheHit: false, transformsApplied: [], phase: 'IDLE' },
        cached: false,
        stale: false,
      };
    }

    setIsFetching(true);
    
    try {
      const result = await executor.execute<T>(requestInput);
      
      if (!mountedRef.current) return result;

      if (result.success && result.data !== null) {
        const finalData = options.select ? options.select(result.data) : result.data;
        setData(finalData);
        setError(null);
        options.onSuccess?.(finalData);
        
        // Set stale timeout
        if (options.staleTime) {
          staleTimeoutRef.current = setTimeout(() => {
            if (mountedRef.current) setIsStale(true);
          }, options.staleTime);
        }
      } else if (result.error) {
        setError(result.error);
        options.onError?.(result.error);
      }

      options.onSettled?.(result.data, result.error);
      return result;
    } finally {
      if (mountedRef.current) {
        setIsLoading(false);
        setIsFetching(false);
      }
    }
  }, [executor, requestInput, options]);

  const refetch = useCallback(async () => {
    setIsStale(false);
    return fetchData();
  }, [fetchData]);

  const remove = useCallback(() => {
    setData(undefined);
    setError(null);
    setIsStale(false);
  }, []);

  // Initial fetch
  useEffect(() => {
    mountedRef.current = true;
    
    if (options.enabled !== false) {
      setIsLoading(true);
      fetchData();
    }

    return () => {
      mountedRef.current = false;
      if (staleTimeoutRef.current) clearTimeout(staleTimeoutRef.current);
      if (refetchIntervalRef.current) clearInterval(refetchIntervalRef.current);
    };
  }, []);

  // Refetch interval
  useEffect(() => {
    if (options.refetchInterval && typeof options.refetchInterval === 'number') {
      refetchIntervalRef.current = setInterval(() => {
        if (mountedRef.current) fetchData();
      }, options.refetchInterval);
    }

    return () => {
      if (refetchIntervalRef.current) clearInterval(refetchIntervalRef.current);
    };
  }, [options.refetchInterval, fetchData]);

  // Window focus refetch
  useEffect(() => {
    if (!options.refetchOnWindowFocus) return;

    const handleFocus = () => {
      if (isStale) fetchData();
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [options.refetchOnWindowFocus, isStale, fetchData]);

  const status = isLoading ? 'loading' : error ? 'error' : data !== undefined ? 'success' : 'idle';

  return {
    data,
    error,
    isLoading,
    isFetching,
    isError: !!error,
    isSuccess: !!data && !error,
    isStale,
    status,
    refetch,
    remove,
  };
}

// ═══════════════════════════════════════════════════════════════
// useMutation - Data mutation hook
// ═══════════════════════════════════════════════════════════════

export function useMutation<TData = unknown, TVariables = unknown>(
  mutationFn: (variables: TVariables) => RequestInput,
  options: UseMutationOptions<TData, TVariables> = {}
): UseMutationResult<TData, TVariables> {
  const { executor } = useNetworkTensor();
  
  const [data, setData] = useState<TData | undefined>();
  const [error, setError] = useState<NetworkTensorError | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  const mutateAsync = useCallback(async (variables: TVariables): Promise<TData> => {
    setIsLoading(true);
    setError(null);
    
    let context: unknown;
    
    try {
      context = await options.onMutate?.(variables);
      
      const requestInput = mutationFn(variables);
      const result = await executor.execute<TData>(requestInput);
      
      if (!mountedRef.current) throw new Error('Component unmounted');

      if (result.success && result.data !== null) {
        setData(result.data);
        options.onSuccess?.(result.data, variables, context);
        options.onSettled?.(result.data, null, variables, context);
        return result.data;
      } else if (result.error) {
        setError(result.error);
        options.onError?.(result.error, variables, context);
        options.onSettled?.(null, result.error, variables, context);
        throw result.error;
      }
      
      throw new Error('Unknown mutation error');
    } catch (err) {
      const networkError = err as NetworkTensorError;
      if (mountedRef.current) {
        setError(networkError);
      }
      throw networkError;
    } finally {
      if (mountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [executor, mutationFn, options]);

  const mutate = useCallback((variables: TVariables) => {
    mutateAsync(variables).catch(() => {});
  }, [mutateAsync]);

  const reset = useCallback(() => {
    setData(undefined);
    setError(null);
    setIsLoading(false);
  }, []);

  const status = isLoading ? 'loading' : error ? 'error' : data !== undefined ? 'success' : 'idle';

  return {
    data,
    error,
    isLoading,
    isError: !!error,
    isSuccess: !!data && !error,
    isIdle: status === 'idle',
    status,
    mutate,
    mutateAsync,
    reset,
  };
}

// ═══════════════════════════════════════════════════════════════
// useNetworkState - Access network state/metrics
// ═══════════════════════════════════════════════════════════════

export function useNetworkState() {
  const { executor, state } = useNetworkTensor();
  const [metrics, setMetrics] = useState(executor.getMetrics());

  useEffect(() => {
    const interval = setInterval(() => {
      setMetrics(executor.getMetrics());
    }, 1000);

    return () => clearInterval(interval);
  }, [executor]);

  return {
    ...metrics,
    ...state,
  };
}

// ═══════════════════════════════════════════════════════════════
// useLazyQuery - Query that doesn't execute automatically
// ═══════════════════════════════════════════════════════════════

export function useLazyQuery<T = unknown>(
  input: RequestInput | string,
  options: Omit<UseQueryOptions<T>, 'enabled'> = {}
) {
  const [shouldFetch, setShouldFetch] = useState(false);
  
  const result = useQuery<T>(input, {
    ...options,
    enabled: shouldFetch,
  });

  const execute = useCallback(() => {
    setShouldFetch(true);
    return result.refetch();
  }, [result.refetch]);

  return [execute, result] as const;
}
