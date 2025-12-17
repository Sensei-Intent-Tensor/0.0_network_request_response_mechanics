/**
 * Network Tensor Utilities
 * 
 * Helper functions and utilities for the Network Tensor system
 * 
 * @version 1.0.0
 * @author Auto-Workspace-AI
 */

// ═══════════════════════════════════════════════════════════════
// TYPE UTILITIES
// ═══════════════════════════════════════════════════════════════

/**
 * Check if a value is a plain object
 */
export function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Check if a value is a promise
 */
export function isPromise<T>(value: unknown): value is Promise<T> {
  return value instanceof Promise || (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Promise<T>).then === 'function'
  );
}

/**
 * Check if a value is a function
 */
export function isFunction(value: unknown): value is Function {
  return typeof value === 'function';
}

// ═══════════════════════════════════════════════════════════════
// DEEP MERGE
// ═══════════════════════════════════════════════════════════════

/**
 * Deep merge objects
 */
export function deepMerge<T extends Record<string, unknown>>(
  target: T,
  ...sources: Array<Partial<T>>
): T {
  if (!sources.length) return target;
  const source = sources.shift();

  if (isPlainObject(target) && isPlainObject(source)) {
    for (const key in source) {
      if (Object.prototype.hasOwnProperty.call(source, key)) {
        const sourceValue = source[key];
        const targetValue = target[key];

        if (isPlainObject(sourceValue) && isPlainObject(targetValue)) {
          (target as Record<string, unknown>)[key] = deepMerge(
            { ...targetValue } as Record<string, unknown>,
            sourceValue as Record<string, unknown>
          );
        } else if (sourceValue !== undefined) {
          (target as Record<string, unknown>)[key] = sourceValue;
        }
      }
    }
  }

  return deepMerge(target, ...sources);
}

/**
 * Deep clone an object
 */
export function deepClone<T>(value: T): T {
  if (value === null || typeof value !== 'object') {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map(item => deepClone(item)) as unknown as T;
  }

  if (value instanceof Date) {
    return new Date(value.getTime()) as unknown as T;
  }

  if (value instanceof RegExp) {
    return new RegExp(value.source, value.flags) as unknown as T;
  }

  const cloned: Record<string, unknown> = {};
  for (const key in value) {
    if (Object.prototype.hasOwnProperty.call(value, key)) {
      cloned[key] = deepClone((value as Record<string, unknown>)[key]);
    }
  }

  return cloned as T;
}

// ═══════════════════════════════════════════════════════════════
// STRING UTILITIES
// ═══════════════════════════════════════════════════════════════

/**
 * Convert string to camelCase
 */
export function toCamelCase(str: string): string {
  return str
    .replace(/[-_\s]+(.)?/g, (_, char) => char ? char.toUpperCase() : '')
    .replace(/^./, char => char.toLowerCase());
}

/**
 * Convert string to snake_case
 */
export function toSnakeCase(str: string): string {
  return str
    .replace(/([A-Z])/g, '_$1')
    .replace(/[-\s]+/g, '_')
    .toLowerCase()
    .replace(/^_/, '');
}

/**
 * Convert string to PascalCase
 */
export function toPascalCase(str: string): string {
  return str
    .replace(/[-_\s]+(.)?/g, (_, char) => char ? char.toUpperCase() : '')
    .replace(/^./, char => char.toUpperCase());
}

/**
 * Convert string to kebab-case
 */
export function toKebabCase(str: string): string {
  return str
    .replace(/([A-Z])/g, '-$1')
    .replace(/[_\s]+/g, '-')
    .toLowerCase()
    .replace(/^-/, '');
}

/**
 * Interpolate template string with values
 */
export function interpolate(
  template: string,
  values: Record<string, unknown>,
  prefix = '{{',
  suffix = '}}'
): string {
  const pattern = new RegExp(`${escapeRegex(prefix)}(\\w+)${escapeRegex(suffix)}`, 'g');
  return template.replace(pattern, (_, key) => {
    const value = values[key];
    return value !== undefined ? String(value) : `${prefix}${key}${suffix}`;
  });
}

/**
 * Escape special regex characters
 */
export function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ═══════════════════════════════════════════════════════════════
// URL UTILITIES
// ═══════════════════════════════════════════════════════════════

/**
 * Join URL parts
 */
export function joinUrl(...parts: string[]): string {
  return parts
    .map((part, index) => {
      if (index === 0) {
        return part.replace(/\/+$/, '');
      }
      return part.replace(/^\/+/, '').replace(/\/+$/, '');
    })
    .filter(Boolean)
    .join('/');
}

/**
 * Parse URL query string to object
 */
export function parseQuery(query: string): Record<string, string | string[]> {
  const result: Record<string, string | string[]> = {};
  const params = new URLSearchParams(query);

  for (const [key, value] of params.entries()) {
    if (key in result) {
      const existing = result[key];
      if (Array.isArray(existing)) {
        existing.push(value);
      } else {
        result[key] = [existing, value];
      }
    } else {
      result[key] = value;
    }
  }

  return result;
}

