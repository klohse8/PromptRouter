import { useState, useEffect, useRef } from 'react';
import { analyzePrompt } from './utils/routerEngine';
import type { AnalysisResult } from './utils/routerEngine';
import { PromptInput } from './components/PromptInput';
import { OptimizedOutput } from './components/OptimizedOutput';

export default function App() {
    const [prompt, setPrompt] = useState('');
    const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Debounced real-time analysis
    useEffect(() => {
        if (debounceRef.current) clearTimeout(debounceRef.current);

        if (!prompt.trim()) {
            setAnalysis(null);
            return;
        }

        debounceRef.current = setTimeout(() => {
            setAnalysis(analyzePrompt(prompt));
        }, 150);

        return () => {
            if (debounceRef.current) clearTimeout(debounceRef.current);
        };
    }, [prompt]);

    return (
        <div className="app">
            <header className="app-header">
                <div className="brand">
                    <span className="brand-icon">⚡</span>
                    <h1 className="brand-name">PromptRouter</h1>
                </div>
                <p className="brand-tagline">Optimize your prompts. Save tokens. Choose the right model.</p>
            </header>

            <main className="dashboard">
                <PromptInput
                    value={prompt}
                    onChange={setPrompt}
                    originalTokens={analysis?.originalTokens ?? 0}
                    fluffWordsRemoved={analysis?.fluffWordsRemoved ?? []}
                />
                <OptimizedOutput
                    analysis={analysis}
                    hasInput={prompt.trim().length > 0}
                />
            </main>

            <footer className="app-footer">
                <p>Pre-inference prompt optimization — save tokens before they're spent.</p>
            </footer>
        </div>
    );
}
