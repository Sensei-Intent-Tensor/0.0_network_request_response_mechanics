/**
 * Network Tensor Interceptors
 * 
 * Request and response interceptors for the Network Tensor system
 * 
 * @version 1.0.0
 * @author Auto-Workspace-AI
 */

import type {
  RequestInterceptor,
  ResponseInterceptor,
  ErrorInterceptor,
  FormattedRequest,
  RawResponse,
  NetworkTensorConfig,
  NetworkTensorError,
  ExecutionResult,
} from '../types';

// ═══════════════════════════════════════════════════════════════
// INTERCEPTOR MANAGER
// ═══════════════════════════════════════════════════════════════

export class InterceptorManager {
  private requestInterceptors: RequestInterceptor[] = [];
  private responseInterceptors: ResponseInterceptor[] = [];
  private errorInterceptors: ErrorInterceptor[] = [];

  addRequestInterceptor(interceptor: RequestInterceptor): () => void {
    this.requestInterceptors.push(interceptor);
    return () => {
      const index = this.requestInterceptors.indexOf(interceptor);
      if (index > -1) this.requestInterceptors.splice(index, 1);
    };
  }

  addResponseInterceptor(interceptor: ResponseInterceptor): () => void {
    this.responseInterceptors.push(interceptor);
    return () => {
      const index = this.responseInterceptors.indexOf(interceptor);
      if (index > -1) this.responseInterceptors.splice(index, 1);
    };
  }

  addErrorInterceptor(interceptor: ErrorInterceptor): () => void {
    this.errorInterceptors.push(interceptor);
    return () => {
      const index = this.errorInterceptors.indexOf(interceptor);
      if (index > -1) this.errorInterceptors.splice(index, 1);
    };
  }

  async runRequestInterceptors(
    request: FormattedRequest,
    config: NetworkTensorConfig
  ): Promise<FormattedRequest> {
    let result = request;
    for (const interceptor of this.requestInterceptors) {
      result = await interceptor(result, config);
    }
    return result;
  }

  async runResponseInterceptors(
    response: RawResponse,
    request: FormattedRequest,
    config: NetworkTensorConfig
  ): Promise<RawResponse> {
    let result = response;
    for (const interceptor of this.responseInterceptors) {
      result = await interceptor(result, request, config);
    }
    return result;
  }

  async runErrorInterceptors(
    error: NetworkTensorError,
    request: FormattedRequest,
    config: NetworkTensorConfig
  ): Promise<NetworkTensorError | ExecutionResult> {
    let result: NetworkTensorError | ExecutionResult = error;
    for (const interceptor of this.errorInterceptors) {
      if ('success' in result) break; // Already recovered
      result = await interceptor(result as NetworkTensorError, request, config);
    }
    return result;
  }

  clear(): void {
    this.requestInterceptors = [];
    this.responseInterceptors = [];
    this.errorInterceptors = [];
  }
}

// ═══════════════════════════════════════════════════════════════
// BUILT-IN INTERCEPTORS
// ═══════════════════════════════════════════════════════════════

/**
 * Logging interceptor - logs all requests and responses
 */
export const loggingInterceptor = {
  request: ((request, _config) => {
    console.log(`[NetworkTensor] → ${request.method} ${request.url}`);
    return request;
  }) as RequestInterceptor,

  response: ((response, request, _config) => {
    console.log(`[NetworkTensor] ← ${response.status} ${request.url} (${response.latency}ms)`);
    return response;
  }) as ResponseInterceptor,

  error: ((error, request, _config) => {
    console.error(`[NetworkTensor] ✗ ${error.code} ${request.url}: ${error.message}`);
    return error;
  }) as ErrorInterceptor,
};

/**
 * Authentication interceptor - adds auth headers dynamically
 */
export function createAuthInterceptor(
  getToken: () => string | Promise<string>
): RequestInterceptor {
  return async (request, _config) => {
    const token = await getToken();
    if (token) {
      return {
        ...request,
        headers: {
          ...request.headers,
          Authorization: `Bearer ${token}`,
        },
      };
    }
    return request;
  };
}

