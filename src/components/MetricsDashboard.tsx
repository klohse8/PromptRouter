import React from 'react';
import type { OptimizationMetrics, RoutingTarget } from '../utils/routerEngine';

interface MetricsDashboardProps {
    metrics: OptimizationMetrics;
    routingTarget: RoutingTarget;
    cumulativeSavings: {
        tokens: number;
        cost: number;
        power: number;
        co2: number;
        queries: number;
    };
}

export const MetricsDashboard: React.FC<MetricsDashboardProps> = ({
    metrics,
    routingTarget,
    cumulativeSavings
}) => {
    const formatCost = (val: number) => {
        if (val === 0) return '$0.00';
        if (val < 0.0001) return `$${val.toFixed(6)}`;
        return `$${val.toFixed(4)}`;
    };

    const getPowerColor = (target: RoutingTarget) => {
        switch (target) {
            case 'LOCAL_CALCULATOR':
            case 'LOCAL_TEXT':
                return '#06b6d4'; // Cyan
            case 'ECO_MODEL':
                return '#10b981'; // Green
            case 'PRO_MODEL':
                return '#a855f7'; // Purple
            default:
                return '#3b82f6';
        }
    };

    const powerColor = getPowerColor(routingTarget);
    // Calculate percentage of power bar (compared to Pro Model Max = 0.4 Wh)
    const powerPercent = Math.max(2, Math.min(100, (metrics.estimatedPowerCleaned / 0.4) * 100));

    return (
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <h3 className="panel-title">
                <span>ECO ENGINE DASHBOARD</span>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>CUMULATIVE SAVINGS ACTIVATED</span>
            </h3>

            {/* Grid of basic key value metrics */}
            <div className="stats-grid">
                <div className="metric-card">
                    <span className="metric-label">Token Savings</span>
                    <span className="metric-value" style={{ color: metrics.tokenSavingsPercent > 0 ? 'var(--eco-light)' : 'inherit' }}>
                        {metrics.tokenSavingsPercent}%
                    </span>
                    <span className="metric-delta">
                        {metrics.originalTokens} → {metrics.cleanedTokens} tokens
                    </span>
                </div>

                <div className="metric-card">
                    <span className="metric-label">Compute Cost Offset</span>
                    <span className="metric-value" style={{ color: metrics.costSavingsPercent > 0 ? 'var(--eco-light)' : 'inherit' }}>
                        {metrics.costSavingsPercent}%
                    </span>
                    <span className="metric-delta">
                        {formatCost(metrics.estimatedCostRaw)} → {formatCost(metrics.estimatedCostCleaned)}
                    </span>
                </div>

                <div className="metric-card">
                    <span className="metric-label">Client Latency</span>
                    <span className="metric-value" style={{ color: 'var(--local-light)' }}>
                        {metrics.estimatedLatencyCleaned}ms
                    </span>
                    <span className="metric-delta">
                        Down from {metrics.estimatedLatencyRaw}ms
                    </span>
                </div>

                <div className="metric-card">
                    <span className="metric-label">Carbon Offset</span>
                    <span className="metric-value" style={{ color: 'var(--eco-light)' }}>
                        -{Math.max(0, metrics.co2Raw - metrics.co2Cleaned)}mg
                    </span>
                    <span className="metric-delta">
                        CO₂ weight saved
                    </span>
                </div>
            </div>

            {/* Real-time battery wattage bar */}
            <div className="power-section">
                <div className="power-header">
                    <span style={{ color: 'var(--text-muted)' }}>DRAFT COMPUTATIONAL POWER EMISSION</span>
                    <span style={{ color: powerColor, fontWeight: 600 }}>
                        {metrics.estimatedPowerCleaned.toFixed(4)} Wh
                    </span>
                </div>
                <div className="power-bar-bg">
                    <div
                        className="power-bar-fill"
                        style={{
                            width: `${powerPercent}%`,
                            backgroundColor: powerColor,
                            boxShadow: `0 0 10px ${powerColor}`
                        }}
                    />
                </div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'right' }}>
                    Baseline raw draft prompt: 0.4000 Wh (Pro Model standard)
                </span>
            </div>

            {/* Pipeline Routing Visualizer */}
            <div className="pipeline-section">
                <h4 style={{ margin: '0 0 0.75rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>PIPELINE ROUTING DECISION:</h4>
                <div className="pipeline-nodes">
                    {/* Node 1: Local Calculations & UTILS */}
                    <div
                        className={`pipeline-node node-local ${routingTarget === 'LOCAL_CALCULATOR' || routingTarget === 'LOCAL_TEXT' ? 'active' : ''
                            }`}
                        style={{ color: routingTarget === 'LOCAL_CALCULATOR' || routingTarget === 'LOCAL_TEXT' ? 'var(--local-light)' : undefined }}
                    >
                        <div className="pipeline-node-info">
                            <div className="pipeline-node-icon">💻</div>
                            <div className="pipeline-node-details">
                                <span className="node-name">Local JavaScript CPU Router</span>
                                <span className="node-desc">Runs instantly on device. 0 tokens.</span>
                            </div>
                        </div>
                        {(routingTarget === 'LOCAL_CALCULATOR' || routingTarget === 'LOCAL_TEXT') && (
                            <span className="pipeline-status" style={{ background: 'rgba(6, 182, 212, 0.1)' }}>
                                Active Route
                            </span>
                        )}
                    </div>

                    {/* Node 2: Eco-friendly models */}
                    <div
                        className={`pipeline-node node-eco ${routingTarget === 'ECO_MODEL' ? 'active' : ''}`}
                        style={{ color: routingTarget === 'ECO_MODEL' ? 'var(--eco-light)' : undefined }}
                    >
                        <div className="pipeline-node-info">
                            <div className="pipeline-node-icon">🌱</div>
                            <div className="pipeline-node-details">
                                <span className="node-name">Eco-Model Route (Llama 8B / Flash)</span>
                                <span className="node-desc">Runs on highly cached server. Minimal power.</span>
                            </div>
                        </div>
                        {routingTarget === 'ECO_MODEL' && (
                            <span className="pipeline-status" style={{ background: 'rgba(16, 185, 129, 0.1)' }}>
                                Active Route
                            </span>
                        )}
                    </div>

                    {/* Node 3: Pro Heavyweight Reasoning Models */}
                    <div
                        className={`pipeline-node node-pro ${routingTarget === 'PRO_MODEL' ? 'active' : ''}`}
                        style={{ color: routingTarget === 'PRO_MODEL' ? 'var(--pro-light)' : undefined }}
                    >
                        <div className="pipeline-node-info">
                            <div className="pipeline-node-icon">🧠</div>
                            <div className="pipeline-node-details">
                                <span className="node-name">Pro Cognitive Route (Sonnet / Pro)</span>
                                <span className="node-desc">Full inference pipeline. Heavyweight power.</span>
                            </div>
                        </div>
                        {routingTarget === 'PRO_MODEL' && (
                            <span className="pipeline-status" style={{ background: 'rgba(168, 85, 247, 0.1)' }}>
                                Active Route
                            </span>
                        )}
                    </div>
                </div>
            </div>

            {/* Cumulative metrics dashboard footer */}
            {
                cumulativeSavings.queries > 0 && (
                    <div
                        style={{
                            borderTop: '1px solid var(--border-color)',
                            paddingTop: '1rem',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.5rem'
                        }}
                    >
                        <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-bright)' }}>
                            TOTAL CUMULATIVE CONSOLE SAVINGS ({cumulativeSavings.queries} prompts)
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.8rem' }}>
                            <div>Tokens saved: <strong style={{ color: 'var(--eco-light)' }}>{cumulativeSavings.tokens}</strong></div>
                            <div>Cost saved: <strong style={{ color: 'var(--eco-light)' }}>{formatCost(cumulativeSavings.cost)}</strong></div>
                            <div>Power saved: <strong style={{ color: 'var(--eco-light)' }}>{cumulativeSavings.power.toFixed(3)} Wh</strong></div>
                            <div>CO₂ avoided: <strong style={{ color: 'var(--eco-light)' }}>{cumulativeSavings.co2.toFixed(1)} mg</strong></div>
                        </div>
                    </div>
                )
            }
        </div >
    );
};
