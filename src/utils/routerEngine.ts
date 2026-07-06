// Prompt Router & Optimizer Utility Engine
// Handles real-time parsing, fluff stripping, typing dynamics, local utility matches, and cost/power estimations.

export interface OptimizationMetrics {
    originalTokens: number;
    cleanedTokens: number;
    tokenSavingsPercent: number;
    estimatedCostRaw: number; // in USD
    estimatedCostCleaned: number; // in USD
    costSavingsPercent: number;
    estimatedLatencyRaw: number; // in ms
    estimatedLatencyCleaned: number; // in ms
    estimatedPowerRaw: number; // in Wh (Watt-hours)
    estimatedPowerCleaned: number; // in Wh
    co2Raw: number; // in mg of CO2
    co2Cleaned: number; // in mg of CO2
}

export type RoutingTarget = 'LOCAL_CALCULATOR' | 'LOCAL_TEXT' | 'ECO_MODEL' | 'PRO_MODEL';

export interface ParseResult {
    rawPrompt: string;
    cleanedPrompt: string;
    isDebouncing: boolean;
    typingSpeedWPM: number;
    detectedIntent: string;
    suggestedRoute: RoutingTarget;
    fluffWordsRemoved: string[];
    localResult: string | null;
    metrics: OptimizationMetrics;
}

// Typing dynamics reference state tracker
export interface TypingState {
    lastKeystrokeTime: number;
    backstrokeCount: number;
    isEditingRetroactively: boolean;
    typingSpeeds: number[]; // stored speeds to average
    isPasting: boolean;
}

// Comprehensive list of conversational fluff to strip
// Careful to only strip conversational fillers, keeping tone directives
const FLUFF_PATTERNS = [
    /^(hello|hi|hey|greetings|good\s+morning|good\s+afternoon|good\s+evening)\b/gi,
    /\b(please|kindly|could\s+you\s+please|can\s+you\s+please|would\s+you\s+mind|dear\s+ai|assistant)\b/gi,
    /\b(write\s+a\s+prompt\s+for|can\s+you\s+write\s+a|help\s+me\s+with|i\s+want\s+you\s+to|i\s+need\s+your\s+help\s+to)\b/gi,
    /\b(tell\s+me\s+about|explain\s+to\s+me|i\s+was\s+wondering\s+if|do\s+you\s+know)\b/gi,
    /\b(thank\s+you\s+very\s+much|thanks\s+in\s+advance|thanks|appreciated)\b/gi,
    /[.!?]+$/g // Trailing punctuation
];

// Rough token estimator (4 characters = 1 token average)
export function estimateTokens(text: string): number {
    if (!text || text.trim() === '') return 0;
    return Math.max(1, Math.ceil(text.length / 4));
}

// Cleans conversational fluff from the input text
export function cleanFluff(text: string): { cleaned: string; removed: string[] } {
    let cleaned = text.trim();
    const removed: string[] = [];

    // Split into paragraphs to preserve structure
    const paragraphs = cleaned.split('\n');
    const cleanedParagraphs = paragraphs.map(para => {
        let temp = para;
        FLUFF_PATTERNS.forEach(pattern => {
            const matches = temp.match(pattern);
            if (matches) {
                matches.forEach(m => removed.push(m.trim()));
                temp = temp.replace(pattern, '').trim();
            }
        });
        // Strip double spaces created
        return temp.replace(/\s+/g, ' ');
    });

    cleaned = cleanedParagraphs.filter(p => p.length > 0).join('\n');

    // Guard: If we completed stripped everything, default back to original without fluff
    if (cleaned.length === 0 && text.trim().length > 0) {
        return { cleaned: text.trim(), removed: [] };
    }

    return { cleaned, removed: removed.filter(Boolean) };
}

