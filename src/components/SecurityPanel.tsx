import type { SecurityScanResult } from '../utils/securityScanner';

interface SecurityPanelProps {
    scan: SecurityScanResult;
}

const LEVEL_CONFIG = {
    clean:    { icon: '🛡️', label: 'Secure',   color: 'var(--green)',   bg: 'var(--green-dim)' },
    low:      { icon: '🔵', label: 'Low Risk',  color: 'var(--cyan)',    bg: 'var(--cyan-dim)' },
    medium:   { icon: '🟡', label: 'Caution',   color: '#eab308',       bg: 'rgba(234,179,8,0.12)' },
    high:     { icon: '🟠', label: 'Warning',   color: '#f97316',       bg: 'rgba(249,115,22,0.12)' },
    critical: { icon: '🔴', label: 'Critical',  color: 'var(--red)',    bg: 'var(--red-dim)' },
};

const SEV_COLORS: Record<string, string> = {
    info: 'var(--text-secondary)',
    medium: '#eab308',
    high: '#f97316',
    critical: 'var(--red)',
};

export function SecurityPanel({ scan }: SecurityPanelProps) {
    const cfg = LEVEL_CONFIG[scan.riskLevel];

    return (
        <div className="security-section">
            <div className="section-header">
                <span className="section-title">🔒 SECURITY SCAN</span>
            </div>
            <div className="security-card" style={{ borderLeftColor: cfg.color }}>
                <div className="sec-header">
                    <div className="sec-score-badge" style={{ background: cfg.bg, color: cfg.color }}>
                        <span aria-hidden="true">{cfg.icon}</span>
                        <span className="sec-score">{scan.score}</span>
                    </div>
                    <div className="sec-summary">
                        <span className="sec-level" style={{ color: cfg.color }}>{cfg.label}</span>
                        <span className="sec-count">
                            {scan.findings.length === 0
                                ? 'No issues found'
                                : `${scan.findings.length} issue${scan.findings.length > 1 ? 's' : ''} detected`}
                        </span>
                    </div>
                    <div className="sec-bar-wrap">
                        <div
                            className="sec-bar"
                            style={{ width: `${scan.score}%`, background: cfg.color }}
                            role="progressbar"
                            aria-valuenow={scan.score}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-label={`Security score: ${scan.score} out of 100`}
                        />
                    </div>
                </div>

                {scan.findings.length > 0 && (
                    <div className="sec-findings" role="list" aria-label="Security findings">
                        {scan.findings.map((f, i) => (
                            <div key={i} className="sec-finding" role="listitem">
                                <div className="finding-header">
                                    <span className="finding-type" style={{ color: SEV_COLORS[f.severity] }}>
                                        {f.type}
                                    </span>
                                    <span className="finding-sev" style={{ color: SEV_COLORS[f.severity] }}>
                                        {f.severity.toUpperCase()}
                                    </span>
                                </div>
                                <p className="finding-msg">{f.message}</p>
                                <code className="finding-match">{f.match}</code>
                                <p className="finding-rec">{f.recommendation}</p>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