/**
 * Request ID interceptor - adds unique ID to each request
 */
export const requestIdInterceptor: RequestInterceptor = (request, _config) => {
  const requestId = `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  return {
    ...request,
    headers: {
      ...request.headers,
      'X-Request-ID': requestId,
    },
  };
};

/**
 * Timestamp interceptor - adds timestamp to requests
 */
export const timestampInterceptor: RequestInterceptor = (request, _config) => {
  return {
    ...request,
    headers: {
      ...request.headers,
      'X-Request-Timestamp': new Date().toISOString(),
    },
  };
};

/**
 * Response timing interceptor - adds timing info
 */
export const timingInterceptor: ResponseInterceptor = (response, _request, _config) => {
  return {
    ...response,
    headers: new Headers({
      ...Object.fromEntries(response.headers.entries()),
      'X-Response-Latency': String(response.latency),
    }),
  };
};

/**
 * Retry interceptor - handles automatic retries
 */
export function createRetryInterceptor(
  maxRetries: number = 3,
  retryDelay: number = 1000
): ErrorInterceptor {
  const retryCounts = new Map<string, number>();

  return async (error, request, _config) => {
    const key = `${request.method}-${request.url}`;
    const currentRetries = retryCounts.get(key) || 0;

    if (error.retryable && currentRetries < maxRetries) {
      retryCounts.set(key, currentRetries + 1);
      await new Promise(resolve => setTimeout(resolve, retryDelay * (currentRetries + 1)));
      
      // Return error to continue retry flow
      return {
        ...error,
        details: {
          ...error.details,
          retryAttempt: currentRetries + 1,
        },
      };
    }

    retryCounts.delete(key);
    return error;
  };
}

/**
 * CORS interceptor - handles CORS preflight
 */
export const corsInterceptor: RequestInterceptor = (request, _config) => {
  return {
    ...request,
    headers: {
      ...request.headers,
      'Origin': typeof window !== 'undefined' ? window.location.origin : '',
    },
  };
};

/**
 * Compression interceptor - adds compression headers
 */
export const compressionInterceptor: RequestInterceptor = (request, _config) => {
  return {
    ...request,
    headers: {
      ...request.headers,
      'Accept-Encoding': 'gzip, deflate, br',
    },
  };
};

/**
 * Cache control interceptor - manages cache headers
 */
export function createCacheControlInterceptor(
  strategy: 'no-cache' | 'cache-first' | 'stale-while-revalidate'
): RequestInterceptor {
  return (request, _config) => {
    let cacheControl: string;
    
    switch (strategy) {
      case 'no-cache':
        cacheControl = 'no-cache, no-store, must-revalidate';
        break;
      case 'cache-first':
        cacheControl = 'max-age=3600';
        break;
      case 'stale-while-revalidate':
        cacheControl = 'max-age=60, stale-while-revalidate=3600';
        break;
    }

    return {
      ...request,
      headers: {
        ...request.headers,
        'Cache-Control': cacheControl,
      },
    };
  };
}

/**
 * Error sanitization interceptor - removes sensitive data from errors
 */
export function createSanitizationInterceptor(
  fieldsToRedact: string[] = ['password', 'token', 'apiKey', 'secret']
): ErrorInterceptor {
  return (error, _request, _config) => {
    const sanitizedDetails = { ...error.details };
    
    for (const field of fieldsToRedact) {
      if (field in sanitizedDetails) {
        sanitizedDetails[field] = '[REDACTED]';
      }
    }

    return {
      ...error,
      details: sanitizedDetails,
    };
  };
}

// ═══════════════════════════════════════════════════════════════
// EXPORTS
// ═══════════════════════════════════════════════════════════════

export {
  RequestInterceptor,
  ResponseInterceptor,
  ErrorInterceptor,
};