// Checks if prompt is a pure mathematical calculation
export function testMathIntent(text: string): { isMath: boolean; expression: string } {
    const trimmed = text.trim();
    if (trimmed.length === 0) return { isMath: false, expression: '' };

    // Remove whitespace and common words to isolate expression
    let cleanExpr = trimmed.toLowerCase();

    // Strip starting phrases like "calculate", "what is", "evaluate"
    cleanExpr = cleanExpr.replace(/^(calculate|evaluate|what\s+is|solve|what's)\b/g, '').trim();

    // Allowed characters for safe local evaluation: digits, simple operators, parentheses, decimal point
    // Also common functions: sqrt, sin, cos, tan, log, pow, abs, pi, e
    const safeMathRegex = /^[\d\s+\-*/().,]|(sqrt|sin|cos|tan|log|pow|abs|pi|e)+$/i;

    // Test if it matches a typical math expression and does not contain general words
    // Reject long strings of text containing words that aren't math functions
    const words = cleanExpr.match(/[a-z]+/gi) || [];
    const mathFunctions = ['sqrt', 'sin', 'cos', 'tan', 'log', 'pow', 'abs', 'pi', 'e'];
    const hasNonMathWords = words.some(w => !mathFunctions.includes(w));

    const hasOperators = /[\d]+.*[\+\-\*\/]/.test(cleanExpr) || /^(sqrt|sin|cos|log|abs)\(.*\)$/.test(cleanExpr);

    if (!hasNonMathWords && hasOperators && cleanExpr.length > 0) {
        return { isMath: true, expression: cleanExpr };
    }

    return { isMath: false, expression: '' };
}

// Safely evaluates arithmetic expressions locally
export function evaluateMathLocal(expr: string): string | null {
    try {
        // Replace human math terms with JS math equivalents
        let jsExpr = expr
            .replace(/pi/gi, 'Math.PI')
            .replace(/e/gi, 'Math.E')
            .replace(/sqrt\(/gi, 'Math.sqrt(')
            .replace(/sin\(/gi, 'Math.sin(')
            .replace(/cos\(/gi, 'Math.cos(')
            .replace(/tan\(/gi, 'Math.tan(')
            .replace(/log\(/gi, 'Math.log(')
            .replace(/abs\(/gi, 'Math.abs(')
            .replace(/pow\(/gi, 'Math.pow(');

        // Sanitize string to lock down eval input
        // Only allow matching characters: numbers, spaces, operators (+ - * / . %), parentheses, and Math.*
        if (!/^[0-9+\-*/().\s%]|Math\.[a-zA-Z]+$/.test(jsExpr.replace(/Math\.[a-zA-Z]+/g, ''))) {
            return null;
        }

        // Evaluate
        // eslint-disable-next-line no-eval
        const result = new Function(`return (${jsExpr})`)();
        if (typeof result === 'number' && !isNaN(result) && isFinite(result)) {
            // Limit decimal places for display
            return Number(result.toFixed(6)).toString();
        }
        return null;
    } catch (e) {
        return null;
    }
}

// Checks if it is a local text formatting utility command
export interface TextUtilityResult {
    isUtil: boolean;
    type: string;
    result: string | null;
}

export function testTextUtilityIntent(text: string): TextUtilityResult {
    const trimmed = text.trim();

    // Match prefix: command followed by space/colon/quote
    // Formats:
    // - "char count of: hello world" or "char count: hello"
    // - "reverse: hello world"
    // - "to base64: hello"
    // - "uppercase: hello"

    const charCountRegex = /^(char\s+count|character\s+count)(?:\s+of)?(?:\s*:\s*|\s+)(.+)$/i;
    const wordCountRegex = /^word\s+count(?:\s+of)?(?:\s*:\s*|\s+)(.+)$/i;
    const reverseRegex = /^reverse(?:\s*:\s*|\s+)(.+)$/i;
    const base64Regex = /^(to\s+base64|base64|encode\s+base64)(?:\s*:\s*|\s+)(.+)$/i;
    const caseRegex = /^(uppercase|lowercase|to\s+uppercase|to\s+lowercase)(?:\s*:\s*|\s+)(.+)$/i;

    if (charCountRegex.test(trimmed)) {
        const match = trimmed.match(charCountRegex);
        const content = match?.[2] ? match[2].replace(/^["']|["']$/g, '') : '';
        return { isUtil: true, type: 'Character Count', result: content.length.toString() };
    }

    if (wordCountRegex.test(trimmed)) {
        const match = trimmed.match(wordCountRegex);
        const content = match?.[1] ? match[1].replace(/^["']|["']$/g, '') : '';
        const words = content.trim().split(/\s+/).filter(Boolean).length;
        return { isUtil: true, type: 'Word Count', result: words.toString() };
    }

    if (reverseRegex.test(trimmed)) {
        const match = trimmed.match(reverseRegex);
        const content = match?.[1] ? match[1].replace(/^["']|["']$/g, '') : '';
        const reversed = content.split('').reverse().join('');
        return { isUtil: true, type: 'Reverse Text', result: reversed };
    }

    if (base64Regex.test(trimmed)) {
        const match = trimmed.match(base64Regex);
        const content = match?.[2] ? match[2].replace(/^["']|["']$/g, '') : '';
        try {
            return { isUtil: true, type: 'Base64 Encoded', result: btoa(content) };
        } catch {
            return { isUtil: true, type: 'Base64 Encoded', result: 'Error: Cannot compile Base64' };
        }
    }

    if (caseRegex.test(trimmed)) {
        const match = trimmed.match(caseRegex);
        const cmd = match?.[1].toLowerCase() || '';
        const content = match?.[2] ? match[2].replace(/^["']|["']$/g, '') : '';
        const output = cmd.includes('up') ? content.toUpperCase() : content.toLowerCase();
        return { isUtil: true, type: cmd.includes('up') ? 'To Uppercase' : 'To Lowercase', result: output };
    }

    return { isUtil: false, type: '', result: null };
}

// Core routing and math modeling calculations
export function analyzePrompt(
    rawPrompt: string,
    isDebouncing: boolean = false,
    typingSpeedWPM: number = 0
): ParseResult {
    const trimmed = rawPrompt.trim();
    if (trimmed.length === 0) {
        return {
            rawPrompt,
            cleanedPrompt: '',
            isDebouncing,
            typingSpeedWPM,
            detectedIntent: 'Idle',
            suggestedRoute: 'ECO_MODEL',
            fluffWordsRemoved: [],
            localResult: null,
            metrics: createEmptyMetrics()
        };
    }

    // 1. Run Fluff Filter
    const { cleaned, removed } = cleanFluff(rawPrompt);

    // 2. Classify Intents
    let detectedIntent = 'General';
    let suggestedRoute: RoutingTarget = 'ECO_MODEL';
    let localResult: string | null = null;

    // Check Math
    const mathCheck = testMathIntent(cleaned);
    if (mathCheck.isMath) {
        detectedIntent = 'Mathematics (Arithmetic)';
        suggestedRoute = 'LOCAL_CALCULATOR';
        localResult = evaluateMathLocal(mathCheck.expression);
    } else {
        // Check Text Utilities
        const textUtilCheck = testTextUtilityIntent(rawPrompt); // Test raw prompt to hook the command prefixes
        if (textUtilCheck.isUtil) {
            detectedIntent = `Text Utility (${textUtilCheck.type})`;
            suggestedRoute = 'LOCAL_TEXT';
            localResult = textUtilCheck.result;
        } else {
            // Decide Eco vs Pro Routing
            // Pro indicators: Contains complexity signals, code snippets, explicit reasoning formatting
            const proKeywords = [
                'write a function', 'implement', 'algorithm', 'explain in depth',
                'architecture', 'debug this', 'compare contrast', 'critical analysis',
                'create a novel', 'design schema', 'optimize code'
            ];

            const containsProWord = proKeywords.some(word => cleaned.toLowerCase().includes(word));
            const isLargeParagraph = cleaned.split('\n').length > 2 || cleaned.length > 350;

            if (containsProWord || isLargeParagraph) {
                detectedIntent = 'Complex Cognitive Reasoning';
                suggestedRoute = 'PRO_MODEL';
            } else {
                detectedIntent = 'Eco Queries & Small Talk';
                suggestedRoute = 'ECO_MODEL';
            }
        }
    }

    // 3. Compute Metrics
    const originalTokens = estimateTokens(rawPrompt);
    const cleanedTokens = estimateTokens(cleaned);
    const tokenSavingsPercent = originalTokens > 0
        ? Math.round(((originalTokens - cleanedTokens) / originalTokens) * 100)
        : 0;

    // Estimations per model type
    // Input/Output Token pricing estimates:
    // PRO: $15.00 / M tokens (input), ECO: $0.15 / M tokens (input), LOCAL: $0
    let rawCostPerToken = 0;
    let routedCostPerToken = 0;

    let rawLatency = 2200; // Pro latency base
    let routedLatency = 2200;

    let rawPower = 0.4; // Wh
    let routedPower = 0.4;

    // Raw Prompt is always priced at "Pro Model" as baseline standard if sent unchecked
    rawCostPerToken = 15 / 1000000;

    switch (suggestedRoute) {
        case 'LOCAL_CALCULATOR':
        case 'LOCAL_TEXT':
            routedCostPerToken = 0;
            routedLatency = 1; // 1ms local CPU
            routedPower = 0.0001; // Watt-hours (local CPU 10 Watts for a fraction of a millisecond)
            break;
        case 'ECO_MODEL':
            routedCostPerToken = 0.15 / 1000000;
            routedLatency = 800; // 800ms Eco LLM
            routedPower = 0.04;
            break;
        case 'PRO_MODEL':
            routedCostPerToken = 15 / 1000000;
            routedLatency = 2200; // Pro LLM
            routedPower = 0.4;
            break;
    }

    // Assume average output generates 150 tokens for estimation if sent to LLMs, or 0 if local
    const simulatedOutputTokens = (suggestedRoute === 'LOCAL_CALCULATOR' || suggestedRoute === 'LOCAL_TEXT') ? 0 : 150;
    const rawOutputTokens = 150;

    // Let's assume output Pro tokens are $30/M, Eco are $0.60/M
    const rawCost = (originalTokens * (15 / 1000000)) + (rawOutputTokens * (30 / 1000000));
    const routedCost = (suggestedRoute === 'PRO_MODEL')
        ? (cleanedTokens * (15 / 1000000)) + (simulatedOutputTokens * (30 / 1000000))
        : (suggestedRoute === 'ECO_MODEL')
            ? (cleanedTokens * (0.15 / 1000000)) + (simulatedOutputTokens * (0.60 / 1000000))
            : 0;

    const costSavingsPercent = rawCost > 0
        ? Math.round(((rawCost - routedCost) / rawCost) * 100)
        : 0;

    // CO2 (mg) approximation: ~450mg CO2 per Watt-hour
    const co2Raw = Math.round(rawPower * 450);
    const co2Cleaned = Math.round(routedPower * 450);

    const metrics: OptimizationMetrics = {
        originalTokens,
        cleanedTokens,
        tokenSavingsPercent,
        estimatedCostRaw: rawCost,
        estimatedCostCleaned: routedCost,
        costSavingsPercent,
        estimatedLatencyRaw: rawLatency,
        estimatedLatencyCleaned: routedLatency,
        estimatedPowerRaw: rawPower,
        estimatedPowerCleaned: routedPower,
        co2Raw,
        co2Cleaned
    };

    return {
        rawPrompt,
        cleanedPrompt: (suggestedRoute === 'LOCAL_CALCULATOR' || suggestedRoute === 'LOCAL_TEXT') ? trimmed : cleaned,
        isDebouncing,
        typingSpeedWPM,
        detectedIntent,
        suggestedRoute,
        fluffWordsRemoved: (suggestedRoute === 'LOCAL_CALCULATOR' || suggestedRoute === 'LOCAL_TEXT') ? [] : removed,
        localResult,
        metrics
    };
}

function createEmptyMetrics(): OptimizationMetrics {
    return {
        originalTokens: 0,
        cleanedTokens: 0,
        tokenSavingsPercent: 0,
        estimatedCostRaw: 0,
        estimatedCostCleaned: 0,
        costSavingsPercent: 0,
        estimatedLatencyRaw: 0,
        estimatedLatencyCleaned: 0,
        estimatedPowerRaw: 0,
        estimatedPowerCleaned: 0,
        co2Raw: 0,
        co2Cleaned: 0
    };
}
