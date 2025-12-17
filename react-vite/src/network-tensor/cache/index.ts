/**
 * Network Tensor Cache Manager
 * 
 * Caching layer for network requests with multiple strategies
 * 
 * @version 1.0.0
 * @author Auto-Workspace-AI
 */

import type {
  CacheTensor,
  CacheEntry,
  CacheSetOptions,
  CacheStats,
  CacheManagerInterface,
  CacheKeyInput,
} from '../types';

export class CacheManager implements CacheManagerInterface {
  private cache: Map<string, CacheEntry>;
  private config: CacheTensor;
  private stats: {
    hits: number;
    misses: number;
    evictions: number;
  };
  private accessOrder: string[] = [];
  private accessFrequency: Map<string, number> = new Map();

  constructor(config: CacheTensor) {
    this.cache = new Map();
    this.config = config;
    this.stats = { hits: 0, misses: 0, evictions: 0 };
  }

  // ═══════════════════════════════════════════════════════════════
  // CORE OPERATIONS
  // ═══════════════════════════════════════════════════════════════

  get<T>(key: string): CacheEntry<T> | null {
    if (!this.config.enabled) {
      this.stats.misses++;
      return null;
    }

    const entry = this.cache.get(key) as CacheEntry<T> | undefined;

    if (!entry) {
      this.stats.misses++;
      return null;
    }

    // Check if expired
    const now = Date.now();
    const age = now - entry.createdAt;

    if (age > entry.ttl) {
      this.delete(key);
      this.stats.misses++;
      return null;
    }

    // Update access tracking
    this.recordAccess(key);
    this.stats.hits++;

    return {
      ...entry,
      accessedAt: now,
      accessCount: entry.accessCount + 1,
    };
  }

  set<T>(key: string, value: T, options?: CacheSetOptions): void {
    if (!this.config.enabled) return;

    // Evict if at capacity
    while (this.cache.size >= this.config.maxSize) {
      this.evictOne();
    }

    const now = Date.now();
    const entry: CacheEntry<T> = {
      key,
      value,
      createdAt: now,
      accessedAt: now,
      accessCount: 1,
      ttl: options?.ttl ?? this.config.defaultTtl,
      staleTime: options?.staleTime ?? this.config.staleTime,
      size: this.calculateSize(value),
      tags: options?.tags ?? [],
    };

    this.cache.set(key, entry as CacheEntry);
    this.recordAccess(key);
  }

  delete(key: string): boolean {
    const existed = this.cache.has(key);
    this.cache.delete(key);
    this.accessFrequency.delete(key);
    this.accessOrder = this.accessOrder.filter(k => k !== key);
    return existed;
  }

  clear(): void {
    this.cache.clear();
    this.accessOrder = [];
    this.accessFrequency.clear();
    this.stats = { hits: 0, misses: 0, evictions: 0 };
  }

  has(key: string): boolean {
    if (!this.config.enabled) return false;
    
    const entry = this.cache.get(key);
    if (!entry) return false;

    // Check expiration
    const age = Date.now() - entry.createdAt;
    if (age > entry.ttl) {
      this.delete(key);
      return false;
    }

    return true;
  }

  // ═══════════════════════════════════════════════════════════════
  // INVALIDATION
  // ═══════════════════════════════════════════════════════════════

  invalidate(pattern: string | RegExp): number {
    let count = 0;
    const regex = typeof pattern === 'string' ? new RegExp(pattern) : pattern;

    for (const key of this.cache.keys()) {
      if (regex.test(key)) {
        this.delete(key);
        count++;
      }
    }

    return count;
  }

  invalidateByTag(tag: string): number {
    let count = 0;

    for (const [key, entry] of this.cache.entries()) {
      if (entry.tags.includes(tag)) {
        this.delete(key);
        count++;
      }
    }

    return count;
  }

  invalidateExpired(): number {
    let count = 0;
    const now = Date.now();

    for (const [key, entry] of this.cache.entries()) {
      const age = now - entry.createdAt;
      if (age > entry.ttl) {
        this.delete(key);
        count++;
      }
    }

    return count;
  }

  // ═══════════════════════════════════════════════════════════════
  // KEY GENERATION
  // ═══════════════════════════════════════════════════════════════

  generateKey(input: CacheKeyInput): string {
    const { keyGeneration } = this.config;
    const parts: string[] = [];

    if (keyGeneration.includeMethod) {
      parts.push(input.method);
    }

    if (keyGeneration.includeUrl) {
      parts.push(input.url);
    }

    if (keyGeneration.includeHeaders.length > 0) {
      const headerParts = keyGeneration.includeHeaders
        .map(h => `${h}:${input.headers[h] || ''}`)
        .sort();
      parts.push(headerParts.join('|'));
    }

    if (keyGeneration.includeBody && input.body) {
      parts.push(JSON.stringify(input.body));
    }

    const key = parts.join('::');

    // Apply hash if configured
    if (keyGeneration.hashAlgorithm !== 'none') {
      return this.hash(key, keyGeneration.hashAlgorithm);
    }

    // Use custom generator if provided
    if (keyGeneration.customGenerator) {
      return keyGeneration.customGenerator(input);
    }

    return key;
  }

