/**
 * Request Builder
 * 
 * Constructs formatted requests from input and configuration
 */

import type { RequestTensor, RequestInput, FormattedRequest, HttpMethod } from '../types';

export class RequestBuilder {
  private config: RequestTensor;

  constructor(config: RequestTensor) {
    this.config = config;
  }

  build(input: RequestInput): FormattedRequest {
    const url = this.buildUrl(input);
    const method = this.resolveMethod(input);
    const headers = this.buildHeaders(input);
    const body = this.buildBody(input, method);

    return {
      url,
      method,
      headers,
      body,
      credentials: 'same-origin',
    };
  }

  private buildUrl(input: RequestInput): string {
    let url = input.url || '';

    if (!url && this.config.resource.baseUrl) {
      url = this.config.resource.baseUrl;

      if (this.config.resource.dynamicEndpoint && this.config.resource.endpointTemplate) {
        const endpoint = this.interpolateTemplate(this.config.resource.endpointTemplate, input);
        url = this.joinUrl(url, endpoint);
      } else if (input.endpoint) {
        url = this.joinUrl(url, input.endpoint);
      }
    }

    // Add query parameters
    const queryParams = this.buildQueryParams(input);
    if (queryParams) {
      const separator = url.includes('?') ? '&' : '?';
      url = `${url}${separator}${queryParams}`;
    }

    // Encode if configured
    if (this.config.resource.urlEncoder.encode) {
      url = this.encodeUrl(url);
    }

    return url;
  }

  private buildQueryParams(input: RequestInput): string {
    const { queryParams } = this.config.resource;
    const params: Record<string, string> = {};

    // Add static params
    Object.entries(queryParams.static).forEach(([key, value]) => {
      params[key] = String(value);
    });

    // Add dynamic params from input
    if (queryParams.dynamic && input.params) {
      Object.entries(input.params).forEach(([key, value]) => {
        if (value === null && queryParams.skipNull) return;
        if (value === '' && queryParams.skipEmptyString) return;
        params[key] = String(value);
      });
    }

    if (Object.keys(params).length === 0) return '';

    return Object.entries(params)
      .map(([key, value]) => {
        const encodedKey = queryParams.encode ? encodeURIComponent(key) : key;
        const encodedValue = queryParams.encode ? encodeURIComponent(value) : value;
        return `${encodedKey}=${encodedValue}`;
      })
      .join('&');
  }

  private resolveMethod(input: RequestInput): HttpMethod {
    return input.method || this.config.intent.method;
  }

  private buildHeaders(input: RequestInput): Record<string, string> {
    const headers: Record<string, string> = {};

    // Static headers
    Object.entries(this.config.headers.static).forEach(([key, value]) => {
      headers[key] = value;
    });

    // Dynamic headers
    Object.entries(this.config.headers.dynamic).forEach(([key, template]) => {
      headers[key] = this.interpolateTemplate(template, input);
    });

    // Conditional headers
    this.config.headers.conditional.forEach(condition => {
      if (this.evaluateCondition(condition.if, input)) {
        Object.entries(condition.then).forEach(([key, value]) => {
          headers[key] = this.interpolateTemplate(value, input);
        });
      } else if (condition.else) {
        Object.entries(condition.else).forEach(([key, value]) => {
          headers[key] = this.interpolateTemplate(value, input);
        });
      }
    });

    // Input headers override
    if (input.headers) {
      Object.entries(input.headers).forEach(([key, value]) => {
        headers[key] = value;
      });
    }

    // Authentication
    const authHeaders = this.buildAuthHeaders();
    Object.entries(authHeaders).forEach(([key, value]) => {
      headers[key] = value;
    });

    // Remove omitted headers
    this.config.headers.omit.forEach(key => {
      delete headers[key];
    });

    return headers;
  }

  private buildAuthHeaders(): Record<string, string> {
    const { authentication } = this.config;

    switch (authentication.type) {
      case 'bearer':
        return { Authorization: `Bearer ${authentication.token || ''}` };

      case 'basic':
        if (authentication.credentials) {
          const { username, password } = authentication.credentials;
          const encoded = btoa(`${username}:${password}`);
          return { Authorization: `Basic ${encoded}` };
        }
        return {};

      case 'apiKey':
        const headerName = authentication.headerName || 'X-API-Key';
        return { [headerName]: authentication.token || '' };

      default:
        return {};
    }
  }

