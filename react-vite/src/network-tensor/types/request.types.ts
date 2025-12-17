/**
 * Request Tensor Types
 * 
 * Type definitions for the Request Tensor (T_request)
 */

export interface RequestTensor {
  resource: ResourceConfig;
  intent: IntentConfig;
  headers: HeaderConfig;
  payload: PayloadConfig;
  authentication: AuthConfig;
}

// ═══════════════════════════════════════════════════════════════
// RESOURCE CONFIGURATION
// ═══════════════════════════════════════════════════════════════

export interface ResourceConfig {
  /** Base URL for all requests */
  baseUrl: string;
  
  /** Whether to use template interpolation for endpoints */
  dynamicEndpoint: boolean;
  
  /** URL template with {{placeholders}} */
  endpointTemplate: string;
  
  /** Static path parameters */
  pathParams: Record<string, string>;
  
  /** Query parameter configuration */
  queryParams: QueryParamConfig;
  
  /** URL encoding settings */
  urlEncoder: UrlEncoderConfig;
}

export interface QueryParamConfig {
  /** Static query parameters always included */
  static: Record<string, string | number | boolean>;
  
  /** Allow dynamic query params from input */
  dynamic: boolean;
  
  /** How to format array values */
  arrayFormat: 'brackets' | 'indices' | 'repeat' | 'comma';
  
  /** Skip null values */
  skipNull: boolean;
  
  /** Skip empty string values */
  skipEmptyString: boolean;
  
  /** Encode parameter values */
  encode: boolean;
}

export interface UrlEncoderConfig {
  /** Enable URL encoding */
  encode: boolean;
  
  /** Encoding scheme to use */
  encodingScheme: 'URI' | 'URIComponent' | 'Base64' | 'custom';
  
  /** Custom encoder function */
  customEncoder?: (url: string) => string;
}

// ═══════════════════════════════════════════════════════════════
// INTENT CONFIGURATION
// ═══════════════════════════════════════════════════════════════

export interface IntentConfig {
  /** HTTP method */
  method: HttpMethod;
  
  /** Semantic purpose of the request */
  purpose: RequestPurpose;
  
  /** Whether request can be safely retried */
  idempotent: boolean;
  
  /** Request priority level */
  priority: 'high' | 'normal' | 'low';
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'HEAD' | 'OPTIONS';

export type RequestPurpose = 
  | 'fetch'
  | 'submit'
  | 'update'
  | 'delete'
  | 'validate'
  | 'upload'
  | 'download';

// ═══════════════════════════════════════════════════════════════
// HEADER CONFIGURATION
// ═══════════════════════════════════════════════════════════════

export interface HeaderConfig {
  /** Static headers always included */
  static: Record<string, string>;
  
  /** Dynamic headers with template interpolation */
  dynamic: Record<string, string>;
  
  /** Conditional headers based on runtime conditions */
  conditional: ConditionalHeader[];
  
  /** Headers to omit */
  omit: string[];
}

export interface ConditionalHeader {
  /** Condition to evaluate */
  if: HeaderCondition;
  
  /** Headers to add if condition is true */
  then: Record<string, string>;
  
  /** Headers to add if condition is false */
  else?: Record<string, string>;
}

export type HeaderCondition = 
  | 'hasAuth'
  | 'isPost'
  | 'isPut'
  | 'hasBody'
  | 'isJson'
  | 'isFormData'
  | string;  // Custom condition name

// ═══════════════════════════════════════════════════════════════
// PAYLOAD CONFIGURATION
// ═══════════════════════════════════════════════════════════════

export interface PayloadConfig {
  /** Payload content type */
  type: PayloadType;
  
  /** Source of payload data */
  source: PayloadSource;
  
  /** Template for payload construction */
  template: unknown | null;
  
  /** Payload validation rules */
  validators: PayloadValidator[];
  
  /** Transform before sending */
  transform?: (payload: unknown) => unknown;
}

export type PayloadType = 'json' | 'form' | 'multipart' | 'xml' | 'text' | 'binary';

export type PayloadSource = 'static' | 'dynamic' | 'template' | 'none';

export interface PayloadValidator {
  /** Field to validate */
  field: string;
  
  /** Validation rule */
  rule: ValidationRule;
  
  /** Custom error message */
  message?: string;
}

export type ValidationRule = 
  | 'required'
  | 'email'
  | 'url'
  | 'number'
  | 'string'
  | 'array'
  | 'object'
  | 'notEmpty'
  | { pattern: string }
  | { min: number }
  | { max: number }
  | { minLength: number }
  | { maxLength: number }
  | { custom: (value: unknown) => boolean };

// ═══════════════════════════════════════════════════════════════
// AUTHENTICATION CONFIGURATION
// ═══════════════════════════════════════════════════════════════

export interface AuthConfig {
  /** Authentication type */
  type: AuthType;
  
  /** Token value for bearer/apiKey */
  token?: string;
  
  /** Function to get token dynamically */
  tokenGetter?: () => string | Promise<string>;
  
  /** Header name for API key auth */
  headerName?: string;
  
  /** Credentials for basic auth */
  credentials?: BasicAuthCredentials;
  
  /** OAuth configuration */
  oauth?: OAuthConfig;
  
  /** Token refresh configuration */
  tokenRefresh?: TokenRefreshConfig;
}

export type AuthType = 
  | 'none'
  | 'bearer'
  | 'basic'
  | 'apiKey'
  | 'oauth'
  | 'custom';

export interface BasicAuthCredentials {
  username: string;
  password: string;
}

export interface OAuthConfig {
  clientId: string;
  clientSecret?: string;
  tokenEndpoint: string;
  scopes: string[];
  grantType: 'client_credentials' | 'authorization_code' | 'refresh_token';
}

export interface TokenRefreshConfig {
  /** Enable automatic token refresh */
  enabled: boolean;
  
  /** Endpoint for token refresh */
  refreshEndpoint: string;
  
  /** Seconds before expiry to refresh */
  refreshThreshold: number;
  
  /** Function to get refresh token */
  getRefreshToken?: () => string | Promise<string>;
  
  /** Callback on successful refresh */
  onRefresh?: (newToken: string) => void;
}
