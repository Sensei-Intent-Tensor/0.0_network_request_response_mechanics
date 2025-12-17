/**
 * Transform Tensor Types
 * 
 * Type definitions for T_transform tensor
 */

// ═══════════════════════════════════════════════════════════════
// TRANSFORM TENSOR
// ═══════════════════════════════════════════════════════════════

export interface TransformTensor {
  /** Parsing configuration */
  parser: ParserConfig;
  
  /** Normalization configuration */
  normalizer: NormalizerConfig;
  
  /** Validation configuration */
  validator: ValidatorConfig;
  
  /** Field mapping configuration */
  mapper: MapperConfig;
  
  /** Pipeline of custom transforms */
  pipeline: TransformPipeline;
}

// ═══════════════════════════════════════════════════════════════
// PARSER CONFIGURATION
// ═══════════════════════════════════════════════════════════════

export interface ParserConfig {
  /** Auto-detect content type and parse accordingly */
  autoDetect: boolean;
  
  /** JSON-specific parsing options */
  json: JsonParserConfig;
  
  /** JSONPath extraction */
  jsonPath: string | null;
  
  /** Regular expression extraction */
  regexExtract: RegexExtractConfig;
  
  /** DOM extraction for HTML content */
  domExtract: DomExtractConfig;
  
  /** XML parsing options */
  xml: XmlParserConfig;
}

export interface JsonParserConfig {
  /** Reviver function for JSON.parse */
  reviver?: (key: string, value: unknown) => unknown;
  
  /** Handle BigInt values */
  bigIntHandling: 'string' | 'number' | 'native';
  
  /** Handle Date strings */
  dateHandling: 'string' | 'date' | 'timestamp';
  
  /** Date string patterns to detect */
  datePatterns?: RegExp[];
}

export interface RegexExtractConfig {
  /** Enable regex extraction */
  enabled: boolean;
  
  /** Patterns to extract */
  patterns: RegexPattern[];
  
  /** Return first match only */
  firstMatchOnly: boolean;
  
  /** Group extractions by pattern name */
  groupByName: boolean;
}

export interface RegexPattern {
  /** Name for this extraction */
  name: string;
  
  /** Regular expression pattern */
  pattern: string;
  
  /** RegEx flags */
  flags: string;
  
  /** Capture group index to use (default: 1) */
  captureGroup?: number;
  
  /** Transform captured value */
  transform?: (value: string) => unknown;
}

export interface DomExtractConfig {
  /** Enable DOM extraction */
  enabled: boolean;
  
  /** CSS selectors to extract */
  selectors: DomSelector[];
  
  /** Use virtual DOM parser */
  parser: 'native' | 'cheerio' | 'jsdom';
}

export interface DomSelector {
  /** Name for this extraction */
  name: string;
  
  /** CSS selector */
  selector: string;
  
  /** Attribute to extract (null for text content) */
  attribute: string | null;
  
  /** Extract all matches */
  multiple: boolean;
  
  /** Transform extracted value */
  transform?: (value: string) => unknown;
}

export interface XmlParserConfig {
  /** Attribute prefix in parsed object */
  attributePrefix: string;
  
  /** Text content key */
  textKey: string;
  
  /** Ignore attributes */
  ignoreAttributes: boolean;
  
  /** Parse attribute values */
  parseAttributeValues: boolean;
}

// ═══════════════════════════════════════════════════════════════
// NORMALIZER CONFIGURATION
// ═══════════════════════════════════════════════════════════════

export interface NormalizerConfig {
  /** Trim whitespace from strings */
  trimWhitespace: boolean;
  
  /** Case normalization */
  normalizeCase: 'lower' | 'upper' | 'title' | 'none';
  
  /** Decode HTML entities */
  decodeEntities: boolean;
  
  /** HTML entity mapping */
  entityMap: Record<string, string>;
  
  /** Strip HTML tags */
  stripHtml: boolean;
  
  /** Maximum string length */
  maxLength: number | null;
  
  /** Unicode normalization form */
  unicodeNormalize: 'NFC' | 'NFD' | 'NFKC' | 'NFKD' | null;
  