/**
 * Stringify object to query string
 */
export function stringifyQuery(
  params: Record<string, unknown>,
  options: {
    arrayFormat?: 'brackets' | 'indices' | 'repeat' | 'comma';
    skipNull?: boolean;
    skipEmpty?: boolean;
  } = {}
): string {
  const { arrayFormat = 'brackets', skipNull = true, skipEmpty = true } = options;
  const result = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === null && skipNull) continue;
    if (value === '' && skipEmpty) continue;

    if (Array.isArray(value)) {
      switch (arrayFormat) {
        case 'brackets':
          value.forEach(v => result.append(`${key}[]`, String(v)));
          break;
        case 'indices':
          value.forEach((v, i) => result.append(`${key}[${i}]`, String(v)));
          break;
        case 'repeat':
          value.forEach(v => result.append(key, String(v)));
          break;
        case 'comma':
          result.append(key, value.join(','));
          break;
      }
    } else if (value !== undefined) {
      result.append(key, String(value));
    }
  }

  return result.toString();
}

// ═══════════════════════════════════════════════════════════════
// TIMING UTILITIES
// ═══════════════════════════════════════════════════════════════

/**
 * Sleep for specified milliseconds
 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Create a debounced function
 */
export function debounce<T extends (...args: unknown[]) => unknown>(
  fn: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  return (...args: Parameters<T>) => {
    if (timeoutId) clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), wait);
  };
}

/**
 * Create a throttled function
 */
export function throttle<T extends (...args: unknown[]) => unknown>(
  fn: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle = false;

  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      fn(...args);
      inThrottle = true;
      setTimeout(() => { inThrottle = false; }, limit);
    }
  };
}

/**
 * Calculate exponential backoff delay
 */
export function calculateBackoff(
  attempt: number,
  baseDelay: number,
  multiplier: number,
  maxDelay: number,
  jitter = false
): number {
  let delay = baseDelay * Math.pow(multiplier, attempt - 1);
  delay = Math.min(delay, maxDelay);

  if (jitter) {
    // Add ±25% random jitter
    const jitterAmount = delay * 0.25;
    delay = delay - jitterAmount + (Math.random() * jitterAmount * 2);
  }

  return Math.round(delay);
}

// ═══════════════════════════════════════════════════════════════
// HASH UTILITIES
// ═══════════════════════════════════════════════════════════════

/**
 * Simple string hash (djb2 algorithm)
 */
export function hashString(str: string): number {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash) + str.charCodeAt(i);
  }
  return hash >>> 0; // Convert to unsigned
}

/**
 * Create a stable hash from an object
 */
export function hashObject(obj: unknown): string {
  const str = JSON.stringify(obj, Object.keys(obj as object).sort());
  return hashString(str).toString(16);
}

// ═══════════════════════════════════════════════════════════════
// VALIDATION UTILITIES
// ═══════════════════════════════════════════════════════════════

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return pattern.test(email);
}

/**
 * Validate URL format
 */
export function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * Validate JSON string
 */
export function isValidJson(str: string): boolean {
  try {
    JSON.parse(str);
    return true;
  } catch {
    return false;
  }
}

// ═══════════════════════════════════════════════════════════════
// DATA TRANSFORMATION UTILITIES
// ═══════════════════════════════════════════════════════════════

/**
 * Get nested value from object by dot-notation path
 */
export function getPath(obj: unknown, path: string): unknown {
  const keys = path.split('.');
  let current: unknown = obj;

  for (const key of keys) {
    if (current === null || current === undefined) return undefined;
    if (typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[key];
  }

  return current;
}

/**
 * Set nested value in object by dot-notation path
 */
export function setPath(obj: Record<string, unknown>, path: string, value: unknown): void {
  const keys = path.split('.');
  let current = obj;

  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    if (!(key in current) || typeof current[key] !== 'object') {
      current[key] = {};
    }
    current = current[key] as Record<string, unknown>;
  }

  current[keys[keys.length - 1]] = value;
}

/**
 * Flatten nested object
 */
export function flatten(
  obj: Record<string, unknown>,
  prefix = '',
  delimiter = '.'
): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(obj)) {
    const newKey = prefix ? `${prefix}${delimiter}${key}` : key;

    if (isPlainObject(value)) {
      Object.assign(result, flatten(value as Record<string, unknown>, newKey, delimiter));
    } else {
      result[newKey] = value;
    }
  }

  return result;
}

/**
 * Unflatten object from dot-notation keys
 */
export function unflatten(
  obj: Record<string, unknown>,
  delimiter = '.'
): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(obj)) {
    setPath(result, key.replace(new RegExp(escapeRegex(delimiter), 'g'), '.'), value);
  }

  return result;
}

// ═══════════════════════════════════════════════════════════════
// UUID GENERATION
// ═══════════════════════════════════════════════════════════════

/**
 * Generate UUID v4
 */
export function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Generate short ID
 */
export function generateShortId(length = 8): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}
