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
                <div className="input-stats">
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
                placeholder={"Paste or type your prompt here...\n\nExamples:\n• \"Hey, can you please help me write a function that sorts an array?\"\n• \"Hi there! I was wondering if you could explain quantum computing to me, thanks!\"\n• \"calculate 245 * 18 + 33\""}
                spellCheck={false}
            />

            {fluffWordsRemoved.length > 0 && (
                <div className="fluff-detected">
                    <span className="fluff-label">Filler detected:</span>
                    <div className="fluff-tags">
                        {fluffWordsRemoved.map((word, i) => (
                            <span key={i} className="fluff-tag">{word}</span>
                        ))}
                    </div>
                </div>
            )}

            {value.trim() && (
                <button className="btn-clear" onClick={() => onChange('')}>
                    Clear
                </button>
            )}
        </div>
    );
}