  private buildBody(input: RequestInput, method: HttpMethod): string | FormData | null {
    // No body for GET/HEAD
    if (method === 'GET' || method === 'HEAD') return null;

    const { payload } = this.config;
    if (payload.source === 'none') return null;

    let body: unknown;

    switch (payload.source) {
      case 'static':
        body = payload.template;
        break;
      case 'dynamic':
        body = input.body || input;
        break;
      case 'template':
        body = JSON.parse(this.interpolateTemplate(JSON.stringify(payload.template), input));
        break;
      default:
        body = input.body;
    }

    if (!body) return null;

    // Validate payload
    if (payload.validators.length > 0) {
      this.validatePayload(body, payload.validators);
    }

    // Transform if needed
    if (payload.transform) {
      body = payload.transform(body);
    }

    // Serialize based on type
    switch (payload.type) {
      case 'json':
        return JSON.stringify(body);
      case 'form':
        return this.toFormUrlEncoded(body as Record<string, unknown>);
      case 'multipart':
        return this.toFormData(body as Record<string, unknown>);
      case 'text':
        return String(body);
      default:
        return JSON.stringify(body);
    }
  }

  private validatePayload(body: unknown, validators: typeof this.config.payload.validators): void {
    // Basic validation - can be extended
    validators.forEach(validator => {
      const value = this.getNestedValue(body, validator.field);
      
      if (validator.rule === 'required' && (value === undefined || value === null)) {
        throw new Error(validator.message || `Field ${validator.field} is required`);
      }
      if (validator.rule === 'notEmpty' && !value) {
        throw new Error(validator.message || `Field ${validator.field} cannot be empty`);
      }
    });
  }

  private toFormUrlEncoded(data: Record<string, unknown>): string {
    return Object.entries(data)
      .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
      .join('&');
  }

  private toFormData(data: Record<string, unknown>): FormData {
    const formData = new FormData();
    Object.entries(data).forEach(([key, value]) => {
      if (value instanceof File || value instanceof Blob) {
        formData.append(key, value);
      } else {
        formData.append(key, String(value));
      }
    });
    return formData;
  }

  // ═══════════════════════════════════════════════════════════════
  // UTILITY METHODS
  // ═══════════════════════════════════════════════════════════════

  private interpolateTemplate(template: string, data: Record<string, unknown>): string {
    return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
      if (key === 'generateUUID') return this.generateUUID();
      if (key === 'currentTimestamp') return new Date().toISOString();
      if (key === 'unixTimestamp') return String(Date.now());
      return data[key] !== undefined ? String(data[key]) : match;
    });
  }

  private evaluateCondition(condition: string, input: RequestInput): boolean {
    switch (condition) {
      case 'hasAuth':
        return !!this.config.authentication.token;
      case 'isPost':
        return (input.method || this.config.intent.method) === 'POST';
      case 'isPut':
        return (input.method || this.config.intent.method) === 'PUT';
      case 'hasBody':
        return !!input.body;
      case 'isJson':
        return this.config.payload.type === 'json';
      case 'isFormData':
        return this.config.payload.type === 'multipart';
      default:
        return false;
    }
  }

  private joinUrl(base: string, path: string): string {
    const baseClean = base.endsWith('/') ? base.slice(0, -1) : base;
    const pathClean = path.startsWith('/') ? path : `/${path}`;
    return `${baseClean}${pathClean}`;
  }

  private encodeUrl(url: string): string {
    const { encodingScheme, customEncoder } = this.config.resource.urlEncoder;
    
    switch (encodingScheme) {
      case 'URI':
        return encodeURI(url);
      case 'URIComponent':
        return encodeURIComponent(url);
      case 'Base64':
        return btoa(url);
      case 'custom':
        return customEncoder ? customEncoder(url) : url;
      default:
        return url;
    }
  }

  private generateUUID(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  private getNestedValue(obj: unknown, path: string): unknown {
    return path.split('.').reduce((current: unknown, key) => {
      if (current && typeof current === 'object') {
        return (current as Record<string, unknown>)[key];
      }
      return undefined;
    }, obj);
  }
}
