import { useState } from 'react';

// --- Data Model ---
interface CompanyDot {
    id: string;
    name: string;
    x: number; // 0-100 (left=efficient, right=premium)
    y: number; // 0-100 (bottom=narrow, top=general)
    description: string;
    isPromptRouter?: boolean;
}

interface QuadrantInfo {
    label: string;
    competitiveness: 'Saturated' | 'Competitive' | 'Emerging' | 'Blue Ocean';
    badgeColor: string;
    bgColor: string;
    emoji: string;
}

// Quadrant metadata
const QUADRANTS: Record<string, QuadrantInfo> = {
    topLeft: {
        label: 'Efficient Generalists',
        competitiveness: 'Emerging',
        badgeColor: '#eab308',
        bgColor: 'rgba(234, 179, 8, 0.04)',
        emoji: '🟡',
    },
    topRight: {
        label: 'Premium Frontier',
        competitiveness: 'Saturated',
        badgeColor: '#ef4444',
        bgColor: 'rgba(239, 68, 68, 0.04)',
        emoji: '🔴',
    },
    bottomLeft: {
        label: 'Lean Optimizers',
        competitiveness: 'Blue Ocean',
        badgeColor: '#10b981',
        bgColor: 'rgba(16, 185, 129, 0.04)',
        emoji: '🟢',
    },
    bottomRight: {
        label: 'Enterprise Platforms',
        competitiveness: 'Competitive',
        badgeColor: '#f97316',
        bgColor: 'rgba(249, 115, 22, 0.04)',
        emoji: '🟠',
    },
};

// AI industry players positioned in the quadrant space
const COMPANIES: CompanyDot[] = [
    // Top-Right: Premium Frontier (high cost, general intelligence)
    { id: 'openai', name: 'OpenAI GPT-4o', x: 78, y: 88, description: 'Leading frontier model — highest capability, premium pricing' },
    { id: 'anthropic', name: 'Claude 3.5 Sonnet', x: 72, y: 85, description: 'Safety-focused frontier model with strong reasoning' },
    { id: 'gemini', name: 'Gemini Ultra', x: 82, y: 82, description: "Google's flagship multimodal frontier model" },
    { id: 'cohere-cmd', name: 'Cohere Command R+', x: 65, y: 72, description: 'Enterprise RAG-optimized large language model' },

    // Top-Left: Efficient Generalists (low cost, general intelligence)
    { id: 'llama', name: 'Llama 3 70B', x: 28, y: 78, description: "Meta's open-source large model — free to deploy, strong capability" },
    { id: 'mistral', name: 'Mistral Large', x: 35, y: 75, description: 'European open-weight model with competitive performance' },
    { id: 'phi', name: 'Microsoft Phi-3', x: 18, y: 65, description: 'Small but mighty — punches above its weight class' },
    { id: 'qwen', name: 'Qwen 2.5', x: 25, y: 70, description: "Alibaba's open-source model with multilingual strength" },

    // Bottom-Right: Enterprise Platforms (high cost, narrow/specialized)
    { id: 'bedrock', name: 'AWS Bedrock', x: 80, y: 35, description: 'Managed model marketplace — enterprise integration layer' },
    { id: 'azure', name: 'Azure OpenAI', x: 85, y: 40, description: "Microsoft's enterprise wrapper around OpenAI models" },
    { id: 'vertex', name: 'Google Vertex AI', x: 75, y: 32, description: "Google Cloud's ML platform with model garden" },
    { id: 'databricks', name: 'Databricks DBRX', x: 68, y: 28, description: 'Enterprise data platform with LLM integration' },

    // Bottom-Left: Lean Optimizers (low cost, narrow/specialized)
    { id: 'promptrouter', name: 'PromptRouter', x: 20, y: 30, description: 'Pre-inference optimization — routes prompts to cheapest viable model, strips fluff, saves tokens', isPromptRouter: true },
    { id: 'vllm', name: 'vLLM', x: 15, y: 22, description: 'High-throughput open-source inference server' },
    { id: 'llamacpp', name: 'llama.cpp', x: 10, y: 18, description: 'Run LLMs on consumer hardware — local-first inference' },
    { id: 'semantic-cache', name: 'GPTCache', x: 30, y: 25, description: 'Semantic caching layer to avoid redundant LLM calls' },
    { id: 'martian', name: 'Martian Router', x: 38, y: 35, description: 'Model router that picks the best model per-query' },
];

// --- SVG Constants ---
const SVG_WIDTH = 560;
const SVG_HEIGHT = 480;
const PADDING = { top: 30, right: 30, bottom: 55, left: 55 };
const CHART_W = SVG_WIDTH - PADDING.left - PADDING.right;
const CHART_H = SVG_HEIGHT - PADDING.top - PADDING.bottom;

