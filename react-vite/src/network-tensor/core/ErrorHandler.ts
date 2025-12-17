/**
 * Error Handler
 * 
 * Handles error classification and recovery strategies
 */

import type { ErrorTensor, RecoveryConfig } from '../types';

export class ErrorHandler {
  private config: ErrorTensor;

  constructor(config: ErrorTensor) {
    this.config = config;
  }

  classifyError(error: Error): string {
    const message = error.message;
    const { errorTypes } = this.config;

    for (const [type, patterns] of Object.entries(errorTypes)) {
      for (const pattern of patterns as (string | number | RegExp)[]) {
        if (typeof pattern === 'string' && message.includes(pattern)) {
          return type;
        }
        if (typeof pattern === 'number' && message.includes(String(pattern))) {
          return type;
        }
        if (pattern instanceof RegExp && pattern.test(message)) {
          return type;
        }
      }
    }

    return 'unknown';
  }

  determineRecovery(error: Error): RecoveryConfig {
    const errorType = this.classifyError(error);
    const recovery = this.config.recovery as Record<string, RecoveryConfig>;
    return recovery[errorType] || recovery.default;
  }

  isRetryable(error: Error): boolean {
    const recovery = this.determineRecovery(error);
    return ['retry', 'retryWithBackoff', 'queue'].includes(recovery.strategy);
  }

  calculateBackoff(attempt: number, config: RecoveryConfig): number {
    const baseDelay = 1000;
    const delay = baseDelay * Math.pow(config.backoffMultiplier, attempt - 1);
    const cappedDelay = Math.min(delay, config.maxBackoff);
    
    if (config.jitter) {
      const jitter = cappedDelay * 0.2 * Math.random();
      return cappedDelay + jitter;
    }
    
    return cappedDelay;
  }
}
