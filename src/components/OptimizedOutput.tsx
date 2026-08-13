import { useState } from 'react';
import type { AnalysisResult } from '../utils/routerEngine';
import type { SecurityScanResult } from '../utils/securityScanner';
import { SecurityPanel } from './SecurityPanel';

interface OptimizedOutputProps {
    analysis: AnalysisResult | null;
    security: SecurityScanResult | null;
    hasInput: boolean;
}

export function OptimizedOutput({ analysis, security, hasInput }: OptimizedOutputProps) {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        if (!analysis?.cleanedPrompt) return;
        try {
            await navigator.clipboard.writeText(analysis.cleanedPrompt);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            const textarea = document.createElement('textarea');
            textarea.value = analysis.cleanedPrompt;
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand('copy');
            document.body.removeChild(textarea);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    if (!hasInput) {
        return (
            <div className="glass-panel output-panel">
                <div className="empty-state">
                    <div className="empty-icon" aria-hidden="true">⚡</div>
                    <h3>Optimize Your Prompts</h3>
                    <p>Type or paste a prompt on the left to see real-time optimization, token savings, and a model recommendation.</p>
                </div>
            </div>
        );
    }

    if (!analysis) return null;

    const {
        cleanedPrompt,
        suggestedRoute,
        detectedIntent,
        tokensSaved,
        tokenSavingsPercent,
        originalTokens,
        cleanedTokens,
        costComparison,
        localResult,
        routingReason,
    } = analysis;

    const routeLabel = suggestedRoute === 'LOCAL_CALCULATOR' || suggestedRoute === 'LOCAL_TEXT'
        ? 'Local' : suggestedRoute === 'ECO_MODEL' ? 'Eco' : 'Pro';

    const routeClass = suggestedRoute === 'LOCAL_CALCULATOR' || suggestedRoute === 'LOCAL_TEXT'
        ? 'route-local' : suggestedRoute === 'ECO_MODEL' ? 'route-eco' : 'route-pro';

    return (
        <div className="glass-panel output-panel">
            {/* Token Savings Hero */}
            <div className="savings-hero" aria-live="polite">
                <div className="savings-number">
                    <span className="savings-value">{tokensSaved}</span>
                    <span className="savings-unit">tokens saved</span>
                </div>
                <div className="savings-bar-container">
                    <div
                        className={`savings-bar ${routeClass}`}
                        style={{ width: `${Math.min(tokenSavingsPercent, 100)}%` }}
                        role="progressbar"
                        aria-valuenow={tokenSavingsPercent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`Token savings: ${tokenSavingsPercent}%`}
                    />
                </div>
                <div className="savings-detail">
                    <span>{originalTokens} → {cleanedTokens} tokens</span>
                    <span className="savings-percent">{tokenSavingsPercent}% reduction</span>
                </div>
            </div>

            {/* Optimized Prompt */}
            <div className="optimized-section">
                <div className="section-header">
                    <span className="section-title">OPTIMIZED PROMPT</span>
                    <button
                        className={`btn-copy ${copied ? 'copied' : ''}`}
                        onClick={handleCopy}
                        aria-label={copied ? 'Copied to clipboard' : 'Copy optimized prompt'}
                    >
                        {copied ? '✓ Copied' : 'Copy'}
                    </button>
                </div>
                <div className="optimized-text">
                    {localResult ? (
                        <div className="local-result">
                            <span className="local-label">Local Result:</span> {localResult}
                        </div>
                    ) : (
                        cleanedPrompt || <span className="text-muted">No changes needed</span>
                    )}
                </div>
            </div>

            {/* Security Scan */}
            {security && <SecurityPanel scan={security} />}

            {/* Model Recommendation */}
            <div className="recommendation-section">
                <div className="section-header">
                    <span className="section-title">MODEL RECOMMENDATION</span>
                </div>
                <div className={`recommendation-card ${routeClass}`}>
                    <div className="rec-header">
                        <span className={`route-badge ${routeClass}`}>{routeLabel}</span>
                        <span className="rec-intent">{detectedIntent}</span>
                    </div>
                    <p className="rec-reason">{routingReason}</p>
                </div>
            </div>

            {/* Cost Comparison */}
            <div className="cost-section">
                <div className="section-header">
                    <span className="section-title">COST COMPARISON</span>
                </div>
                <table className="cost-table">
                    <caption className="sr-only">Estimated cost per model tier</caption>
                    <thead>
                        <tr>
                            <th>Tier</th>
                            <th>Model</th>
                            <th>Est. Cost</th>
                        </tr>
                    </thead>
                    <tbody>
                        {costComparison.map((tier) => (
                            <tr key={tier.tier} className={tier.recommended ? `recommended ${routeClass}` : ''}>
                                <td>
                                    <span className={`tier-dot ${tier.label.toLowerCase()}`} aria-hidden="true" />
                                    {tier.label}
                                </td>
                                <td className="model-name">{tier.model}</td>
                                <td className="cost-value">
                                    {tier.estimatedCost === 0
                                        ? '$0.00'
                                        : `$${tier.estimatedCost.toFixed(6)}`
                                    }
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Environmental Impact */}
            {analysis.environmental.co2SavedMg > 0 && (
                <div className="environmental-section">
                    <div className="section-header">
                        <span className="section-title"><span aria-hidden="true">🌱</span> ENVIRONMENTAL IMPACT</span>
                    </div>
                    <div className="env-card">
                        <div className="env-metrics" aria-live="polite">
                            <div className="env-metric">
                                <span className="env-value">{analysis.environmental.co2SavedPercent}%</span>
                                <span className="env-label">CO₂ reduced</span>
                            </div>
                            <div className="env-metric">
                                <span className="env-value">{analysis.environmental.powerSavedWh.toFixed(3)}</span>
                                <span className="env-label">Wh saved</span>
                            </div>
                            <div className="env-metric">
                                <span className="env-value">{analysis.environmental.co2SavedMg.toFixed(1)}</span>
                                <span className="env-label">mg CO₂ saved</span>
                            </div>
                        </div>
                        <div className="env-bar-container">
                            <div
                                className="env-bar"
                                style={{ width: `${Math.min(analysis.environmental.co2SavedPercent, 100)}%` }}
                                role="progressbar"
                                aria-valuenow={analysis.environmental.co2SavedPercent}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-label={`CO2 reduction: ${analysis.environmental.co2SavedPercent}%`}
                            />
                        </div>
                        <div className="env-detail">
                            <span>{analysis.environmental.rawCo2Mg.toFixed(1)} → {analysis.environmental.routedCo2Mg.toFixed(1)} mg CO₂</span>
                            {analysis.environmental.equivalentMeters > 0 && (
                                <span className="env-equiv">
                                    ≈ {analysis.environmental.equivalentMeters}m of driving saved
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