export function CompetitiveQuadrant() {
    const [hoveredDot, setHoveredDot] = useState<string | null>(null);

    // Map data coords (0-100) to SVG pixel coords
    const toSvgX = (x: number) => PADDING.left + (x / 100) * CHART_W;
    const toSvgY = (y: number) => PADDING.top + ((100 - y) / 100) * CHART_H; // invert Y

    const midX = toSvgX(50);
    const midY = toSvgY(50);

    return (
        <div className="glass-panel quadrant-container">
            <h3 className="panel-title">
                <span>🗺️ AI Industry Landscape</span>
                <span className="quadrant-subtitle">Competitive Quadrant</span>
            </h3>

            {/* SVG Chart */}
            <div className="quadrant-chart-wrapper">
                <svg
                    viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
                    className="quadrant-svg"
                    xmlns="http://www.w3.org/2000/svg"
                >
                    {/* Quadrant background regions */}
                    {/* Top-Left: Efficient Generalists */}
                    <rect x={PADDING.left} y={PADDING.top} width={CHART_W / 2} height={CHART_H / 2}
                        fill={QUADRANTS.topLeft.bgColor} />
                    {/* Top-Right: Premium Frontier */}
                    <rect x={midX} y={PADDING.top} width={CHART_W / 2} height={CHART_H / 2}
                        fill={QUADRANTS.topRight.bgColor} />
                    {/* Bottom-Left: Lean Optimizers */}
                    <rect x={PADDING.left} y={midY} width={CHART_W / 2} height={CHART_H / 2}
                        fill={QUADRANTS.bottomLeft.bgColor} />
                    {/* Bottom-Right: Enterprise Platforms */}
                    <rect x={midX} y={midY} width={CHART_W / 2} height={CHART_H / 2}
                        fill={QUADRANTS.bottomRight.bgColor} />

                    {/* Grid lines */}
                    <line x1={midX} y1={PADDING.top} x2={midX} y2={PADDING.top + CHART_H}
                        stroke="rgba(255,255,255,0.12)" strokeWidth="1" strokeDasharray="4 4" />
                    <line x1={PADDING.left} y1={midY} x2={PADDING.left + CHART_W} y2={midY}
                        stroke="rgba(255,255,255,0.12)" strokeWidth="1" strokeDasharray="4 4" />

                    {/* Outer border */}
                    <rect x={PADDING.left} y={PADDING.top} width={CHART_W} height={CHART_H}
                        fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="1" rx="4" />

                    {/* Quadrant Labels */}
                    <text x={PADDING.left + CHART_W * 0.25} y={PADDING.top + 22}
                        textAnchor="middle" className="quadrant-label" fill={QUADRANTS.topLeft.badgeColor}>
                        Efficient Generalists
                    </text>
                    <text x={PADDING.left + CHART_W * 0.75} y={PADDING.top + 22}
                        textAnchor="middle" className="quadrant-label" fill={QUADRANTS.topRight.badgeColor}>
                        Premium Frontier
                    </text>
                    <text x={PADDING.left + CHART_W * 0.25} y={PADDING.top + CHART_H - 10}
                        textAnchor="middle" className="quadrant-label" fill={QUADRANTS.bottomLeft.badgeColor}>
                        Lean Optimizers
                    </text>
                    <text x={PADDING.left + CHART_W * 0.75} y={PADDING.top + CHART_H - 10}
                        textAnchor="middle" className="quadrant-label" fill={QUADRANTS.bottomRight.badgeColor}>
                        Enterprise Platforms
                    </text>

                    {/* Axis labels */}
                    <text x={SVG_WIDTH / 2} y={SVG_HEIGHT - 8}
                        textAnchor="middle" className="quadrant-axis-label" fill="rgba(255,255,255,0.5)">
                        Cost Efficiency ← → Premium Power
                    </text>
                    <text x={14} y={SVG_HEIGHT / 2}
                        textAnchor="middle" className="quadrant-axis-label" fill="rgba(255,255,255,0.5)"
                        transform={`rotate(-90, 14, ${SVG_HEIGHT / 2})`}>
                        Narrow / Task-Specific ← → General Intelligence
                    </text>

                    {/* Company dots */}
                    {COMPANIES.map((company) => {
                        const cx = toSvgX(company.x);
                        const cy = toSvgY(company.y);
                        const isHovered = hoveredDot === company.id;
                        const isPromptRouter = company.isPromptRouter;

                        // Determine quadrant color
                        let dotColor = '#94a3b8';
                        if (company.x < 50 && company.y >= 50) dotColor = QUADRANTS.topLeft.badgeColor;
                        else if (company.x >= 50 && company.y >= 50) dotColor = QUADRANTS.topRight.badgeColor;
                        else if (company.x < 50 && company.y < 50) dotColor = QUADRANTS.bottomLeft.badgeColor;
                        else dotColor = QUADRANTS.bottomRight.badgeColor;

                        return (
                            <g key={company.id}
                                onMouseEnter={() => setHoveredDot(company.id)}
                                onMouseLeave={() => setHoveredDot(null)}
                                style={{ cursor: 'pointer' }}>

                                {/* Glow ring for PromptRouter */}
                                {isPromptRouter && (
                                    <>
                                        <circle cx={cx} cy={cy} r={16} fill="none"
                                            stroke="rgba(6, 182, 212, 0.3)" strokeWidth="2"
                                            className="promptrouter-pulse-ring" />
                                        <circle cx={cx} cy={cy} r={22} fill="none"
                                            stroke="rgba(6, 182, 212, 0.12)" strokeWidth="1"
                                            className="promptrouter-pulse-ring-outer" />
                                    </>
                                )}

                                {/* Dot */}
                                {isPromptRouter ? (
                                    // Diamond shape for PromptRouter
                                    <polygon
                                        points={`${cx},${cy - 10} ${cx + 10},${cy} ${cx},${cy + 10} ${cx - 10},${cy}`}
                                        fill={dotColor}
                                        stroke="rgba(255,255,255,0.3)"
                                        strokeWidth="1.5"
                                        filter={isHovered ? 'url(#glow)' : undefined}
                                        style={{
                                            transition: 'all 0.2s ease',
                                            transform: isHovered ? `scale(1.3)` : 'scale(1)',
                                            transformOrigin: `${cx}px ${cy}px`,
                                        }}
                                    />
                                ) : (
                                    <circle cx={cx} cy={cy}
                                        r={isHovered ? 7 : 5}
                                        fill={dotColor}
                                        fillOpacity={isHovered ? 1 : 0.8}
                                        stroke={isHovered ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.15)'}
                                        strokeWidth={isHovered ? 1.5 : 1}
                                        style={{ transition: 'all 0.2s ease' }}
                                    />
                                )}

                                {/* Label (always show for PromptRouter, on hover for others) */}
                                {(isPromptRouter || isHovered) && (
                                    <text
                                        x={cx}
                                        y={cy - (isPromptRouter ? 18 : 12)}
                                        textAnchor="middle"
                                        className={isPromptRouter ? 'dot-label dot-label-highlight' : 'dot-label'}
                                        fill={isPromptRouter ? '#06b6d4' : '#e2e8f0'}
                                    >
                                        {company.name}
                                    </text>
                                )}

                                {/* Tooltip on hover */}
                                {isHovered && (
                                    <g>
                                        <rect
                                            x={cx - 110}
                                            y={cy + 14}
                                            width={220}
                                            height={36}
                                            rx={6}
                                            fill="rgba(10, 11, 16, 0.95)"
                                            stroke="rgba(255,255,255,0.12)"
                                            strokeWidth="1"
                                        />
                                        <text x={cx} y={cy + 30}
                                            textAnchor="middle" className="dot-tooltip-name" fill="#e2e8f0">
                                            {company.name}
                                        </text>
                                        <text x={cx} y={cy + 42}
                                            textAnchor="middle" className="dot-tooltip-desc" fill="#94a3b8">
                                            {company.description.length > 50
                                                ? company.description.substring(0, 47) + '...'
                                                : company.description}
                                        </text>
                                    </g>
                                )}
                            </g>
                        );
                    })}

                    {/* SVG Filter for glow effect */}
                    <defs>
                        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
                            <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="blur" />
                            <feMerge>
                                <feMergeNode in="blur" />
                                <feMergeNode in="SourceGraphic" />
                            </feMerge>
                        </filter>
                    </defs>
                </svg>
            </div>

            {/* Legend + Competitiveness Ratings */}
            <div className="quadrant-legend">
                <div className="legend-section">
                    <span className="legend-title">Quadrant Competitiveness</span>
                    <div className="legend-items">
                        {Object.entries(QUADRANTS).map(([key, q]) => (
                            <div key={key} className="legend-item">
                                <span className="legend-badge" style={{
                                    background: `${q.badgeColor}22`,
                                    color: q.badgeColor,
                                    borderColor: `${q.badgeColor}44`,
                                }}>
                                    {q.emoji} {q.label}
                                </span>
                                <span className="legend-rating" style={{ color: q.badgeColor }}>
                                    {q.competitiveness}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
                <div className="legend-section legend-key">
                    <span className="legend-title">Key</span>
                    <div className="legend-key-items">
                        <span className="legend-key-item">
                            <svg width="16" height="16" viewBox="0 0 16 16">
                                <polygon points="8,2 14,8 8,14 2,8" fill="#06b6d4" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
                            </svg>
                            PromptRouter (You)
                        </span>
                        <span className="legend-key-item">
                            <svg width="12" height="12" viewBox="0 0 12 12">
                                <circle cx="6" cy="6" r="4" fill="#94a3b8" fillOpacity="0.8" />
                            </svg>
                            Industry Players
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}
