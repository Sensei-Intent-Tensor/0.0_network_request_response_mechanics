/**
 * Response Transformer
 * 
 * Transforms raw responses through the transform tensor pipeline
 */

import type { TransformTensor, RawResponse } from '../types';

export interface TransformResult<T> {
  data: T;
  appliedTransforms: string[];
}

export class ResponseTransformer {
  private config: TransformTensor;

  constructor(config: TransformTensor) {
    this.config = config;
  }

  async transform<T>(response: RawResponse): Promise<TransformResult<T>> {
    const appliedTransforms: string[] = [];
    let data: unknown = response.body;

    // Stage 1: Parse
    data = this.parse(data, appliedTransforms);

    // Stage 2: Extract (RegEx/JSONPath)
    data = this.extract(data, appliedTransforms);

    // Stage 3: Normalize
    data = this.normalize(data, appliedTransforms);

    // Stage 4: Map fields
    data = this.mapFields(data, appliedTransforms);

    // Stage 5: Custom pipeline
    if (this.config.pipeline.enabled) {
      data = await this.runPipeline(data, response, appliedTransforms);
    }

    return {
      data: data as T,
      appliedTransforms,
    };
  }

  private parse(data: unknown, transforms: string[]): unknown {
    const { parser } = this.config;

    // Already parsed (object/array)
    if (typeof data !== 'string') {
      return data;
    }

    // Auto-detect JSON
    if (parser.autoDetect || parser.json) {
      try {
        const parsed = JSON.parse(data, parser.json?.reviver);
        transforms.push('JSON_PARSE');
        
        // Extract via JSONPath
        if (parser.jsonPath) {
          const extracted = this.extractJsonPath(parsed, parser.jsonPath);
          transforms.push('JSON_PATH');
          return extracted;
        }
        
        return parsed;
      } catch {
        // Not JSON, continue as string
      }
    }

    return data;
  }

  private extract(data: unknown, transforms: string[]): unknown {
    const { parser } = this.config;

    // RegEx extraction (for string data)
    if (parser.regexExtract.enabled && typeof data === 'string') {
      const extractions: Record<string, unknown> = {};
      let hasExtractions = false;

      for (const pattern of parser.regexExtract.patterns) {
        const regex = new RegExp(pattern.pattern, pattern.flags);
        const matches = data.match(regex);

        if (matches) {
          hasExtractions = true;
          const captureGroup = pattern.captureGroup ?? 1;
          
          if (pattern.flags.includes('g')) {
            // Global: return all matches
            extractions[pattern.name] = matches;
          } else {
            // Non-global: return capture group
            const value = matches[captureGroup] || matches[0];
            extractions[pattern.name] = pattern.transform ? pattern.transform(value) : value;
          }
        }
      }

      if (hasExtractions) {
        transforms.push('REGEX_EXTRACT');
        return parser.regexExtract.groupByName ? extractions : extractions;
      }
    }

    return data;
  }

  private normalize(data: unknown, transforms: string[]): unknown {
    const { normalizer } = this.config;
    let normalized = false;

    if (typeof data === 'string') {
      let str = data;

      if (normalizer.trimWhitespace) {
        str = str.trim();
        normalized = true;
      }

      if (normalizer.decodeEntities) {
        str = this.decodeEntities(str);
        normalized = true;
      }

      if (normalizer.stripHtml) {
        str = str.replace(/<[^>]*>/g, '');
        normalized = true;
      }

      if (normalizer.normalizeCase !== 'none') {
        str = this.normalizeCase(str, normalizer.normalizeCase);
        normalized = true;
      }

      if (normalizer.replace.length > 0) {
        for (const rule of normalizer.replace) {
          const pattern = typeof rule.pattern === 'string' 
            ? new RegExp(rule.pattern, rule.global ? 'g' : '') 
            : rule.pattern;
          str = str.replace(pattern, rule.replacement);
        }
        normalized = true;
      }

      if (normalizer.maxLength && str.length > normalizer.maxLength) {
        str = str.substring(0, normalizer.maxLength);
        normalized = true;
      }

      if (normalized) transforms.push('NORMALIZE');
      return str;
    }

    if (typeof data === 'object' && data !== null) {
      const result = this.normalizeObject(data as Record<string, unknown>, normalizer);
      if (result.normalized) transforms.push('NORMALIZE_OBJECT');
      return result.data;
    }

    return data;
  }

  private normalizeObject(
    obj: Record<string, unknown>,
    normalizer: TransformTensor['normalizer'],
    depth = 0
  ): { data: Record<string, unknown>; normalized: boolean } {
    if (depth > normalizer.recursiveDepth) {
      return { data: obj, normalized: false };
    }

    const result: Record<string, unknown> = {};
    let normalized = false;

    for (const [key, value] of Object.entries(obj)) {
      if (typeof value === 'string') {
        let str = value;
        
        if (normalizer.trimWhitespace) {
          str = str.trim();
          normalized = true;
        }
        
        if (normalizer.decodeEntities) {
          str = this.decodeEntities(str);
          normalized = true;
        }

        result[key] = str;
      } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        const nested = this.normalizeObject(value as Record<string, unknown>, normalizer, depth + 1);
        result[key] = nested.data;
        if (nested.normalized) normalized = true;
      } else {
        result[key] = value;
      }
    }

