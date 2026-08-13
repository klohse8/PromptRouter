import { useRef, useEffect } from 'react';

interface PromptInputProps {
    value: string;
    onChange: (val: string) => void;
    originalTokens: number;
    fluffWordsRemoved: string[];
}

export function PromptInput({ value, onChange, originalTokens, fluffWordsRemoved }: PromptInputProps) {
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        textareaRef.current?.focus();
    }, []);

    const wordCount = value.trim() ? value.trim().split(/\s+/).length : 0;
    const charCount = value.length;

    return (
        <div className="glass-panel input-panel">
            <div className="panel-header">
                <span className="panel-title">YOUR PROMPT</span>
                <div className="input-stats" aria-live="polite" aria-atomic="true">
                    <span className="stat-pill">{charCount} chars</span>
                    <span className="stat-pill">{wordCount} words</span>
                    <span className="stat-pill">{originalTokens} tokens</span>
                </div>
            </div>

            <textarea
                ref={textareaRef}
                className="prompt-textarea"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                aria-label="Enter your prompt for optimization"
                placeholder={"Paste or type your prompt here...\n\nExamples:\n• \"Hey, can you please help me write a function that sorts an array?\"\n• \"Hi there! I was wondering if you could explain quantum computing to me, thanks!\"\n• \"calculate 245 * 18 + 33\""}
                spellCheck={false}
            />

            {fluffWordsRemoved.length > 0 && (
                <div className="fluff-detected" role="status" aria-label="Detected filler words">
                    <span className="fluff-label">Filler detected:</span>
                    <div className="fluff-tags" role="list">
                        {fluffWordsRemoved.map((word, i) => (
                            <span key={i} className="fluff-tag" role="listitem">{word}</span>
                        ))}
                    </div>
                </div>
            )}

            {value.trim() && (
                <button className="btn-clear" onClick={() => onChange('')} aria-label="Clear prompt">
                    Clear
                </button>
            )}
        </div>
    );
}
