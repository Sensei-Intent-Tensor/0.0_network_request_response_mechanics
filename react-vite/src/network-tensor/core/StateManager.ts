/**
 * State Manager
 * 
 * Manages observable state and feedback loops
 */

import type { StateTensor, NetworkTensorState, ExecutionPhase } from '../types';

export class StateManager {
  private config: StateTensor;
  private state: InternalState;

  constructor(config: StateTensor) {
    this.config = config;
    this.state = this.initializeState();
  }

  private initializeState(): InternalState {
    return {
      phase: 'idle',
      totalRequests: 0,
      successCount: 0,
      errorCount: 0,
      consecutiveErrors: 0,
      latencies: [],
      cacheHits: 0,
      cacheMisses: 0,
      lastRequestTime: null,
      circuitBreakerOpen: false,
      circuitBreakerOpenedAt: null,
    };
  }

  // ═══════════════════════════════════════════════════════════════
  // PHASE MANAGEMENT
  // ═══════════════════════════════════════════════════════════════

  setPhase(phase: ExecutionPhase): void {
    this.state.phase = phase;
  }

  getPhase(): ExecutionPhase {
    return this.state.phase;
  }

  // ═══════════════════════════════════════════════════════════════
  // REQUEST TRACKING
  // ═══════════════════════════════════════════════════════════════

  recordRequestStart(): void {
    this.state.lastRequestTime = Date.now();
  }

  recordSuccess(latency: number): void {
    this.state.totalRequests++;
    this.state.successCount++;
    this.state.consecutiveErrors = 0;
    this.state.latencies.push(latency);

    // Trim latency history to window size
    const windowSize = this.config.aggregate.windowSize;
    if (this.state.latencies.length > windowSize) {
      this.state.latencies = this.state.latencies.slice(-windowSize);
    }

    // Check for circuit breaker close
    if (this.state.circuitBreakerOpen) {
      const successThreshold = 2; // Close after 2 consecutive successes
      if (this.state.consecutiveErrors === 0) {
        this.state.circuitBreakerOpen = false;
        this.state.circuitBreakerOpenedAt = null;
      }
    }

    // Run feedback checks
    this.checkFeedbackTriggers();
  }

  recordError(): void {
    this.state.totalRequests++;
    this.state.errorCount++;
    this.state.consecutiveErrors++;

    // Check for circuit breaker open
    const threshold = this.config.feedback.onConsecutiveErrors.threshold;
    if (this.state.consecutiveErrors >= threshold) {
      this.state.circuitBreakerOpen = true;
      this.state.circuitBreakerOpenedAt = Date.now();
    }

    this.checkFeedbackTriggers();
  }

  recordCacheHit(): void {
    this.state.cacheHits++;
  }

  recordCacheMiss(): void {
    this.state.cacheMisses++;
  }

  // ═══════════════════════════════════════════════════════════════
  // THROTTLE MANAGEMENT
  // ═══════════════════════════════════════════════════════════════

  async checkThrottle(): Promise<{ allowed: boolean; waitTime: number }> {
    if (!this.state.lastRequestTime) {
      return { allowed: true, waitTime: 0 };
    }

    const timeSinceLastRequest = Date.now() - this.state.lastRequestTime;
    const minInterval = 100; // Default minimum interval

    if (timeSinceLastRequest < minInterval) {
      return {
        allowed: false,
        waitTime: minInterval - timeSinceLastRequest,
      };
    }

    return { allowed: true, waitTime: 0 };
  }

  // ═══════════════════════════════════════════════════════════════
  // CIRCUIT BREAKER
  // ═══════════════════════════════════════════════════════════════

  isCircuitBreakerOpen(): boolean {
    if (!this.state.circuitBreakerOpen) {
      return false;
    }

    // Check if reset timeout has passed
    const resetTimeout = 30000; // 30 seconds
    if (this.state.circuitBreakerOpenedAt) {
      const elapsed = Date.now() - this.state.circuitBreakerOpenedAt;
      if (elapsed >= resetTimeout) {
        // Half-open: allow one request through
        return false;
      }
    }

    return true;
  }

  // ═══════════════════════════════════════════════════════════════
  // METRICS
  // ═══════════════════════════════════════════════════════════════

  getMetrics(): NetworkTensorState {
    const totalLatency = this.state.latencies.reduce((sum, l) => sum + l, 0);
    const totalCacheRequests = this.state.cacheHits + this.state.cacheMisses;

    return {
      totalRequests: this.state.totalRequests,
      successCount: this.state.successCount,
      errorCount: this.state.errorCount,
      consecutiveErrors: this.state.consecutiveErrors,
      averageLatency: this.state.latencies.length > 0
        ? totalLatency / this.state.latencies.length
        : 0,
      cacheHitRate: totalCacheRequests > 0
        ? this.state.cacheHits / totalCacheRequests
        : 0,
      circuitBreakerOpen: this.state.circuitBreakerOpen,
    };
  }

  getSuccessRate(): number {
    if (this.state.totalRequests === 0) return 1;
    return this.state.successCount / this.state.totalRequests;
  }

  getAverageLatency(): number {
    if (this.state.latencies.length === 0) return 0;
    return this.state.latencies.reduce((sum, l) => sum + l, 0) / this.state.latencies.length;
  }

  // ═══════════════════════════════════════════════════════════════
  // FEEDBACK TRIGGERS
  // ═══════════════════════════════════════════════════════════════

  private checkFeedbackTriggers(): void {
    const { feedback } = this.config;
    const metrics = this.getMetrics();

    // Success rate check
    if (this.getSuccessRate() < feedback.onSuccessRateBelow.threshold) {
      this.executeFeedbackAction(feedback.onSuccessRateBelow.action);
      feedback.onSuccessRateBelow.callback?.(metrics as any);
    }

    // Latency check
    if (this.getAverageLatency() > feedback.onLatencyAbove.threshold) {
      this.executeFeedbackAction(feedback.onLatencyAbove.action);
      feedback.onLatencyAbove.callback?.(metrics as any);
    }

    // Consecutive errors check
    if (this.state.consecutiveErrors >= feedback.onConsecutiveErrors.threshold) {
      this.executeFeedbackAction(feedback.onConsecutiveErrors.action);
      feedback.onConsecutiveErrors.callback?.(metrics as any);
    }
  }

  private executeFeedbackAction(action: string): void {
    switch (action) {
      case 'openCircuitBreaker':
        this.state.circuitBreakerOpen = true;
        this.state.circuitBreakerOpenedAt = Date.now();
        break;
      case 'alert':
        console.warn('[NetworkTensor] Feedback trigger alert:', this.getMetrics());
        break;
      // Other actions can be added here
    }
  }

  // ═══════════════════════════════════════════════════════════════
  // RESET
  // ═══════════════════════════════════════════════════════════════

  reset(): void {
    this.state = this.initializeState();
  }
}

interface InternalState {
  phase: ExecutionPhase;
  totalRequests: number;
  successCount: number;
  errorCount: number;
  consecutiveErrors: number;
  latencies: number[];
  cacheHits: number;
  cacheMisses: number;
  lastRequestTime: number | null;
  circuitBreakerOpen: boolean;
  circuitBreakerOpenedAt: number | null;
}
