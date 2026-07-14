# ⚡ PromptRouter

**Pre-inference prompt optimization gateway** — saves tokens, cost, and carbon before your prompt ever hits an LLM.

PromptRouter analyzes your prompt in real-time, strips conversational fluff, routes to the cheapest viable model (local CPU → eco model → pro model), and shows you exactly how much you're saving.

## 🚀 Quick Demo

```bash
git clone https://github.com/YOUR_USERNAME/prompt-router.git
cd prompt-router
npm install
npm run dev
```

Open **http://localhost:5173** and start typing prompts.

## ✨ Features

- **Real-time prompt analysis** — token count, fluff detection, intent classification as you type
- **Smart routing** — auto-routes to local CPU (math/text utils), eco model (simple queries), or pro model (complex reasoning)
- **Optimization metrics** — live dashboard showing token savings, cost reduction, power/CO₂ estimates
- **Simulated terminal** — watch the routing pipeline execute step-by-step
- **AI Industry Quadrant** — interactive competitive landscape map showing where PromptRouter fits in the AI ecosystem (click 🗺️ Industry Map tab)

## 🗺️ Competitive Positioning

PromptRouter sits in the **Lean Optimizers** quadrant — a Blue Ocean space focused on cost-efficient, local-first prompt optimization. Toggle the Industry Map view to explore the full landscape.

## Tech Stack

React · TypeScript · Vite

## License

MIT
