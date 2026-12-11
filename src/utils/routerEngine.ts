// ─────────────────────────────────────────────
// routerEngine.ts — PromptRouter Core Analysis Engine
// Pure utility module. No React, no side effects.
// ─────────────────────────────────────────────

// ── Types ──────────────────────────────────────

export type RoutingTarget = 'LOCAL_CALCULATOR' | 'LOCAL_TEXT' | 'ECO_MODEL' | 'PRO_MODEL';

export interface CostTier {
    tier: RoutingTarget;
    label: string;
    model: string;
    inputCostPerM: number;   // $ per 1M input tokens
    outputCostPerM: number;  // $ per 1M output tokens
    estimatedCost: number;   // $ for this prompt
    recommended: boolean;
}

export interface EnvironmentalImpact {
    rawPowerWh: number;      // Wh if sent to Pro model unoptimized
    routedPowerWh: number;   // Wh for the recommended route
    powerSavedWh: number;
    rawCo2Mg: number;        // mg CO2 for Pro model baseline
    routedCo2Mg: number;     // mg CO2 for recommended route
    co2SavedMg: number;
    co2SavedPercent: number;
    equivalentMeters: number; // meters of driving saved (CO2 equivalent)
}

export interface AnalysisResult {
    rawPrompt: string;
    cleanedPrompt: string;
    detectedIntent: string;
    suggestedRoute: RoutingTarget;
    fluffWordsRemoved: string[];
    localResult: string | null;
    originalTokens: number;
    cleanedTokens: number;
    tokensSaved: number;
    tokenSavingsPercent: number;
    costComparison: CostTier[];
    routingReason: string;
    environmental: EnvironmentalImpact;
}

export interface TextUtilityResult {
    isUtil: boolean;
    type: string;
    result: string;
}

// ── Constants ──────────────────────────────────




