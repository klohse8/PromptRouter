import React, { useRef, useState, useEffect } from 'react';
import type { RoutingTarget } from '../utils/routerEngine';

interface PromptConsoleProps {
    value: string;
    onChange: (val: string, isPaste: boolean, isBackspace: boolean) => void;
    onExecute: () => void;
    suggestedRoute: RoutingTarget;
    detectedIntent: string;
    cleanedPrompt: string;
    fluffWordsRemoved: string[];
    isDebouncing: boolean;
    disabled: boolean;
}

export const PromptConsole: React.FC<PromptConsoleProps> = ({
    value,
    onChange,
    onExecute,
    suggestedRoute,
    detectedIntent,
    cleanedPrompt,
    fluffWordsRemoved,
    isDebouncing,
    disabled
}) => {
    const [wpm, setWpm] = useState(0);
    const [backspaceCount, setBackspaceCount] = useState(0);
    const keyTimesRef = useRef<number[]>([]);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    // Focus on mount
    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.focus();
        }
    }, []);

    // Compute Typing Speed (WPM)
    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Backspace') {
            setBackspaceCount(prev => prev + 1);
            onChange(value, false, true);
            return;
        }

        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            onExecute();
            return;
        }

        const now = performance.now();
        keyTimesRef.current.push(now);

        // Keep only keystrokes in last 3 seconds to measure current speed
        const threeSecondsAgo = now - 3000;
        keyTimesRef.current = keyTimesRef.current.filter(t => t > threeSecondsAgo);

        if (keyTimesRef.current.length > 1) {
            const durationMin = (now - keyTimesRef.current[0]) / 60000; // duration in minutes
            if (durationMin > 0) {
                // Average word = 5 characters (approx 5 keystrokes)
                const typedWords = keyTimesRef.current.length / 5;
                const currentWpm = Math.round(typedWords / durationMin);
                setWpm(isNaN(currentWpm) || !isFinite(currentWpm) ? 0 : Math.min(150, currentWpm));
            }
        }
    };

    const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
        const pastedText = e.clipboardData.getData('text');
        onChange(pastedText, true, false);
    };

    const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        onChange(e.target.value, false, false);
    };

    // Badge colors depending on routing
    const getRouteBadgeStyle = (route: RoutingTarget) => {
        switch (route) {
            case 'LOCAL_CALCULATOR':
                return { bg: 'rgba(6, 182, 212, 0.1)', border: '1px solid rgba(6, 182, 212, 0.3)', color: 'var(--local-light)' };
            case 'LOCAL_TEXT':
                return { bg: 'rgba(6, 182, 212, 0.1)', border: '1px solid rgba(6, 182, 212, 0.3)', color: 'var(--local-light)' };
            case 'ECO_MODEL':
                return { bg: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.3)', color: 'var(--eco-light)' };
            case 'PRO_MODEL':
                return { bg: 'rgba(168, 85, 247, 0.08)', border: '1px solid rgba(168, 85, 247, 0.3)', color: 'var(--pro-light)' };
        }
    };

    const badgeStyle = getRouteBadgeStyle(suggestedRoute);

    return (
        <div className="glass-panel console-area">
            <div className="input-container">
                <div className="input-header">
                    <span>ENTER PROMPT CLI</span>
                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                        {wpm > 0 && <span className="typing-speed-indicator">Speed: {wpm} WPM</span>}
                        {backspaceCount > 0 && (
                            <span className="typing-speed-indicator" style={{ color: '#f87171' }}>
                                Edits: {backspaceCount}
                            </span>
                        )}
                        <span>{value.length} chars</span>
                    </div>
                </div>
                <div className="input-textbox-wrapper">
                    <textarea
                        ref={textareaRef}
                        className="input-textbox"
                        placeholder="Type your prompt here... Try 'What is 15 * (48 / 6)?' or 'please can you reverse: Hello World' or paste paragraphs..."
                        value={value}
                        onChange={handleTextareaChange}
                        onKeyDown={handleKeyDown}
                        onPaste={handlePaste}
                        disabled={disabled}
                    />
                </div>
            </div>

            {value.trim().length > 0 && (
                <div className="preview-container">
                    <div className="preview-label">
                        <span>REAL-TIME ANALYSIS ROUTING PIPELINE:</span>
                        <span
                            className="brand-badge"
                            style={{
                                background: badgeStyle.bg,
                                border: badgeStyle.border,
                                color: badgeStyle.color,
                                transition: 'all 0.3s'
                            }}
                        >
                            {suggestedRoute.replace('_', ' ')}
                        </span>
                    </div>

                    <div
                        className="terminal-meta"
                        style={{ marginBottom: '0.25rem', display: 'flex', justifyContent: 'space-between' }}
                    >
                        <span>Intent: <strong>{detectedIntent}</strong></span>
                        {isDebouncing && <span style={{ color: 'var(--local-light)', animation: 'pulse 1s infinite' }}>[Analyzing Typing...]</span>}
                    </div>

                    <div className="preview-label">OPTIMIZED PROMPT PREVIEW</div>
                    <div className="preview-box">
                        {fluffWordsRemoved.length > 0 && (
                            <div style={{ marginBottom: '0.5rem', fontSize: '0.8rem', color: 'var(--fluff-text)' }}>
                                Removed Fluff:{' '}
                                {fluffWordsRemoved.map((w, idx) => (
                                    <span key={idx} className="fluff-removed">
                                        {w}
                                    </span>
                                ))}
                            </div>
                        )}
                        {/* If local calculator or text utility, show highlighted command, else show optimized text */}
                        {suggestedRoute === 'LOCAL_CALCULATOR' || suggestedRoute === 'LOCAL_TEXT' ? (
                            <span className="keyword-keep">{cleanedPrompt}</span>
                        ) : (
                            <span>{cleanedPrompt}</span>
                        )}
                    </div>
                </div>
            )}

            <div className="btn-container">
                <button
                    className="console-btn btn-secondary"
                    onClick={() => {
                        onChange('', false, false);
                        setBackspaceCount(0);
                        keyTimesRef.current = [];
                        setWpm(0);
                    }}
                    disabled={disabled || value.length === 0}
                >
                    Clear
                </button>
                <button
                    className="console-btn btn-primary"
                    onClick={onExecute}
                    disabled={disabled || value.trim().length === 0}
                >
                    Execute Prompt
                </button>
            </div>
        </div>
    );
};
