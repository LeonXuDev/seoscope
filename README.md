# SEOScope

An internal SEO audit and keyword research tool for B2B e-commerce teams, built with Next.js.

**中文介绍：** 为 B2B 外贸团队设计的 SEO 诊断 + 关键词研究工具，支持多 AI 模型，局域网部署即可团队共用。

---

## Features

- **SEO Audit** — Input any URL to get a full audit: tech health, on-page SEO, schema markup, content quality, internal links, and an overall score (0–100)
- **Keyword Research** — Enter a seed keyword to get Google Autocomplete suggestions + AI-powered B2B keyword analysis with topic ideas, article outlines, and difficulty ratings
- **Multi-provider AI** — Supports Anthropic, OpenAI, DeepSeek, Google Gemini, Grok, Qwen, AIHubMix, OpenRouter, SiliconFlow, Groq, and custom OpenAI-compatible endpoints
- **History** — All audits and keyword searches are saved locally in SQLite
- **LAN-ready** — No auth required, designed for internal team use on a local network

## Tech Stack

- **Next.js 14** (App Router, TypeScript)
- **Tailwind CSS**
- **Playwright** — headless crawler for JS-rendered pages
- **Cheerio** — HTML parsing
- **better-sqlite3** — local SQLite storage
- **Google PageSpeed Insights API** — Core Web Vitals (free)
- **Google Autocomplete API** — real search suggestions (free)
- **@anthropic-ai/sdk** + **openai SDK** — unified multi-provider LLM calls

## Getting Started

```bash
# Clone the repo
git clone https://github.com/LeonXuDev/seoscope.git
cd seoscope

# Install dependencies
npm install

# Install Playwright browser
npx playwright install chromium

# Start the dev server (port 3001)
npm run dev
```

Open [http://localhost:3001](http://localhost:3001) in your browser.

## Configuration

Go to **Settings** (gear icon) to configure your AI provider and API key. No `.env` file needed — everything is stored in the local SQLite database.

Supported providers:

| Provider | Notes |
|----------|-------|
| Anthropic (Claude) | Recommended |
| OpenAI (GPT) | |
| DeepSeek | Great for Chinese content |
| Google Gemini | High free quota |
| Grok (xAI) | |
| Qwen (Alibaba) | Best for Chinese |
| AIHubMix | Aggregator, one key for all |
| OpenRouter | Aggregator |
| SiliconFlow | Aggregator, China-accessible |
| Groq | Ultra-fast inference |
| Custom | Any OpenAI-compatible endpoint |

## Project Structure

```
src/
├── app/                  # Next.js pages and API routes
│   ├── page.tsx          # SEO audit home
│   ├── keywords/         # Keyword research
│   ├── results/          # Audit report viewer
│   └── settings/         # AI provider config
├── modules/              # SEO analysis modules
│   ├── crawler/          # Playwright-based crawler
│   ├── tech-health/      # HTTPS, robots, PageSpeed
│   ├── on-page/          # Title, meta, headings, alt text
│   ├── schema/           # JSON-LD structured data
│   ├── content-quality/  # Word count, E-E-A-T via LLM
│   └── internal-links/   # Link graph analysis
├── synthesizer/          # LLM report generation
├── lib/                  # LLM client, provider configs
└── db/                   # SQLite helpers
```

## License

MIT