// Conversational filler patterns — things that add tokens but no meaning for LLMs.
// Guarded against breaking compound/hyphenated technical terms (e.g. "well-structured", "hi-res")
// and meaningful prose words (e.g. "like quicksort", "so that it scales").
const FLUFF_PATTERNS: { pattern: RegExp; label: string }[] = [
    { pattern: /(?<![-\w])(?:hey|hi|hello|howdy|greetings)(?:\s+there)?(?![-\w])[!,.]*\s*/gi, label: 'greeting' },
    { pattern: /(?<![-\w])(?:I was wondering if you could|I would really appreciate it if you could|I would appreciate it if you could|I would like you to|(?:can|could) you (?:please )?help me(?: (?:with|to))?|I need help(?: (?:with|to))?|I want you to)(?![-\w])\s*/gi, label: 'preamble' },
    { pattern: /(?<![-\w])(?:please|kindly|if you (?:could|would|don't mind))(?![-\w])[,.]*\s*/gi, label: 'politeness' },
    { pattern: /(?:^|(?<=[.!?]\s+))(?:well|so),\s+/gi, label: 'discourse-marker' },
    { pattern: /(?<![-\w])(?:um+|uh+|hmm+|you know|basically|actually|honestly|literally)(?![-\w]),?\s*/gi, label: 'filler' },
    { pattern: /(?<![-\w])(?:thanks(?: so much| a lot)?(?: in advance)?|thank you(?: so much)?(?: in advance)?|thx|cheers|much appreciated)(?![-\w])[.!,]*\s*/gi, label: 'gratitude' },
    { pattern: /(?<![-\w])(?:does that make sense|if that makes sense|you know what I mean)(?![-\w])[?.!]*\s*/gi, label: 'hedge' },
];

// Keywords that indicate complex reasoning → Pro model
const PRO_KEYWORDS = [
    'write a function', 'implement', 'algorithm', 'refactor',
    'debug', 'architecture', 'design pattern', 'analyze',
    'compare and contrast', 'explain in detail', 'step by step',
    'code review', 'optimize', 'security', 'vulnerability',
];

// ── Token Estimation ───────────────────────────

/**
 * Estimates token count using a hybrid heuristic:
 * - English prose: ~1.3 tokens per word (GPT-family average)
 * - Code: ~2.0 tokens per word (more symbols, short tokens)
 * - Blended based on detected content type
 */
export function estimateTokens(text: string): number {
    if (!text.trim()) return 0;

    const words = text.trim().split(/\s+/).length;
    const chars = text.length;

    // Heuristic: if text has many non-alpha chars, likely code-heavy
    const nonAlphaRatio = (text.replace(/[a-zA-Z\s]/g, '').length) / chars;
    const isCodeHeavy = nonAlphaRatio > 0.15;

    const tokensPerWord = isCodeHeavy ? 2.0 : 1.3;
    return Math.max(1, Math.ceil(words * tokensPerWord));
}

// ── Fluff Cleaning ─────────────────────────────

/**
 * Strips conversational filler from a prompt while preserving fenced/inline code blocks.
 * Returns the cleaned text and a list of removed words/phrases.
 */
export function cleanFluff(text: string): { cleaned: string; removed: string[] } {
    const removed: string[] = [];

    // Protect fenced code blocks and inline code spans from regex stripping
    const codePlaceholders: string[] = [];
    let cleaned = text.replace(/```[\s\S]*?```|`[^`\n]+`/g, (match) => {
        const idx = codePlaceholders.length;
        codePlaceholders.push(match);
        return `__PR_CODE_${idx}__`;
    });

    for (const { pattern } of FLUFF_PATTERNS) {
        // Reset lastIndex for global regexes
        pattern.lastIndex = 0;
        const matches = cleaned.match(pattern);
        if (matches) {
            for (const m of matches) {
                const trimmed = m.trim().replace(/[,.\s!?]+$/, '');
                if (trimmed && !removed.includes(trimmed.toLowerCase())) {
                    removed.push(trimmed.toLowerCase());
                }
            }
        }
        cleaned = cleaned.replace(pattern, '');
    }

    // Restore preserved code spans
    cleaned = cleaned.replace(/__PR_CODE_(\d+)__/g, (_, i) => codePlaceholders[Number(i)] ?? '');

    // Clean up leftover whitespace and punctuation artifacts
    cleaned = cleaned.replace(/[ \t]{2,}/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
    cleaned = cleaned.replace(/^[,.\s!?]+/, '').replace(/,\s*$/, '').trim();

    // Re-capitalize leading letter if stripping a prefix left lowercase start
    if (cleaned.length > 0 && /^[a-z]/.test(cleaned) && /^[A-Z]/.test(text.trim())) {
        cleaned = cleaned[0].toUpperCase() + cleaned.slice(1);
    }

    return { cleaned, removed };
}

// ── Local Intent Detection ─────────────────────

/**
 * Detects if a prompt is a simple math expression that can be evaluated locally.
 */
export function testMathIntent(text: string): { isMath: boolean; expression: string } {
    const trimmed = text.trim();
    if (trimmed.length === 0 || trimmed.length > 200) {
        return { isMath: false, expression: '' };
    }

    let cleanExpr = trimmed.toLowerCase();
    cleanExpr = cleanExpr
        .replace(/^(?:calculate|evaluate|compute|what\s+is|solve|what's)\b\s*/i, '')
        .replace(/[?!=\s]+$/, '')
        .trim();

    const words = cleanExpr.match(/[a-z]+/gi) || [];
    const mathFunctions = ['sqrt', 'sin', 'cos', 'tan', 'log', 'pow', 'abs', 'pi', 'e'];
    const hasNonMathWords = words.some(w => !mathFunctions.includes(w));
    const hasOperand = /\d|\b(?:pi|e)\b/.test(cleanExpr);
    const hasOperators =
        /[+\-*/%^]/.test(cleanExpr) ||
        /\b(?:sqrt|sin|cos|tan|log|abs|pow)\s*\(.*\)/.test(cleanExpr);

    if (!hasNonMathWords && hasOperand && hasOperators && cleanExpr.length > 0) {
        return { isMath: true, expression: cleanExpr };
    }

    return { isMath: false, expression: '' };
}

/**
 * Safely evaluates a math expression using a recursive descent parser.
 * No eval(), no new Function() — pure parsing only.
 */
export function evaluateMathLocal(expr: string): string | null {
    try {
        const result = parseMathExpr(expr.trim());
        if (result !== null && isFinite(result)) {
            return String(Math.round(result * 1e10) / 1e10);
        }
        return null;
    } catch {
        return null;
    }
}

// ── Safe Math Parser ───────────────────────────
// Recursive descent: expr → term → factor → atom

function parseMathExpr(input: string): number | null {
    let pos = 0;

    function peek(): string { return input[pos] || ''; }
    function advance(): string { return input[pos++] || ''; }
    function skipWs(): void { while (pos < input.length && input[pos] === ' ') pos++; }

    function parseExpr(): number {
        let left = parseTerm();
        skipWs();
        while (peek() === '+' || peek() === '-') {
            const op = advance();
            left = op === '+' ? left + parseTerm() : left - parseTerm();
            skipWs();
        }
        return left;
    }

    function parseTerm(): number {
        let left = parseFactor();
        skipWs();
        while (peek() === '*' || peek() === '/' || peek() === '%') {
            const op = advance();
            const right = parseFactor();
            if (op === '*') left *= right;
            else if (op === '/') left /= right;
            else left %= right;
            skipWs();
        }
        return left;
    }

    function parseFactor(): number {
        skipWs();
        // Unary minus / plus
        if (peek() === '-') { advance(); return -parseFactor(); }
        if (peek() === '+') { advance(); return parseFactor(); }
        return parsePower();
    }

    function parsePower(): number {
        const base = parseAtom();
        skipWs();
        if (peek() === '^') {
            advance();
            return Math.pow(base, parseFactor());
        }
        return base;
    }

    function parseAtom(): number {
        skipWs();

        // Parenthesized expression
        if (peek() === '(') {
            advance();
            const val = parseExpr();
            skipWs();
            if (peek() !== ')') return NaN;
            advance();
            return val;
        }

        // Named function or constant
        const fnMatch = input.slice(pos).match(/^([a-z]+)/i);
        if (fnMatch) {
            const name = fnMatch[1].toLowerCase();
            pos += name.length;
            skipWs();

            // Constants
            if (name === 'pi') return Math.PI;
            if (name === 'e' && peek() !== '(') return Math.E;

            // Functions requiring parenthesized argument(s)
            if (peek() === '(') {
                advance();
                const arg = parseExpr();
                skipWs();

                if (name === 'pow') {
                    if (peek() !== ',') return NaN;
                    advance();
                    const arg2 = parseExpr();
                    skipWs();
                    if (peek() !== ')') return NaN;
                    advance();
                    return Math.pow(arg, arg2);
                }

                if (peek() !== ')') return NaN;
                advance();

                const fns: Record<string, (n: number) => number> = {
                    sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos,
                    tan: Math.tan, log: Math.log, abs: Math.abs,
                };
                if (fns[name]) return fns[name](arg);
            }
            return NaN;
        }

        // Number literal
        let numStr = '';
        while (pos < input.length && (/[0-9.]/.test(peek()))) {
            numStr += advance();
        }
        if (numStr) return parseFloat(numStr);

        return NaN;
    }

    const result = parseExpr();
    skipWs();
    // Ensure we consumed the entire input
    if (pos < input.length) return null;
    return result;
}

/**
 * Detects if a prompt is a text utility command (word count, reverse, etc.)
 */
export function testTextUtilityIntent(text: string): TextUtilityResult {
    const trimmed = text.trim();
    const lower = trimmed.toLowerCase();

    if (/^(count\s+characters?\s+(in|of|for)\s+)/.test(lower)) {
        const target = trimmed.replace(/^count\s+characters?\s+(in|of|for)\s+/i, '');
        return { isUtil: true, type: 'char_count', result: `${target.length} characters` };
    }
    if (/^(count\s+words?\s+(in|of|for)\s+|word\s+count\s+(of|for)\s+)/.test(lower)) {
        const target = trimmed.replace(/^(count\s+words?\s+(in|of|for)\s+|word\s+count\s+(of|for)\s+)/i, '');
        const count = target.trim().split(/\s+/).filter(Boolean).length;
        return { isUtil: true, type: 'word_count', result: `${count} words` };
    }
    if (/^reverse\s+/i.test(lower)) {
        const target = trimmed.replace(/^reverse\s+/i, '');
        return { isUtil: true, type: 'reverse', result: target.split('').reverse().join('') };
    }
    if (/^(base64\s+encode|encode\s+base64)\s+/i.test(lower)) {
        const target = trimmed.replace(/^(base64\s+encode|encode\s+base64)\s+/i, '');
        const bytes = new TextEncoder().encode(target);
        const binary = Array.from(bytes, (b) => String.fromCharCode(b)).join('');
        return { isUtil: true, type: 'base64', result: btoa(binary) };
    }
    if (/^(uppercase|to\s+upper(case)?)\s+/i.test(lower)) {
        const target = trimmed.replace(/^(uppercase|to\s+upper(case)?)\s+/i, '');
        return { isUtil: true, type: 'uppercase', result: target.toUpperCase() };
    }
    if (/^(lowercase|to\s+lower(case)?)\s+/i.test(lower)) {
        const target = trimmed.replace(/^(lowercase|to\s+lower(case)?)\s+/i, '');
        return { isUtil: true, type: 'lowercase', result: target.toLowerCase() };
    }

    return { isUtil: false, type: '', result: '' };
}

// ── Cost Comparison ────────────────────────────

/**
 * Generates a cost comparison across all model tiers for a given token count.
 * Assumes ~150 output tokens for LLM routes.
 */
export function getCostComparison(inputTokens: number, recommended: RoutingTarget): CostTier[] {
    const outputTokens = 150; // reasonable estimate for a typical response

    return [
        {
            tier: 'LOCAL_CALCULATOR' as RoutingTarget,
            label: 'Local',
            model: 'Browser (Math/Text)',
            inputCostPerM: 0,
            outputCostPerM: 0,
            estimatedCost: 0,
            recommended: recommended === 'LOCAL_CALCULATOR' || recommended === 'LOCAL_TEXT',
        },
        {
            tier: 'ECO_MODEL' as RoutingTarget,
            label: 'Eco',
            model: 'Gemini 2.5 Flash',
            inputCostPerM: 0.15,
            outputCostPerM: 0.60,
            estimatedCost: (inputTokens * 0.15 / 1_000_000) + (outputTokens * 0.60 / 1_000_000),
            recommended: recommended === 'ECO_MODEL',
        },
        {
            tier: 'PRO_MODEL' as RoutingTarget,
            label: 'Pro',
            model: 'Claude 3.5 Sonnet',
            inputCostPerM: 3.00,
            outputCostPerM: 15.00,
            estimatedCost: (inputTokens * 3.00 / 1_000_000) + (outputTokens * 15.00 / 1_000_000),
            recommended: recommended === 'PRO_MODEL',
        },
    ];
}

// ── Main Analysis Pipeline ─────────────────────

/**
 * Analyzes a raw prompt and returns optimization metrics,
 * routing recommendation, and cost comparison.
 */
export function analyzePrompt(rawPrompt: string): AnalysisResult {
    const emptyEnv: EnvironmentalImpact = {
        rawPowerWh: 0, routedPowerWh: 0, powerSavedWh: 0,
        rawCo2Mg: 0, routedCo2Mg: 0, co2SavedMg: 0, co2SavedPercent: 0,
        equivalentMeters: 0,
    };
    const empty: AnalysisResult = {
        rawPrompt: '',
        cleanedPrompt: '',
        detectedIntent: '',
        suggestedRoute: 'ECO_MODEL',
        fluffWordsRemoved: [],
        localResult: null,
        originalTokens: 0,
        cleanedTokens: 0,
        tokensSaved: 0,
        tokenSavingsPercent: 0,
        costComparison: [],
        routingReason: '',
        environmental: emptyEnv,
    };

    if (!rawPrompt.trim()) return empty;

    // 1. Clean fluff
    const { cleaned, removed } = cleanFluff(rawPrompt);

    // 2. Check for local math intent (only short-circuit if parser succeeds)
    const mathCheck = testMathIntent(cleaned);
    if (mathCheck.isMath) {
        const result = evaluateMathLocal(mathCheck.expression);
        if (result !== null) {
            const originalTokens = estimateTokens(rawPrompt);
            return {
                rawPrompt,
                cleanedPrompt: cleaned,
                detectedIntent: 'Math Calculation',
                suggestedRoute: 'LOCAL_CALCULATOR',
                fluffWordsRemoved: removed,
                localResult: result,
                originalTokens,
                cleanedTokens: 0,
                tokensSaved: originalTokens,
                tokenSavingsPercent: 100,
                costComparison: getCostComparison(originalTokens, 'LOCAL_CALCULATOR'),
                routingReason: 'Simple arithmetic — solved instantly in your browser, no LLM needed.',
                environmental: computeEnvironmental('LOCAL_CALCULATOR'),
            };
        }
    }

    // 3. Check for text utility intent (use raw prompt to preserve command prefixes)
    const textCheck = testTextUtilityIntent(rawPrompt);
    if (textCheck.isUtil) {
        const originalTokens = estimateTokens(rawPrompt);
        return {
            rawPrompt,
            cleanedPrompt: rawPrompt.trim(),
            detectedIntent: `Text Utility: ${textCheck.type.replace('_', ' ')}`,
            suggestedRoute: 'LOCAL_TEXT',
            fluffWordsRemoved: [],
            localResult: textCheck.result,
            originalTokens,
            cleanedTokens: 0,
            tokensSaved: originalTokens,
            tokenSavingsPercent: 100,
            costComparison: getCostComparison(originalTokens, 'LOCAL_TEXT'),
            routingReason: 'Text utility — handled locally in your browser, no LLM needed.',
            environmental: computeEnvironmental('LOCAL_TEXT'),
        };
    }

    // 4. Determine LLM routing: eco vs pro
    const lowerCleaned = cleaned.toLowerCase();
    const isComplex = PRO_KEYWORDS.some(kw => lowerCleaned.includes(kw));
    const isLong = cleaned.split('\n').length > 2 || cleaned.length > 350;
    const suggestedRoute: RoutingTarget = (isComplex || isLong) ? 'PRO_MODEL' : 'ECO_MODEL';

    // 5. Determine intent description
    let detectedIntent = 'General Query';
    if (isComplex) {
        const matched = PRO_KEYWORDS.find(kw => lowerCleaned.includes(kw));
        detectedIntent = `Complex: ${matched}`;
    } else if (isLong) {
        detectedIntent = 'Extended Query';
    }

    // 6. Compute token metrics (clamp so code-ratio shifts never report negative savings)
    const originalTokens = estimateTokens(rawPrompt);
    const cleanedTokens = Math.min(originalTokens, estimateTokens(cleaned));
    const tokensSaved = Math.max(0, originalTokens - cleanedTokens);
    const tokenSavingsPercent = originalTokens > 0
        ? Math.round((tokensSaved / originalTokens) * 100)
        : 0;

    // 7. Routing reason
    const routingReason = suggestedRoute === 'PRO_MODEL'
        ? 'Complex reasoning detected — a frontier model will give the best results.'
        : 'Straightforward query — an eco model handles this well at a fraction of the cost.';

    return {
        rawPrompt,
        cleanedPrompt: cleaned,
        detectedIntent,
        suggestedRoute,
        fluffWordsRemoved: removed,
        localResult: null,
        originalTokens,
        cleanedTokens,
        tokensSaved,
        tokenSavingsPercent,
        costComparison: getCostComparison(cleanedTokens, suggestedRoute),
        routingReason,
        environmental: computeEnvironmental(suggestedRoute),
    };
}

// ── Environmental Impact ───────────────────────

/**
 * Computes environmental impact estimates.
 * Baseline: Pro model query (~0.4 Wh per inference).
 * CO2 factor: 450 g CO2 per kWh = 450 mg CO2 per Wh (global grid average).
 * Car driving: ~150 g CO2 per km = 150 mg CO2 per meter.
 */
function computeEnvironmental(route: RoutingTarget): EnvironmentalImpact {
    // Power consumption per inference (Wh)
    const POWER: Record<RoutingTarget, number> = {
        LOCAL_CALCULATOR: 0.0001,
        LOCAL_TEXT: 0.0001,
        ECO_MODEL: 0.04,
        PRO_MODEL: 0.4,
    };

    const CO2_MG_PER_WH = 450;           // 450 mg CO2 per Wh (= 450g per kWh)
    const CO2_MG_PER_METER_DRIVING = 150; // 150 mg CO2 per meter (= 150g per km)

    const rawPowerWh = POWER.PRO_MODEL; // baseline: unoptimized = Pro
    const routedPowerWh = POWER[route];
    const powerSavedWh = rawPowerWh - routedPowerWh;

    const rawCo2Mg = rawPowerWh * CO2_MG_PER_WH;
    const routedCo2Mg = routedPowerWh * CO2_MG_PER_WH;
    const co2SavedMg = rawCo2Mg - routedCo2Mg;
    const co2SavedPercent = rawCo2Mg > 0 ? Math.round((co2SavedMg / rawCo2Mg) * 100) : 0;

    // How many meters of driving does the saved CO2 equate to?
    const equivalentMeters = co2SavedMg > 0 ? Math.round((co2SavedMg / CO2_MG_PER_METER_DRIVING) * 10) / 10 : 0;

    return {
        rawPowerWh,
        routedPowerWh,
        powerSavedWh,
        rawCo2Mg,
        routedCo2Mg,
        co2SavedMg,
        co2SavedPercent,
        equivalentMeters,
    };
}
