/**
 * Network Tensor DevTools
 * 
 * Development tools for debugging and monitoring the Network Tensor system
 * 
 * @version 1.0.0
 * @author Auto-Workspace-AI
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import type { NetworkTensorState, AggregateMetrics, CacheStats } from '../types';

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

interface DevToolsProps {
  /** State getter function */
  getState: () => NetworkTensorState;
  /** Cache stats getter */
  getCacheStats?: () => CacheStats;
  /** Aggregate metrics getter */
  getMetrics?: () => AggregateMetrics;
  /** Position on screen */
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  /** Initial collapsed state */
  defaultCollapsed?: boolean;
  /** Auto-refresh interval in ms (0 to disable) */
  refreshInterval?: number;
}

interface RequestLog {
  id: string;
  timestamp: number;
  method: string;
  url: string;
  status: number | null;
  latency: number;
  error?: string;
}

// ═══════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════

export const NetworkTensorDevTools: React.FC<DevToolsProps> = ({
  getState,
  getCacheStats,
  getMetrics,
  position = 'bottom-right',
  defaultCollapsed = true,
  refreshInterval = 1000,
}) => {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [activeTab, setActiveTab] = useState<'state' | 'cache' | 'logs'>('state');
  const [state, setState] = useState<NetworkTensorState | null>(null);
  const [cacheStats, setCacheStats] = useState<CacheStats | null>(null);
  const [requestLogs, setRequestLogs] = useState<RequestLog[]>([]);

  // Refresh state periodically
  useEffect(() => {
    if (refreshInterval <= 0) return;

    const interval = setInterval(() => {
      setState(getState());
      if (getCacheStats) setCacheStats(getCacheStats());
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [getState, getCacheStats, refreshInterval]);

  // Initial load
  useEffect(() => {
    setState(getState());
    if (getCacheStats) setCacheStats(getCacheStats());
  }, [getState, getCacheStats]);

  const positionStyles = useMemo(() => {
    const base = { position: 'fixed' as const, zIndex: 9999 };
    switch (position) {
      case 'bottom-right':
        return { ...base, bottom: 16, right: 16 };
      case 'bottom-left':
        return { ...base, bottom: 16, left: 16 };
      case 'top-right':
        return { ...base, top: 16, right: 16 };
      case 'top-left':
        return { ...base, top: 16, left: 16 };
    }
  }, [position]);

  if (!state) return null;

  return (
    <div style={positionStyles}>
      {/* Toggle Button */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        style={{
          padding: '8px 12px',
          background: '#1a1a2e',
          color: '#00d4ff',
          border: '1px solid #00d4ff',
          borderRadius: collapsed ? 8 : '8px 8px 0 0',
          cursor: 'pointer',
          fontFamily: 'monospace',
          fontSize: 12,
        }}
      >
        🔧 Network Tensor {collapsed ? '▲' : '▼'}
      </button>

      {/* Panel */}
      {!collapsed && (
        <div
          style={{
            width: 400,
            maxHeight: 500,
            background: '#1a1a2e',
            border: '1px solid #00d4ff',
            borderTop: 'none',
            borderRadius: '0 0 8px 8px',
            overflow: 'hidden',
            fontFamily: 'monospace',
            fontSize: 11,
            color: '#e0e0e0',
          }}
        >
          {/* Tabs */}
          <div style={{ display: 'flex', borderBottom: '1px solid #333' }}>
            {(['state', 'cache', 'logs'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={{
                  flex: 1,
                  padding: '8px',
                  background: activeTab === tab ? '#2a2a4e' : 'transparent',
                  color: activeTab === tab ? '#00d4ff' : '#888',
                  border: 'none',
                  cursor: 'pointer',
                  textTransform: 'uppercase',
                }}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Content */}
          <div style={{ padding: 12, maxHeight: 400, overflow: 'auto' }}>
            {activeTab === 'state' && <StatePanel state={state} />}
            {activeTab === 'cache' && <CachePanel stats={cacheStats} />}
            {activeTab === 'logs' && <LogsPanel logs={requestLogs} />}
          </div>
        </div>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// SUB-COMPONENTS
// ═══════════════════════════════════════════════════════════════

const StatePanel: React.FC<{ state: NetworkTensorState }> = ({ state }) => {
  const successRate = state.totalRequests > 0
    ? ((state.successCount / state.totalRequests) * 100).toFixed(1)
    : '0.0';

  return (
    <div>
      <SectionTitle>📊 Metrics</SectionTitle>
      <MetricRow label="Total Requests" value={state.totalRequests} />
      <MetricRow label="Success Rate" value={`${successRate}%`} color={parseFloat(successRate) > 80 ? '#4caf50' : '#ff5252'} />
      <MetricRow label="Avg Latency" value={`${state.averageLatency.toFixed(0)}ms`} />
      <MetricRow label="Consecutive Errors" value={state.consecutiveErrors} color={state.consecutiveErrors > 0 ? '#ff5252' : '#4caf50'} />
      <MetricRow label="Cache Hit Rate" value={`${(state.cacheHitRate * 100).toFixed(1)}%`} />

      <SectionTitle>🔌 Circuit Breaker</SectionTitle>
      <MetricRow 
        label="Status" 
        value={state.circuitBreakerOpen ? 'OPEN' : 'CLOSED'} 
        color={state.circuitBreakerOpen ? '#ff5252' : '#4caf50'}
      />
    </div>
  );
};

const CachePanel: React.FC<{ stats: CacheStats | null }> = ({ stats }) => {
  if (!stats) {
    return <div style={{ color: '#888' }}>Cache disabled</div>;
  }

  return (
    <div>
      <SectionTitle>💾 Cache Statistics</SectionTitle>
      <MetricRow label="Entries" value={stats.size} />
      <MetricRow label="Size" value={formatBytes(stats.bytes)} />
      <MetricRow label="Hits" value={stats.hits} color="#4caf50" />
      <MetricRow label="Misses" value={stats.misses} color="#ff5252" />
      <MetricRow label="Hit Rate" value={`${(stats.hitRate * 100).toFixed(1)}%`} />
      <MetricRow label="Evictions" value={stats.evictions} />
      <MetricRow label="Oldest Entry" value={formatDuration(stats.oldestEntry)} />
    </div>
  );
};

const LogsPanel: React.FC<{ logs: RequestLog[] }> = ({ logs }) => {
  if (logs.length === 0) {
    return <div style={{ color: '#888' }}>No requests logged yet</div>;
  }

  return (
    <div>
      {logs.slice(-20).reverse().map(log => (
        <div
          key={log.id}
          style={{
            padding: '6px 8px',
            marginBottom: 4,
            background: '#2a2a4e',
            borderRadius: 4,
            borderLeft: `3px solid ${log.error ? '#ff5252' : '#4caf50'}`,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#00d4ff' }}>{log.method}</span>
            <span style={{ color: '#888' }}>{log.latency}ms</span>
          </div>
          <div style={{ 
            whiteSpace: 'nowrap', 
            overflow: 'hidden', 
            textOverflow: 'ellipsis',
            fontSize: 10,
          }}>
            {log.url}
          </div>
          {log.error && (
            <div style={{ color: '#ff5252', fontSize: 10 }}>{log.error}</div>
          )}
        </div>
      ))}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// HELPER COMPONENTS
// ═══════════════════════════════════════════════════════════════

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ 
    color: '#00d4ff', 
    fontWeight: 'bold', 
    marginTop: 12, 
    marginBottom: 8,
    borderBottom: '1px solid #333',
    paddingBottom: 4,
  }}>
    {children}
  </div>
);

const MetricRow: React.FC<{ 
  label: string; 
  value: string | number; 
  color?: string;
}> = ({ label, value, color }) => (
  <div style={{ 
    display: 'flex', 
    justifyContent: 'space-between',
    padding: '4px 0',
  }}>
    <span style={{ color: '#888' }}>{label}</span>
    <span style={{ color: color || '#e0e0e0', fontWeight: 'bold' }}>{value}</span>
  </div>
);

// ═══════════════════════════════════════════════════════════════
// UTILITIES
// ═══════════════════════════════════════════════════════════════

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${(ms / 60000).toFixed(1)}m`;
}

// ═══════════════════════════════════════════════════════════════
// HOOK FOR REQUEST LOGGING
// ═══════════════════════════════════════════════════════════════

export function useRequestLogger(maxLogs = 100) {
  const [logs, setLogs] = useState<RequestLog[]>([]);

  const logRequest = useCallback((log: Omit<RequestLog, 'id' | 'timestamp'>) => {
    setLogs(prev => {
      const newLog: RequestLog = {
        ...log,
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        timestamp: Date.now(),
      };
      const updated = [...prev, newLog];
      return updated.slice(-maxLogs);
    });
  }, [maxLogs]);

  const clearLogs = useCallback(() => {
    setLogs([]);
  }, []);

  return { logs, logRequest, clearLogs };
}

export default NetworkTensorDevTools;