  private hash(input: string, algorithm: string): string {
    // Simple hash implementation (for browser compatibility)
    // In production, use crypto.subtle or a proper hash library
    let hash = 0;
    for (let i = 0; i < input.length; i++) {
      const char = input.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return `${algorithm}-${Math.abs(hash).toString(16)}`;
  }

  // ═══════════════════════════════════════════════════════════════
  // STALE-WHILE-REVALIDATE
  // ═══════════════════════════════════════════════════════════════

  isStale(key: string): boolean {
    const entry = this.cache.get(key);
    if (!entry) return true;

    const age = Date.now() - entry.createdAt;
    return age > entry.staleTime;
  }

  getStale<T>(key: string): { value: T | null; isStale: boolean; shouldRevalidate: boolean } {
    const entry = this.cache.get(key) as CacheEntry<T> | undefined;
    
    if (!entry) {
      return { value: null, isStale: true, shouldRevalidate: true };
    }

    const now = Date.now();
    const age = now - entry.createdAt;

    // Fully expired
    if (age > entry.ttl) {
      this.delete(key);
      return { value: null, isStale: true, shouldRevalidate: true };
    }

    // Still valid
    if (age <= entry.staleTime) {
      this.stats.hits++;
      return { value: entry.value, isStale: false, shouldRevalidate: false };
    }

    // Stale but usable
    this.stats.hits++;
    return { value: entry.value, isStale: true, shouldRevalidate: true };
  }

  // ═══════════════════════════════════════════════════════════════
  // EVICTION
  // ═══════════════════════════════════════════════════════════════

  private evictOne(): void {
    let keyToEvict: string | null = null;

    switch (this.config.evictionPolicy) {
      case 'lru':
        keyToEvict = this.findLRU();
        break;
      case 'lfu':
        keyToEvict = this.findLFU();
        break;
      case 'fifo':
        keyToEvict = this.findFIFO();
        break;
      case 'ttl':
        keyToEvict = this.findSoonestExpiring();
        break;
    }

    if (keyToEvict) {
      this.delete(keyToEvict);
      this.stats.evictions++;
    }
  }

  private findLRU(): string | null {
    return this.accessOrder[0] || null;
  }

  private findLFU(): string | null {
    let minFreq = Infinity;
    let leastUsed: string | null = null;

    for (const [key, freq] of this.accessFrequency.entries()) {
      if (freq < minFreq) {
        minFreq = freq;
        leastUsed = key;
      }
    }

    return leastUsed;
  }

  private findFIFO(): string | null {
    let oldest: string | null = null;
    let oldestTime = Infinity;

    for (const [key, entry] of this.cache.entries()) {
      if (entry.createdAt < oldestTime) {
        oldestTime = entry.createdAt;
        oldest = key;
      }
    }

    return oldest;
  }

  private findSoonestExpiring(): string | null {
    let soonest: string | null = null;
    let soonestExpiry = Infinity;

    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      const expiresAt = entry.createdAt + entry.ttl;
      const remaining = expiresAt - now;
      
      if (remaining < soonestExpiry) {
        soonestExpiry = remaining;
        soonest = key;
      }
    }

    return soonest;
  }

  private recordAccess(key: string): void {
    // Update LRU order
    this.accessOrder = this.accessOrder.filter(k => k !== key);
    this.accessOrder.push(key);

    // Update LFU frequency
    const freq = this.accessFrequency.get(key) || 0;
    this.accessFrequency.set(key, freq + 1);
  }

  // ═══════════════════════════════════════════════════════════════
  // STATISTICS
  // ═══════════════════════════════════════════════════════════════

  getStats(): CacheStats {
    const total = this.stats.hits + this.stats.misses;
    let totalBytes = 0;
    let oldestAge = 0;
    let totalAge = 0;

    const now = Date.now();
    for (const entry of this.cache.values()) {
      totalBytes += entry.size;
      const age = now - entry.createdAt;
      totalAge += age;
      if (age > oldestAge) oldestAge = age;
    }

    return {
      size: this.cache.size,
      bytes: totalBytes,
      hits: this.stats.hits,
      misses: this.stats.misses,
      hitRate: total > 0 ? this.stats.hits / total : 0,
      evictions: this.stats.evictions,
      oldestEntry: oldestAge,
      averageAge: this.cache.size > 0 ? totalAge / this.cache.size : 0,
    };
  }

  // ═══════════════════════════════════════════════════════════════
  // UTILITIES
  // ═══════════════════════════════════════════════════════════════

  private calculateSize(value: unknown): number {
    if (this.config.sizeCalculation === 'count') {
      return 1;
    }
    
    // Estimate byte size
    try {
      const str = JSON.stringify(value);
      return new Blob([str]).size;
    } catch {
      return 0;
    }
  }

  // Iteration support
  entries(): IterableIterator<[string, CacheEntry]> {
    return this.cache.entries();
  }

  keys(): IterableIterator<string> {
    return this.cache.keys();
  }

  values(): IterableIterator<CacheEntry> {
    return this.cache.values();
  }
}

// ═══════════════════════════════════════════════════════════════
// DEDUPLICATION MANAGER
// ═══════════════════════════════════════════════════════════════

export class DeduplicationManager {
  private pending: Map<string, Promise<unknown>> = new Map();
  private config: { enabled: boolean; window: number; methods: string[] };

  constructor(config: { enabled: boolean; window: number; methods: string[] }) {
    this.config = config;
  }

  async dedupe<T>(
    key: string,
    method: string,
    executor: () => Promise<T>
  ): Promise<T> {
    if (!this.config.enabled) {
      return executor();
    }

    if (!this.config.methods.includes(method)) {
      return executor();
    }

    // Check for pending request
    const pending = this.pending.get(key);
    if (pending) {
      return pending as Promise<T>;
    }

    // Create new request
    const promise = executor().finally(() => {
      // Remove after window
      setTimeout(() => {
        this.pending.delete(key);
      }, this.config.window);
    });

    this.pending.set(key, promise);
    return promise;
  }

  clear(): void {
    this.pending.clear();
  }
}

// Factory function
export function createCacheManager(config: CacheTensor): CacheManager {
  return new CacheManager(config);
}
