/**
 * Network Tensor Configuration
 * 
 * Complete configuration structure for network request/response operations
 * Part of the Auto-Workspace-AI / Intent Tensor Theory framework
 * 
 * @version 1.0.0
 * @author Auto-Workspace-AI
 */

/**
 * Returns the complete Network Tensor configuration
 * @returns {Object} Network Tensor configuration object
 */
function getNetworkTensorConfig() {
  return {

    // ═══════════════════════════════════════════════════════════════
    // T_REQUEST: Intent Formation Tensor
    // What we want and how we ask for it
    // ═══════════════════════════════════════════════════════════════
    requestTensor: {

      // R^i: Resource Identification
      resource: {
        baseUrl: "",                          // Static base URL
        dynamicEndpoint: true,                // Endpoint from data source
        endpointTemplate: "{{domain}}/api/v1/{{resource}}",
        urlEncoder: {
          encode: true,
          encodingScheme: "URI",              // URI | Base64 | Custom
        },
      },

      // I^j: Intent Parameters  
      intent: {
        method: "GET",                        // GET | POST | PUT | DELETE | PATCH
        purpose: "fetch",                     // fetch | submit | update | delete | validate
        idempotent: true,                     // Can retry safely?
      },

      // H_ij: Header Tensor
      headers: {
        static: {
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        dynamic: {
          "X-Request-ID": "{{generateUUID}}",
          "X-Timestamp": "{{currentTimestamp}}",
        },
        conditional: [
          { if: "hasAuth", then: { "Authorization": "Bearer {{token}}" } },
          { if: "isPost", then: { "Content-Length": "{{payloadSize}}" } },
        ],
      },

      // P_k: Payload Tensor
      payload: {
        type: "json",                         // json | form | xml | raw
        source: "dynamic",                    // static | dynamic | template
        template: null,                       // Payload template if needed
        validators: [
          { field: "email", rule: "email" },
          { field: "required", rule: "notEmpty" },
        ],
      },

      // A_auth: Authentication Tensor
      authentication: {
        type: "none",                         // none | bearer | basic | apiKey | oauth
        tokenSource: "config",                // config | environment | dynamic
        token: "",                            // Token value if static
        headerName: "Authorization",          // Custom header name for apiKey
        tokenRefresh: {
          enabled: false,
          refreshEndpoint: "",
          refreshThreshold: 300,              // seconds before expiry
        },
      },
    },

    // ═══════════════════════════════════════════════════════════════
    // T_TRANSPORT: Transmission Tensor  
    // How the request travels
    // ═══════════════════════════════════════════════════════════════
    transportTensor: {

      // Fetch mechanism
      engine: {
        provider: UrlFetchApp,                // UrlFetchApp | custom
        muteHttpExceptions: true,             // Capture errors, don't throw
        followRedirects: true,
        validateHttpsCertificates: true,
      },

      // Temporal constraints
      timing: {
        timeout: 30000,                       // ms
        retryDelays: [1000, 2000, 4000],      // Exponential backoff
        maxRetries: 3,
      },

      // Rate limiting
      throttle: {
        enabled: true,
        requestsPerSecond: 10,
        requestsPerMinute: 100,
        burstAllowance: 5,
        throttleStrategy: "queue",            // queue | drop | error
      },

      // Batching
      batch: {
        enabled: false,
        batchSize: 10,
        parallelRequests: 1,                  // 1 = sequential
        delayBetweenBatches: 1000,
      },
    },

    // ═══════════════════════════════════════════════════════════════
    // T_RESPONSE: Reception Tensor
    // What comes back and how we capture it
    // ═══════════════════════════════════════════════════════════════
    responseTensor: {

      // Status classification
      statusClassification: {
        success: [200, 201, 202, 204],
        redirect: [301, 302, 307, 308],
        clientError: [400, 401, 403, 404, 422, 429],
        serverError: [500, 502, 503, 504],
      },

      // Response capture
      capture: {
        captureHeaders: true,
        captureBody: true,
        captureTimings: true,
        maxBodySize: 1048576,                 // 1MB limit
      },

      // Content handling
      contentHandler: {
        expectedType: "json",                 // json | html | xml | text | binary
        fallbackType: "text",
        encoding: "UTF-8",
      },

      // Metrics collection
      metrics: {
        trackLatency: true,
        trackSize: true,
        trackRetries: true,
        metricsDestination: "log",            // log | sheet | callback
      },
    },

    // ═══════════════════════════════════════════════════════════════
    // T_TRANSFORM: Mutation Tensor
    // How we process what we receive
    // ═══════════════════════════════════════════════════════════════
    transformTensor: {

      // Parsing layer
      parser: {
        autoDetect: true,
        jsonPath: null,                       // JSONPath expression to extract
        regexExtract: {
          enabled: true,
          patterns: [
            { name: "title", pattern: "<title[^>]*>([^<]+)</title>", flags: "i" },
            { name: "meta", pattern: '<meta[^>]+content="([^"]+)"', flags: "gi" },
          ],
        },
        domExtract: {
          enabled: false,
          selectors: [],
        },
      },

      // Normalization layer
      normalizer: {
        trimWhitespace: true,
        normalizeCase: "lower",               // lower | upper | title | none
        decodeEntities: true,
        entityMap: {
          '&amp;': '&',
          '&#038;': '&',
          '&quot;': '"',
          '&#39;': "'",
          '&lt;': '<',
          '&gt;': '>',
          '&#8211;': '–',
          '&#8212;': '—',
          '&nbsp;': ' ',
        },
        stripHtml: false,
        maxLength: null,
      },

      // Validation layer
      validator: {
        required: true,
        minLength: 1,
        maxLength: 10000,
        pattern: null,                        // Regex for valid output
        customValidator: null,                // Function reference
      },

      // Mapping layer
      mapper: {
        outputStructure: "flat",              // flat | nested | array
        fieldMappings: [
          { source: "title", target: "pageTitle", transform: "trim" },
          { source: "meta", target: "metadata", transform: "array" },
        ],
        defaultValues: {
          pageTitle: "Unknown",
          metadata: [],
        },
      },
    },

    // ═══════════════════════════════════════════════════════════════
    // T_ERROR: Failure State Tensor
    // How we handle what goes wrong
    // ═══════════════════════════════════════════════════════════════
    errorTensor: {

      // Classification
      errorTypes: {
        network: ["ETIMEDOUT", "ECONNREFUSED", "ENOTFOUND", "ECONNRESET"],
        auth: [401, 403],
        rateLimit: [429],
        serverFailure: [500, 502, 503, 504],
        clientError: [400, 404, 422],
        parse: ["JSON_PARSE_ERROR", "INVALID_RESPONSE"],
        validation: ["EMPTY_RESULT", "INVALID_FORMAT"],
      },

      // Recovery strategies per error type
      recovery: {
        network: {
          strategy: "retry",                  // retry | fallback | abort | ignore
          maxAttempts: 3,
          backoffMultiplier: 2,
        },
        auth: {
          strategy: "refreshAndRetry",
          maxAttempts: 1,
          onFailure: "abort",
        },
        rateLimit: {
          strategy: "waitAndRetry",
          waitTime: "fromHeader",             // fromHeader | fixed | exponential
          maxWait: 60000,
        },
        serverFailure: {
          strategy: "retry",
          maxAttempts: 2,
          backoffMultiplier: 3,
        },
        clientError: {
          strategy: "abort",
          logLevel: "warn",
        },
        parse: {
          strategy: "fallback",
          fallbackValue: null,
        },
        validation: {
          strategy: "useDefault",
          defaultValue: "{{configDefault}}",
        },
      },

      // Error output
      errorOutput: {
        captureStack: true,
        includeRequest: false,                // Privacy: don't log request details
        includeResponse: true,
        destination: "log",                   // log | sheet | callback
        alertThreshold: 5,                    // Alert after N consecutive errors
      },
    },

    // ═══════════════════════════════════════════════════════════════
    // T_STATE: Observable State Tensor
    // Measurement points for feedback loops
    // ═══════════════════════════════════════════════════════════════
    stateTensor: {

      // Pre-request state
      preRequest: {
        captureTimestamp: true,
        captureSourceRow: true,
        captureInputHash: false,
      },

      // Post-response state
      postResponse: {
        captureTimestamp: true,
        captureLatency: true,
        captureSizeBytes: true,
        captureStatusCode: true,
      },

      // Aggregate state
      aggregate: {
        trackSuccessRate: true,
        trackAverageLatency: true,
        trackErrorDistribution: true,
        windowSize: 100,                      // Last N requests
      },

      // Feedback triggers
      feedback: {
        onSuccessRateBelow: {
          threshold: 0.8,
          action: "reduceThrottle",
        },
        onLatencyAbove: {
          threshold: 5000,
          action: "increaseTimeout",
        },
        onConsecutiveErrors: {
          threshold: 3,
          action: "pauseAndAlert",
        },
      },
    },
  };
}


/**
 * Creates a minimal configuration for simple fetch operations
 * @param {string} baseUrl - Base URL for requests
 * @returns {Object} Minimal configuration
 */
function getMinimalConfig(baseUrl) {
  var config = getNetworkTensorConfig();
  config.requestTensor.resource.baseUrl = baseUrl;
  config.requestTensor.resource.dynamicEndpoint = false;
  config.transportTensor.throttle.enabled = false;
  config.transformTensor.parser.regexExtract.enabled = false;
  return config;
}


/**
 * Creates configuration optimized for web scraping
 * @param {Array<Object>} patterns - RegEx patterns for extraction
 * @returns {Object} Scraping-optimized configuration
 */
function getScrapingConfig(patterns) {
  var config = getNetworkTensorConfig();
  config.requestTensor.headers.static["User-Agent"] = "Mozilla/5.0 (compatible; AutoWorkspaceBot/1.0)";
  config.responseTensor.contentHandler.expectedType = "html";
  config.transformTensor.parser.regexExtract.enabled = true;
  config.transformTensor.parser.regexExtract.patterns = patterns || [
    { name: "title", pattern: "<title[^>]*>([^<]+)</title>", flags: "i" }
  ];
  return config;
}


/**
 * Creates configuration for API interactions
 * @param {string} baseUrl - API base URL
 * @param {string} authToken - Bearer token for authentication
 * @returns {Object} API-optimized configuration
 */
function getApiConfig(baseUrl, authToken) {
  var config = getNetworkTensorConfig();
  config.requestTensor.resource.baseUrl = baseUrl;
  config.requestTensor.authentication.type = "bearer";
  config.requestTensor.authentication.token = authToken;
  config.responseTensor.contentHandler.expectedType = "json";
  config.transformTensor.parser.regexExtract.enabled = false;
  return config;
}
