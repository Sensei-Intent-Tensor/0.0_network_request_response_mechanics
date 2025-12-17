/**
 * Default Network Tensor Configuration
 * 
 * Provides sensible defaults for all tensor components
 */

import type { NetworkTensorConfig } from '../types';

export const defaultConfig: NetworkTensorConfig = {
  // ═══════════════════════════════════════════════════════════════
  // REQUEST TENSOR
  // ═══════════════════════════════════════════════════════════════
  request: {
    resource: {
      baseUrl: '',
      dynamicEndpoint: true,
      endpointTemplate: '{{endpoint}}',
      pathParams: {},
      queryParams: {
        static: {},
        dynamic: true,
        arrayFormat: 'brackets',
        skipNull: true,
        skipEmptyString: true,
        encode: true,
      },
      urlEncoder: {
        encode: false,
        encodingScheme: 'URI',
      },
    },
    intent: {
      method: 'GET',
      purpose: 'fetch',
      idempotent: true,
      priority: 'normal',
    },
    headers: {
      static: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      dynamic: {},
      conditional: [],
      omit: [],
    },
    payload: {
      type: 'json',
      source: 'dynamic',
      template: null,
      validators: [],
    },
    authentication: {
      type: 'none',
    },
  },

  // ═══════════════════════════════════════════════════════════════
  // TRANSPORT TENSOR
  // ═══════════════════════════════════════════════════════════════
  transport: {
    engine: {
      provider: 'fetch',
      mode: 'cors',
      credentials: 'same-origin',
      cache: 'default',
      redirect: 'follow',
      referrerPolicy: 'strict-origin-when-cross-origin',
    },
    timing: {
      timeout: 30000,
      retryDelays: [1000, 2000, 4000],
      maxRetries: 3,
      minRequestInterval: 100,
    },
    throttle: {
      enabled: true,
      requestsPerSecond: 10,
      requestsPerMinute: 100,
      burstAllowance: 5,
      throttleStrategy: 'queue',
      maxQueueSize: 100,
    },
    batch: {
      enabled: false,
      batchSize: 10,
      parallelBatches: 1,
      delayBetweenBatches: 1000,
      continueOnError: true,
    },
    connection: {
      keepAlive: true,
      keepAliveTimeout: 60000,
      maxConnections: 6,
      dnsPrefetch: true,
    },
  },

  // ═══════════════════════════════════════════════════════════════
  // RESPONSE TENSOR
  // ═══════════════════════════════════════════════════════════════
  response: {
    statusClassification: {
      success: [200, 201, 202, 204],
      redirect: [301, 302, 307, 308],
      clientError: [400, 401, 403, 404, 422, 429],
      serverError: [500, 502, 503, 504],
    },
    capture: {
      captureHeaders: true,
      captureBody: true,
      captureTimings: true,
      maxBodySize: 1048576,
    },
    contentHandler: {
      expectedType: 'json',
      fallbackType: 'text',
      encoding: 'utf-8',
      autoDetect: true,
    },
    metrics: {
      trackLatency: true,
      trackSize: true,
      trackRetries: true,
      trackCacheHits: true,
      destination: 'memory',
    },
  },

  // ═══════════════════════════════════════════════════════════════
  // TRANSFORM TENSOR
  // ═══════════════════════════════════════════════════════════════
  transform: {
    parser: {
      autoDetect: true,
      json: {
        bigIntHandling: 'string',
        dateHandling: 'string',
      },
      jsonPath: null,
      regexExtract: {
        enabled: false,
        patterns: [],
        firstMatchOnly: false,
        groupByName: true,
      },
      domExtract: {
        enabled: false,
        selectors: [],
        parser: 'native',
      },
      xml: {
        attributePrefix: '@',
        textKey: '#text',
        ignoreAttributes: false,
        parseAttributeValues: true,
      },
    },
    normalizer: {
      trimWhitespace: true,
      normalizeCase: 'none',
      decodeEntities: true,
      entityMap: {
        '&amp;': '&',
        '&#038;': '&',
        '&quot;': '"',
        '&#39;': "'",
        '&lt;': '<',
        '&gt;': '>',
        '&nbsp;': ' ',
      },
      stripHtml: false,
      maxLength: null,
      unicodeNormalize: null,
      replace: [],
      recursiveDepth: 3,
    },
    validator: {
      required: false,
      minLength: null,
      maxLength: null,
      pattern: null,
      expectedType: null,
      schema: null,
      customValidator: null,
      onFailure: 'error',
    },
    mapper: {
      outputStructure: 'flat',
      fieldMappings: [],
      defaultValues: {},
      removeUnmapped: false,
      flattenDepth: null,
      keyTransform: 'none',
    },
    pipeline: {
      enabled: false,
      stages: [],
      continueOnError: false,
    },
  },

  // ═══════════════════════════════════════════════════════════════
  // ERROR TENSOR
  // ═══════════════════════════════════════════════════════════════
  error: {
    errorTypes: {
      network: ['ETIMEDOUT', 'ECONNREFUSED', 'ENOTFOUND', 'ECONNRESET', 'Failed to fetch'],
      auth: [401, 403],
      rateLimit: [429],
      serverFailure: [500, 502, 503, 504],
      clientError: [400, 404, 422],
      parse: ['JSON_PARSE_ERROR', 'INVALID_RESPONSE', 'SyntaxError'],
      validation: ['VALIDATION_', 'EMPTY_RESULT', 'INVALID_FORMAT'],
      timeout: ['TIMEOUT', 'AbortError'],
    },
    recovery: {
      network: {
        strategy: 'retry',
        maxAttempts: 3,
        backoffMultiplier: 2,
        maxBackoff: 30000,
        jitter: true,
        onExhausted: 'error',
      },
      auth: {
        strategy: 'abort',
        maxAttempts: 1,
        backoffMultiplier: 1,
        maxBackoff: 1000,
        jitter: false,
        onExhausted: 'error',
        refreshFirst: false,
        redirectToLogin: false,
      },
      rateLimit: {
        strategy: 'retryWithBackoff',
        maxAttempts: 3,
        backoffMultiplier: 2,
        maxBackoff: 60000,
        jitter: true,
        onExhausted: 'error',
        waitTimeSource: 'header',
        retryAfterHeader: 'Retry-After',
        fixedWaitTime: 5000,
        maxWaitTime: 60000,
      },
      serverFailure: {
        strategy: 'retry',
        maxAttempts: 2,
        backoffMultiplier: 3,
        maxBackoff: 30000,
        jitter: true,
        onExhausted: 'error',
      },
      clientError: {
        strategy: 'abort',
        maxAttempts: 1,
        backoffMultiplier: 1,
        maxBackoff: 0,
        jitter: false,
        onExhausted: 'error',
      },
      parse: {
        strategy: 'fallback',
        maxAttempts: 1,
        backoffMultiplier: 1,
        maxBackoff: 0,
        jitter: false,
        onExhausted: 'fallback',
        fallbackValue: null,
        useMapperDefault: true,
      },
      validation: {
        strategy: 'fallback',
        maxAttempts: 1,
        backoffMultiplier: 1,
        maxBackoff: 0,
        jitter: false,
        onExhausted: 'fallback',
        fallbackValue: null,
        useMapperDefault: true,
      },
      timeout: {
        strategy: 'retry',
        maxAttempts: 2,
        backoffMultiplier: 2,
        maxBackoff: 10000,
        jitter: false,
        onExhausted: 'error',
      },
      default: {
        strategy: 'abort',
        maxAttempts: 1,
        backoffMultiplier: 1,
        maxBackoff: 0,
        jitter: false,
        onExhausted: 'error',
      },
    },
    errorOutput: {
      captureStack: true,
      includeRequest: false,
      includeResponse: true,
      sanitize: true,
      redactFields: ['password', 'token', 'apiKey', 'secret', 'authorization'],
      destination: 'console',
      alertThreshold: 5,
    },
    circuitBreaker: {
      enabled: true,
      failureThreshold: 5,
      successThreshold: 2,
      resetTimeout: 30000,
      monitorWindow: 60000,
      volumeThreshold: 10,
    },
  },

  // ═══════════════════════════════════════════════════════════════
  // STATE TENSOR
  // ═══════════════════════════════════════════════════════════════
  state: {
    preRequest: {
      captureTimestamp: true,
      captureInputHash: false,
      captureRequestSize: false,
    },
    postResponse: {
      captureTimestamp: true,
      captureLatency: true,
      captureSizeBytes: true,
      captureStatusCode: true,
      captureHeaders: false,
    },
    aggregate: {
      trackSuccessRate: true,
      trackAverageLatency: true,
      trackErrorDistribution: true,
      trackCacheHitRate: true,
      windowSize: 100,
      windowType: 'count',
      percentiles: [50, 90, 95, 99],
    },
    feedback: {
      onSuccessRateBelow: {
        threshold: 0.8,
        action: 'alert',
      },
      onLatencyAbove: {
        threshold: 5000,
        action: 'alert',
      },
      onConsecutiveErrors: {
        threshold: 3,
        action: 'openCircuitBreaker',
      },
    },
    persistence: {
      enabled: false,
      storage: 'memory',
      key: 'network-tensor-state',
      persistInterval: 30000,
      persistFields: ['totalRequests', 'successCount', 'errorCount'],
    },
  },

  // ═══════════════════════════════════════════════════════════════
  // CACHE TENSOR
  // ═══════════════════════════════════════════════════════════════
  cache: {
    enabled: false,
    strategy: 'cache-first',
    defaultTtl: 300000,
    staleTime: 60000,
    maxSize: 100,
    sizeCalculation: 'count',
    evictionPolicy: 'lru',
    keyGeneration: {
      includeUrl: true,
      includeMethod: true,
      includeHeaders: [],
      includeBody: false,
      hashAlgorithm: 'none',
    },
    storage: {
      type: 'memory',
    },
    deduplication: {
      enabled: true,
      window: 100,
      methods: ['GET'],
    },
  },
};

