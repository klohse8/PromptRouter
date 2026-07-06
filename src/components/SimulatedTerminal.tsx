import React, { useEffect, useRef } from 'react';

export interface TerminalLog {
    type: 'info' | 'success' | 'warn' | 'error' | 'input' | 'output';
    text: string;
}

interface SimulatedTerminalProps {
    logs: TerminalLog[];
    response: string | null;
    isRunning: boolean;
    onClear: () => void;
}

export const SimulatedTerminal: React.FC<SimulatedTerminalProps> = ({
    logs,
    response,
    isRunning,
    onClear
}) => {
    const bodyRef = useRef<HTMLDivElement>(null);

    // Auto scroll to bottom of logs
    useEffect(() => {
        if (bodyRef.current) {
            bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
        }
    }, [logs, isRunning]);

    return (
        <div className="terminal-panel">
            <div className="terminal-header">
                <div className="terminal-controls">
                    <div className="terminal-dot" style={{ backgroundColor: '#ef4444' }} />
                    <div className="terminal-dot" style={{ backgroundColor: '#eab308' }} />
                    <div className="terminal-dot" style={{ backgroundColor: '#22c55e' }} />
                </div>
                <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>PROMPT ENGINE EXECUTION ROUTING UTILITY</span>
                <button
                    onClick={onClear}
                    style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        fontSize: '0.75rem',
                        fontFamily: 'var(--mono-font)'
                    }}
                    disabled={logs.length === 0 || isRunning}
                >
                    Clear Logs
                </button>
            </div>

            <div className="terminal-body" ref={bodyRef}>
                {logs.length === 0 && !isRunning && (
                    <div className="terminal-line terminal-meta" style={{ color: 'var(--text-muted)' }}>
                        System idle. Type a prompt above and press 'Execute Prompt' or 'Enter' to observe the routing execution pipeline...
                    </div>
                )}

                {logs.map((log, index) => {
                    let color = 'var(--text-main)';
                    let prefix = '';

                    switch (log.type) {
                        case 'input':
                            color = 'var(--text-bright)';
                            prefix = '< ';
                            break;
                        case 'output':
                            color = '#a7f3d0';
                            prefix = '> ';
                            break;
                        case 'success':
                            color = 'var(--eco-light)';
                            prefix = '[SUCCESS] ';
                            break;
                        case 'warn':
                            color = '#f59e0b';
                            prefix = '[WARNING] ';
                            break;
                        case 'error':
                            color = '#ef4444';
                            prefix = '[ERROR] ';
                            break;
                        case 'info':
                        default:
                            color = 'var(--text-muted)';
                            prefix = '[SYSTEM] ';
                            break;
                    }

                    return (
                        <div key={index} className="terminal-line" style={{ color }}>
                            <span className="terminal-prompt-sym">{prefix}</span>
                            {log.text}
                        </div>
                    );
                })}

                {isRunning && (
                    <div className="terminal-line" style={{ color: 'var(--local-light)' }}>
                        <span className="terminal-prompt-sym">#</span>
                        Routing and executing...
                        <span style={{ display: 'inline-block', width: '8px', height: '15px', backgroundColor: 'var(--local-light)', marginLeft: '4px', animation: 'pulse 1s infinite' }} />
                    </div>
                )}

                {response && !isRunning && (
                    <div className="terminal-line">
                        <div className="terminal-meta" style={{ marginTop: '0.5rem', marginBottom: '0.25rem' }}>
                            Final Output Response:
                        </div>
                        <div className="terminal-response">{response}</div>
                    </div>
                )}
            </div>
        </div>
    );
};