  /** Replace patterns */
  replace: ReplaceRule[];
  
  /** Recursive normalization depth */
  recursiveDepth: number;
}

export interface ReplaceRule {
  /** Pattern to match */
  pattern: string | RegExp;
  
  /** Replacement string */
  replacement: string;
  
  /** Apply globally */
  global: boolean;
}

// ═══════════════════════════════════════════════════════════════
// VALIDATOR CONFIGURATION
// ═══════════════════════════════════════════════════════════════

export interface ValidatorConfig {
  /** Require non-null result */
  required: boolean;
  
  /** Minimum length for strings/arrays */
  minLength: number | null;
  
  /** Maximum length for strings/arrays */
  maxLength: number | null;
  
  /** Pattern for string validation */
  pattern: string | RegExp | null;
  
  /** Expected type */
  expectedType: ExpectedType | null;
  
  /** Schema validation */
  schema: ValidationSchema | null;
  
  /** Custom validator function */
  customValidator: CustomValidator | null;
  
  /** Behavior on validation failure */
  onFailure: 'error' | 'warn' | 'default' | 'null';
}

export type ExpectedType = 
  | 'string'
  | 'number'
  | 'boolean'
  | 'object'
  | 'array'
  | 'null';

export interface ValidationSchema {
  type: 'json-schema' | 'zod' | 'yup' | 'custom';
  schema: unknown;
}

export type CustomValidator = (
  data: unknown,
  context: ValidatorContext
) => ValidationResult;

export interface ValidatorContext {
  rawResponse: string;
  statusCode: number;
  config: TransformTensor;
}

export interface ValidationResult {
  valid: boolean;
  errors?: ValidationError[];
  warnings?: ValidationWarning[];
}

export interface ValidationError {
  path: string;
  message: string;
  code: string;
}

export interface ValidationWarning {
  path: string;
  message: string;
}

// ═══════════════════════════════════════════════════════════════
// MAPPER CONFIGURATION
// ═══════════════════════════════════════════════════════════════

export interface MapperConfig {
  /** Output structure type */
  outputStructure: 'flat' | 'nested' | 'array';
  
  /** Field mappings */
  fieldMappings: FieldMapping[];
  
  /** Default values for missing fields */
  defaultValues: Record<string, unknown>;
  
  /** Remove unmapped fields */
  removeUnmapped: boolean;
  
  /** Flatten nested objects */
  flattenDepth: number | null;
  
  /** Key transformation */
  keyTransform: 'camelCase' | 'snakeCase' | 'pascalCase' | 'none';
}

export interface FieldMapping {
  /** Source field path (dot notation) */
  source: string;
  
  /** Target field path */
  target: string;
  
  /** Transform to apply */
  transform?: FieldTransform;
  
  /** Default if source is missing */
  default?: unknown;
  
  /** Mark as required */
  required?: boolean;
}

export type FieldTransform = 
  | 'trim'
  | 'lowercase'
  | 'uppercase'
  | 'number'
  | 'boolean'
  | 'array'
  | 'string'
  | 'date'
  | 'json'
  | ((value: unknown) => unknown);

// ═══════════════════════════════════════════════════════════════
// TRANSFORM PIPELINE
// ═══════════════════════════════════════════════════════════════

export interface TransformPipeline {
  /** Enable custom pipeline */
  enabled: boolean;
  
  /** Pipeline stages */
  stages: PipelineStage[];
  
  /** Continue on stage error */
  continueOnError: boolean;
}

export interface PipelineStage {
  /** Stage name */
  name: string;
  
  /** Transform function */
  transform: TransformFunction;
  
  /** Stage is required */
  required: boolean;
  
  /** Error handler for this stage */
  onError?: StageErrorHandler;
}

export type TransformFunction = (
  data: unknown,
  context: TransformContext
) => unknown | Promise<unknown>;

export interface TransformContext {
  rawResponse: string;
  headers: Record<string, string>;
  statusCode: number;
  previousStages: string[];
  config: TransformTensor;
}

export type StageErrorHandler = (
  error: Error,
  data: unknown,
  context: TransformContext
) => unknown;