// ═══════════════════════════════════════════════════════════════
// PRESET CONFIGURATIONS
// ═══════════════════════════════════════════════════════════════

export function createApiConfig(baseUrl: string, token?: string): Partial<NetworkTensorConfig> {
  return {
    request: {
      ...defaultConfig.request,
      resource: {
        ...defaultConfig.request.resource,
        baseUrl,
      },
      authentication: token ? {
        type: 'bearer',
        token,
      } : defaultConfig.request.authentication,
    },
  };
}

export function createScrapingConfig(patterns: Array<{ name: string; pattern: string; flags?: string }>): Partial<NetworkTensorConfig> {
  return {
    request: {
      ...defaultConfig.request,
      headers: {
        ...defaultConfig.request.headers,
        static: {
          'User-Agent': 'Mozilla/5.0 (compatible; AutoWorkspaceBot/1.0)',
          'Accept': 'text/html',
        },
      },
    },
    response: {
      ...defaultConfig.response,
      contentHandler: {
        ...defaultConfig.response.contentHandler,
        expectedType: 'text',
      },
    },
    transform: {
      ...defaultConfig.transform,
      parser: {
        ...defaultConfig.transform.parser,
        autoDetect: false,
        regexExtract: {
          enabled: true,
          patterns: patterns.map(p => ({
            name: p.name,
            pattern: p.pattern,
            flags: p.flags || 'i',
          })),
          firstMatchOnly: false,
          groupByName: true,
        },
      },
    },
  };
}