    return { data: result, normalized };
  }

  private mapFields(data: unknown, transforms: string[]): unknown {
    const { mapper } = this.config;

    if (typeof data !== 'object' || data === null) {
      return data;
    }

    if (mapper.fieldMappings.length === 0) {
      return data;
    }

    const result: Record<string, unknown> = {};

    // Apply defaults first
    Object.entries(mapper.defaultValues).forEach(([key, value]) => {
      result[key] = value;
    });

    // Apply mappings
    for (const mapping of mapper.fieldMappings) {
      const sourceValue = this.getNestedValue(data, mapping.source);
      
      if (sourceValue !== undefined) {
        let value = sourceValue;
        
        // Apply transform
        if (mapping.transform) {
          value = this.applyFieldTransform(value, mapping.transform);
        }
        
        this.setNestedValue(result, mapping.target, value);
      } else if (mapping.default !== undefined) {
        this.setNestedValue(result, mapping.target, mapping.default);
      }
    }

    // Remove unmapped if configured
    if (!mapper.removeUnmapped) {
      Object.entries(data as Record<string, unknown>).forEach(([key, value]) => {
        if (!(key in result)) {
          result[key] = value;
        }
      });
    }

    transforms.push('FIELD_MAP');
    return result;
  }

  private async runPipeline(
    data: unknown,
    response: RawResponse,
    transforms: string[]
  ): Promise<unknown> {
    const { pipeline } = this.config;
    let result = data;
    const previousStages: string[] = [];

    for (const stage of pipeline.stages) {
      try {
        const context = {
          rawResponse: String(response.body),
          headers: this.headersToObject(response.headers),
          statusCode: response.status,
          previousStages,
          config: this.config,
        };

        result = await stage.transform(result, context);
        transforms.push(`PIPELINE:${stage.name}`);
        previousStages.push(stage.name);
      } catch (error) {
        if (stage.onError) {
          result = stage.onError(error as Error, result, {
            rawResponse: String(response.body),
            headers: this.headersToObject(response.headers),
            statusCode: response.status,
            previousStages,
            config: this.config,
          });
        } else if (stage.required || !pipeline.continueOnError) {
          throw error;
        }
      }
    }

    return result;
  }

  // ═══════════════════════════════════════════════════════════════
  // UTILITY METHODS
  // ═══════════════════════════════════════════════════════════════

  private extractJsonPath(data: unknown, path: string): unknown {
    const keys = path.replace(/^\$\.?/, '').split('.');
    let result = data;
    
    for (const key of keys) {
      if (result === null || result === undefined) return null;
      if (typeof result !== 'object') return null;
      result = (result as Record<string, unknown>)[key];
    }
    
    return result;
  }

  private decodeEntities(str: string): string {
    const { entityMap } = this.config.normalizer;
    let result = str;
    
    for (const [entity, replacement] of Object.entries(entityMap)) {
      result = result.split(entity).join(replacement);
    }
    
    return result;
  }

  private normalizeCase(str: string, caseType: 'lower' | 'upper' | 'title' | 'none'): string {
    switch (caseType) {
      case 'lower':
        return str.toLowerCase();
      case 'upper':
        return str.toUpperCase();
      case 'title':
        return str.replace(/\w\S*/g, txt => 
          txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
        );
      default:
        return str;
    }
  }

  private applyFieldTransform(value: unknown, transform: string | ((v: unknown) => unknown)): unknown {
    if (typeof transform === 'function') {
      return transform(value);
    }

    switch (transform) {
      case 'trim':
        return typeof value === 'string' ? value.trim() : value;
      case 'lowercase':
        return typeof value === 'string' ? value.toLowerCase() : value;
      case 'uppercase':
        return typeof value === 'string' ? value.toUpperCase() : value;
      case 'number':
        return Number(value);
      case 'boolean':
        return Boolean(value);
      case 'string':
        return String(value);
      case 'array':
        return Array.isArray(value) ? value : [value];
      case 'date':
        return new Date(value as string | number);
      case 'json':
        return typeof value === 'string' ? JSON.parse(value) : value;
      default:
        return value;
    }
  }

  private getNestedValue(obj: unknown, path: string): unknown {
    return path.split('.').reduce((current: unknown, key) => {
      if (current && typeof current === 'object') {
        return (current as Record<string, unknown>)[key];
      }
      return undefined;
    }, obj);
  }

  private setNestedValue(obj: Record<string, unknown>, path: string, value: unknown): void {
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

  private headersToObject(headers: Headers): Record<string, string> {
    const result: Record<string, string> = {};
    headers.forEach((value, key) => {
      result[key] = value;
    });
    return result;
  }
}
