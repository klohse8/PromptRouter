import { useState, useEffect, useRef } from 'react';
import { PromptConsole } from './components/PromptConsole';
import { MetricsDashboard } from './components/MetricsDashboard';
import { CompetitiveQuadrant } from './components/CompetitiveQuadrant';
import { SimulatedTerminal } from './components/SimulatedTerminal';
import type { TerminalLog } from './components/SimulatedTerminal';
import { analyzePrompt } from './utils/routerEngine';
import type { ParseResult } from './utils/routerEngine';

export default function App() {
  const [prompt, setPrompt] = useState('');
  const [analysis, setAnalysis] = useState<ParseResult | null>(null);
  const [isDebouncing, setIsDebouncing] = useState(false);
  const debounceTimerRef = useRef<any>(null);
  const [rightView, setRightView] = useState<'metrics' | 'quadrant'>('metrics');
  const [apiKey, setApiKey] = useState(() => {
    return localStorage.getItem('openrouter_api_key') || import.meta.env.VITE_OPENROUTER_API_KEY || '';
  });

  // Simulation execution state
  const [isRunning, setIsRunning] = useState(false);
  const [terminalLogs, setTerminalLogs] = useState<TerminalLog[]>([]);
  const [terminalResponse, setTerminalResponse] = useState<string | null>(null);

  // Cumulative offset savings stats
  const [cumulativeSavings, setCumulativeSavings] = useState({
    tokens: 0,
    cost: 0,
    power: 0,
    co2: 0,
    queries: 0
  });

  // Real-time analysis with debouncing to prevent typing lag
  useEffect(() => {
    if (prompt.trim() === '') {
      setAnalysis(null);
      setIsDebouncing(false);
      return;
    }

    setIsDebouncing(true);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      const result = analyzePrompt(prompt, false, 0);
      setAnalysis(result);
      setIsDebouncing(false);
    }, 200);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [prompt]);

  const handleInputChange = (val: string, isPaste: boolean, _isBackspace: boolean) => {
    // If user is actively typing, set debouncing indicator
    setIsDebouncing(true);
    setPrompt(val);

    // If paste, run analysis instantly without debounce lag
    if (isPaste && val.trim().length > 0) {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      const result = analyzePrompt(val, false, 0);
      setAnalysis(result);
      setIsDebouncing(false);
    }
  };

  const handleExecute = async () => {
    if (isRunning || prompt.trim() === '') return;

    setIsRunning(true);
    setTerminalResponse(null);

    // Get up-to-date final query analysis
    const finalAnalysis = analyzePrompt(prompt, false, 0);
    setAnalysis(finalAnalysis);

    const origTokens = finalAnalysis.metrics.originalTokens;
    const cleanTokens = finalAnalysis.metrics.cleanedTokens;
    const cleanPrompt = finalAnalysis.cleanedPrompt;
    const rTarget = finalAnalysis.suggestedRoute;
    const latency = finalAnalysis.metrics.estimatedLatencyCleaned;

    // Start logging sequence
    setTerminalLogs([
      { type: 'info', text: `Initiating routing pipeline command sequence...` },
      { type: 'input', text: `Raw draft prompt size: ${origTokens} tokens. Running fluff extraction...` }
    ]);

    await sleep(400);

    // Fluff logs
    if (finalAnalysis.fluffWordsRemoved.length > 0) {
      setTerminalLogs(prev => [
        ...prev,
        {
          type: 'success',
          text: `Redundancy stripped! Trimming ${origTokens - cleanTokens} tokens. Cleaned prompt: "${cleanPrompt}"`
        }
      ]);
    } else {
      setTerminalLogs(prev => [
        ...prev,
        { type: 'info', text: `No redundant polite fluff found. Proceeding with raw context...` }
      ]);
    }

    await sleep(400);

    // Evaluation routing logs
    setTerminalLogs(prev => [
      ...prev,
      { type: 'info', text: `Checking local CPU matches for command optimization...` }
    ]);

    await sleep(400);

    if (rTarget === 'LOCAL_CALCULATOR') {
      setTerminalLogs(prev => [
        ...prev,
        { type: 'success', text: `Math arithmetic expression matched locally! Bypassing LLM inference.` },
        { type: 'success', text: `Local CPU execution response resolved in ${latency}ms: "${finalAnalysis.localResult}"` },
        { type: 'info', text: `Power Offset: 100% Carbon/Token savings recorded.` }
      ]);
      setTerminalResponse(`Math Result: ${finalAnalysis.localResult}`);
    }
    else if (rTarget === 'LOCAL_TEXT') {
      setTerminalLogs(prev => [
        ...prev,
        { type: 'success', text: `Local text utilities matched! Formatting locally on device.` },
        { type: 'success', text: `Local CPU result compiled: "${finalAnalysis.localResult}"` },
        { type: 'info', text: `Resolved in ${latency}ms with 100% token savings.` }
      ]);
      setTerminalResponse(`Text Utility Response: ${finalAnalysis.localResult}`);
    }
    else {
      // Need LLM Routing
      const isEco = rTarget === 'ECO_MODEL';
      const selectedModel = isEco ? 'google/gemini-2.5-flash' : 'anthropic/claude-3.5-sonnet';

      const runMockup = (isEcoMode: boolean) => {
        let mockAnswer = '';
        if (prompt.toLowerCase().includes('weather')) {
          mockAnswer = "According to simulated meteorological forecasts: Today will be mostly sunny with comfortable breezes, peaking at 74°F. Humidity: 42%.";
        } else if (prompt.toLowerCase().includes('code') || prompt.toLowerCase().includes('rust') || prompt.toLowerCase().includes('function')) {
          mockAnswer = `// Cleaned instruction compiled\nexport function searchBinaryTree<T>(node: TreeNode<T> | null, target: T): boolean {\n  if (!node) return false;\n  if (node.value === target) return true;\n  return target < node.value \n    ? searchBinaryTree(node.left, target) \n    : searchBinaryTree(node.right, target);\n}`;
        } else {
          mockAnswer = `[Inference Success] This is a mock prompt response generated by the selected model path (${isEcoMode ? 'Llama-3-8B Eco-Model' : 'Claude-3.5-Sonnet Pro-Model'
            }). Since you optimized the text before submitting, we saved ${origTokens - cleanTokens} input tokens.`;
        }

        setTerminalLogs(prev => [
          ...prev,
          { type: 'success', text: `Cloud inference complete. Response packets downloaded. Latency: ${latency}ms.` }
        ]);
        setTerminalResponse(mockAnswer);
      };

      if (apiKey.trim()) {
        setTerminalLogs(prev => [
          ...prev,
          { type: 'warn', text: `No local JS utility match. Launching OpenRouter cloud model routing...` },
          {
            type: 'info',
            text: `Channeling prompt to OpenRouter endpoint using model: ${selectedModel}`
          },
          { type: 'info', text: `Connecting to api.openrouter.ai and sending optimized prompt...` }
        ]);

        const startTime = performance.now();
        try {
          const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${apiKey.trim()}`,
              'HTTP-Referer': window.location.origin,
              'X-Title': 'PromptRouter Optimizer Gateway'
            },
            body: JSON.stringify({
              model: selectedModel,
              messages: [{ role: 'user', content: cleanPrompt }]
            })
          });

          if (!response.ok) {
            const errText = await response.text();
            throw new Error(`OpenRouter API failed with status ${response.status}: ${errText}`);
          }

          const data = await response.json();
          const answer = data.choices?.[0]?.message?.content || '[Empty Response]';
          const duration = Math.round(performance.now() - startTime);

          let usageText = '';
          if (data.usage) {
            usageText = ` | Prompt Tokens: ${data.usage.prompt_tokens}, Completion Tokens: ${data.usage.completion_tokens}`;
          }

          setTerminalLogs(prev => [
            ...prev,
            { type: 'success', text: `OpenRouter query resolved successfully in ${duration}ms${usageText}.` }
          ]);
          setTerminalResponse(answer);
        } catch (err: any) {
          setTerminalLogs(prev => [
            ...prev,
            { type: 'error', text: `OpenRouter call failed: ${err.message}. Falling back to mockup...` }
          ]);
          const duration = Math.round(performance.now() - startTime);
          await sleep(Math.max(100, 1000 - duration));
          runMockup(isEco);
        }
      } else {
        setTerminalLogs(prev => [
          ...prev,
          { type: 'info', text: `No OpenRouter API key detected. Running in Demo Simulation mode...` },
          { type: 'warn', text: `Launching simulated cloud model routing...` },
          {
            type: 'info',
            text: `Channeling prompt to ${isEco ? 'Eco-Model (Llama 8B / Flash)' : 'Pro-Model (Sonnet / Pro)'} based on intent complexity.`
          }
        ]);
        await sleep(1000);
        runMockup(isEco);
      }
    }

    // Update cumulative savings
    setCumulativeSavings(prev => {
      const savedTokens = Math.max(0, finalAnalysis.metrics.originalTokens - finalAnalysis.metrics.cleanedTokens);
      const savedCost = Math.max(0, finalAnalysis.metrics.estimatedCostRaw - finalAnalysis.metrics.estimatedCostCleaned);
      const savedPower = Math.max(0, finalAnalysis.metrics.estimatedPowerRaw - finalAnalysis.metrics.estimatedPowerCleaned);
      const savedCO2 = Math.max(0, finalAnalysis.metrics.co2Raw - finalAnalysis.metrics.co2Cleaned);

      return {
        tokens: prev.tokens + savedTokens,
        cost: prev.cost + savedCost,
        power: prev.power + savedPower,
        co2: prev.co2 + savedCO2,
        queries: prev.queries + 1
      };
    });

    setIsRunning(false);
  };

  const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  return (
    <div className="app-container">
      <header className="header">
        <div className="brand">
          <div className="brand-logo">
            <span>⚡ PromptRouter</span>
          </div>
          <span className="brand-badge">Pre-Enter Gateway</span>
        </div>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <div className="api-key-container">
            <input
              type="password"
              placeholder="OpenRouter API Key"
              value={apiKey}
              onChange={(e) => {
                setApiKey(e.target.value);
                localStorage.setItem('openrouter_api_key', e.target.value);
              }}
              className="api-key-input"
            />
          </div>
          <div className="system-status">
            <span className="status-dot"></span>
            <span>Gateway Active</span>
          </div>
        </div>
      </header>

      <div className="dashboard-grid">
        {/* Left Column: CLI & typing */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <PromptConsole
            value={prompt}
            onChange={handleInputChange}
            onExecute={handleExecute}
            suggestedRoute={analysis?.suggestedRoute || 'ECO_MODEL'}
            detectedIntent={analysis?.detectedIntent || 'Idle'}
            cleanedPrompt={analysis?.cleanedPrompt || ''}
            fluffWordsRemoved={analysis?.fluffWordsRemoved || []}
            isDebouncing={isDebouncing}
            disabled={isRunning}
          />

          <SimulatedTerminal
            logs={terminalLogs}
            response={terminalResponse}
            isRunning={isRunning}
            onClear={() => {
              setTerminalLogs([]);
              setTerminalResponse(null);
            }}
          />
        </div>

        {/* Right Column: Dashboards & Meters */}
        <div>
          <div className="view-tabs">
            <button
              className={`view-tab ${rightView === 'metrics' ? 'active' : ''}`}
              onClick={() => setRightView('metrics')}
            >
              📊 Metrics
            </button>
            <button
              className={`view-tab ${rightView === 'quadrant' ? 'active' : ''}`}
              onClick={() => setRightView('quadrant')}
            >
              🗺️ Industry Map
            </button>
          </div>

          {rightView === 'metrics' ? (
            <MetricsDashboard
              metrics={
                analysis?.metrics || {
                  originalTokens: 0,
                  cleanedTokens: 0,
                  tokenSavingsPercent: 0,
                  estimatedCostRaw: 0,
                  estimatedCostCleaned: 0,
                  costSavingsPercent: 0,
                  estimatedLatencyRaw: 2200,
                  estimatedLatencyCleaned: 2200,
                  estimatedPowerRaw: 0.4,
                  estimatedPowerCleaned: 0.4,
                  co2Raw: 180,
                  co2Cleaned: 180
                }
              }
              routingTarget={analysis?.suggestedRoute || 'ECO_MODEL'}
              cumulativeSavings={cumulativeSavings}
            />
          ) : (
            <CompetitiveQuadrant />
          )}
        </div>
      </div>
    </div>
  );
}
