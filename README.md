# ⚡ PromptRouter

**Pre-inference prompt optimization** — clean your prompts, save tokens, and get model recommendations before spending on a frontier LLM.

## What It Does

Paste or type any prompt into PromptRouter. In real-time, it will:

1. **Strip filler** — removes greetings, politeness fluff, hedge phrases, and conversational noise while preserving code blocks and technical phrasing
2. **Count tokens saved** — shows exactly how many tokens (and what percentage) you're saving
3. **Scan for security risks** — catches exposed API keys, credentials, PII, and prompt injections before bytes leave the browser
4. **Recommend a model** — routes to Local (safe recursive-descent math parser / text utils), Eco (simple queries), or Pro (complex reasoning)
5. **Compare cost & energy impact** — estimates token cost and CO₂/Wh savings across model tiers
6. **Give you the optimized prompt** — one-click copy, ready to paste into your LLM of choice

## 🚀 Try It

**Live:** [https://klohse8.github.io/PromptRouter/](https://klohse8.github.io/PromptRouter/)  
**Presentation Deck:** [https://klohse8.github.io/PromptRouter/slides.html](https://klohse8.github.io/PromptRouter/slides.html)

**Local:**
```bash
git clone https://github.com/klohse8/PromptRouter.git
cd PromptRouter
npm install
npm run dev
```

Open **http://localhost:5173/PromptRouter/** (and **/PromptRouter/slides.html** for the presentation deck) in your browser.

## How It Works

PromptRouter runs entirely in your browser — no backend, no API keys, no data sent anywhere.

- **Fluff detection** uses regex patterns to identify conversational filler (greetings, "please", "I was wondering if...", etc.)
- **Token estimation** uses a hybrid heuristic that adjusts for code vs prose content
- **Model routing** uses keyword matching and prompt complexity analysis to recommend the cheapest viable model
- **Cost comparison** uses current public pricing for popular models (Gemini Flash, Claude 3.5 Sonnet)

## Tech Stack

React · TypeScript · Vite

## License

MIT
