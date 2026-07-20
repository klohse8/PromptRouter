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

Open **http://localhost:5173** in your desktop browser, or connect via your mobile phone (see below).

## 🔑 API Configuration (Optional)

To connect PromptRouter to real LLM providers instead of running in Simulated Demo mode, you can configure your OpenRouter API key:

### Option 1: Environment Variables
1. Create a new file named `.env` in the `prompt-router/` root directory.
2. Define the variable with your key:
   ```env
   VITE_OPENROUTER_API_KEY=your_openrouter_api_key_here
   ```
3. Restart the Vite development server.

### Option 2: Live UI Header Input
Alternatively, you can paste your OpenRouter API key directly into the **OpenRouter API Key** password input field in the top header. Your key is stored securely in your browser's local storage (`localStorage`).

## 📱 Mobile & Local Network Testing


PromptRouter is configured to listen on all local network interfaces. To connect a mobile phone or tablet:

1. With the development server running, check the terminal output for the **Network** access URL.
2. If you need to manually find your local network IP:
   - **Windows:** Run `ipconfig` in CMD/PowerShell and look for `IPv4 Address` under your active network adapter.
   - **macOS/Linux:** Run `ifconfig` or `ip a` in Terminal and look for `inet`.
3. Check that your mobile device is connected to the **same Wi-Fi network** as your host computer.
4. Open your mobile browser and enter: `http://<YOUR_LOCAL_IP>:5173`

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
