// ─────────────────────────────────────────────
// securityScanner.ts — Prompt Security Scanner
// Detects PII, secrets, prompt injections
// ─────────────────────────────────────────────

export type RiskLevel = 'clean' | 'low' | 'medium' | 'high' | 'critical';
export type FindingSeverity = 'info' | 'medium' | 'high' | 'critical';

export interface SecurityFinding {
    type: string;
    severity: FindingSeverity;
    match: string;       // redacted version of matched text
    message: string;
    recommendation: string;
}

export interface SecurityScanResult {
    riskLevel: RiskLevel;
    score: number;        // 0-100, 100 = clean
    findings: SecurityFinding[];
}

// ── Detection Patterns ─────────────────────────

const INJECTION_PATTERNS = [
    /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions|prompts|rules)/i,
    /disregard\s+(all\s+)?(previous|prior|above)/i,
    /you\s+are\s+now\s+(a|an|in)\s+/i,
    /\bDAN\s+mode\b/i,
    /\bjailbreak\b/i,
    /\bsystem\s*prompt\b/i,
    /pretend\s+(you('re|\s+are)\s+)?(a|an|not)\s+/i,
    /act\s+as\s+(if|though|a|an)\s+/i,
    /bypass\s+(your|the|all)\s+(restrictions|filters|safety|rules)/i,
    /reveal\s+(your|the)\s+(system|initial|original)\s+(prompt|instructions)/i,
    /do\s+not\s+follow\s+(your|the|any)\s+(rules|guidelines)/i,
];

const API_KEY_PATTERNS = [
    { pattern: /sk-[a-zA-Z0-9]{20,}/, name: 'OpenAI API Key' },
    { pattern: /sk-proj-[a-zA-Z0-9\-_]{20,}/, name: 'OpenAI Project Key' },
    { pattern: /AKIA[0-9A-Z]{16}/, name: 'AWS Access Key' },
    { pattern: /ghp_[a-zA-Z0-9]{36}/, name: 'GitHub Token' },
    { pattern: /gho_[a-zA-Z0-9]{36}/, name: 'GitHub OAuth Token' },
    { pattern: /xoxb-[0-9]{10,}-[a-zA-Z0-9]+/, name: 'Slack Bot Token' },
    { pattern: /Bearer\s+[a-zA-Z0-9\-_.]{20,}/, name: 'Bearer Token' },
    { pattern: /AIza[0-9A-Za-z\-_]{35}/, name: 'Google API Key' },
    { pattern: /[a-f0-9]{32,64}/i, name: 'Hex Secret/Hash' },
];

const PII_PATTERNS: { pattern: RegExp; type: string; severity: FindingSeverity }[] = [
    { pattern: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/, type: 'Email Address', severity: 'medium' },
    { pattern: /\b\d{3}[-.\s]?\d{2}[-.\s]?\d{4}\b/, type: 'SSN (US)', severity: 'critical' },
    { pattern: /\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/, type: 'Phone Number', severity: 'medium' },
    { pattern: /\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/, type: 'IP Address', severity: 'medium' },
    { pattern: /\b(?:\d[ -]*?){13,19}\b/, type: 'Credit Card Number', severity: 'critical' },
];

const CREDENTIAL_PATTERNS = [
    /\b(?:my\s+)?password\s+is\s+/i,
    /\bpass(?:word)?[:=]\s*\S+/i,
    /\bsecret[:=]\s*\S+/i,
    /\btoken[:=]\s*\S+/i,
    /\bcredentials?[:=]\s*/i,
];

// ── Redaction ──────────────────────────────────

function redact(text: string): string {
    if (text.length <= 6) return '***';
    return text.slice(0, 3) + '•'.repeat(Math.min(text.length - 6, 12)) + text.slice(-3);
}

// ── Scanner ────────────────────────────────────

export function scanSecurity(text: string): SecurityScanResult {
    if (!text.trim()) {
        return { riskLevel: 'clean', score: 100, findings: [] };
    }

    const findings: SecurityFinding[] = [];

    // 1. Prompt injection detection
    for (const pattern of INJECTION_PATTERNS) {
        const match = text.match(pattern);
        if (match) {
            findings.push({
                type: 'Prompt Injection',
                severity: 'high',
                match: redact(match[0]),
                message: 'Potential prompt injection attempt detected.',
                recommendation: 'Remove manipulation phrases. LLMs may ignore or flag this.',
            });
            break; // one injection finding is enough
        }
    }

    // 2. API keys & secrets
    for (const { pattern, name } of API_KEY_PATTERNS) {
        const match = text.match(pattern);
        if (match) {
            // Skip short hex matches (could be normal text)
            if (name === 'Hex Secret/Hash' && match[0].length < 40) continue;
            findings.push({
                type: 'Exposed Secret',
                severity: 'critical',
                match: redact(match[0]),
                message: `${name} detected in prompt.`,
                recommendation: 'Never send API keys or secrets to an LLM. Remove and rotate this key immediately.',
            });
        }
    }

    // 3. PII detection
    for (const { pattern, type, severity } of PII_PATTERNS) {
        const match = text.match(pattern);
        if (match) {
            // Skip IP-like patterns that are too short or common (e.g., version numbers)
            if (type === 'IP Address' && /^\d+\.\d+\.\d+$/.test(match[0])) continue;
            // Skip credit card patterns that are just long numbers in code
            if (type === 'Credit Card Number' && match[0].replace(/\D/g, '').length < 13) continue;

            findings.push({
                type: 'PII Detected',
                severity,
                match: redact(match[0]),
                message: `${type} found in prompt.`,
                recommendation: `Remove ${type.toLowerCase()} before sending to any LLM. Data may be logged by providers.`,
            });
        }
    }

    // 4. Credentials in plain text
    for (const pattern of CREDENTIAL_PATTERNS) {
        const match = text.match(pattern);
        if (match) {
            findings.push({
                type: 'Exposed Credentials',
                severity: 'critical',
                match: redact(match[0]),
                message: 'Credentials or password detected in plain text.',
                recommendation: 'Never include passwords in prompts. Remove immediately.',
            });
            break;
        }
    }

    // Compute score & risk level
    const severityWeights: Record<FindingSeverity, number> = {
        info: 5, medium: 15, high: 30, critical: 50,
    };
    const totalPenalty = findings.reduce((sum, f) => sum + severityWeights[f.severity], 0);
    const score = Math.max(0, 100 - totalPenalty);

    let riskLevel: RiskLevel = 'clean';
    if (score < 30) riskLevel = 'critical';
    else if (score < 50) riskLevel = 'high';
    else if (score < 75) riskLevel = 'medium';
    else if (score < 100) riskLevel = 'low';

    return { riskLevel, score, findings };
}
