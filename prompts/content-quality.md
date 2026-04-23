# Task: Build SEOScope Content Quality Analyzer

## Working Directory
/Users/leon/My-Project/seoscope

## Goal
Build `src/modules/content-quality/index.ts` — uses Claude API to assess content quality of crawled pages.

## What to Build

```ts
export async function analyzeContentQuality(crawl: CrawlResult): Promise<ContentResult>
```

### Logic

1. **Extract text** from each page HTML using cheerio:
   - Remove `<script>`, `<style>`, `<nav>`, `<footer>`, `<header>` tags
   - Get remaining text, count words (split by whitespace)
   - thinContentPages = pages with < 300 words

2. **Build prompt for Claude** — send the first 3 pages' text (max 2000 chars each) and ask:
   - Is the content high quality and relevant?
   - What E-E-A-T signals are present? (author info, certifications, factory history, experience claims)
   - What E-E-A-T signals are missing?
   - What keyword themes are present?

3. **Call Claude API** using `@anthropic-ai/sdk`:
   ```ts
   import Anthropic from '@anthropic-ai/sdk'
   const client = new Anthropic() // reads ANTHROPIC_API_KEY from env
   ```
   Use model: `claude-sonnet-4-6`
   Use prompt caching: add `cache_control: { type: 'ephemeral' }` on the system prompt
   
   System prompt (cache this):
   ```
   你是一位专业的SEO内容分析师。分析提供的网页内容，评估其E-E-A-T信号（经验、专业度、权威性、可信度）。返回JSON格式。
   ```
   
   User prompt: include page texts, ask for JSON response with:
   ```json
   {
     "eatSignals": ["found signals list"],
     "missingEatSignals": ["missing signals list"],
     "contentAssessment": "brief assessment"
   }
   ```

4. **Score**:
   - Start 70
   - thinContentPages.length === 0: +15
   - eatSignals.length >= 3: +15
   - else if >= 1: +8

## Acceptance Criteria
- File exists with correct export
- Reads `ANTHROPIC_API_KEY` from `process.env`
- No TypeScript errors
- Has test runner at bottom (skip actual API call in test, just log "content analyzer ready")

## Notes
- ANTHROPIC_API_KEY will be set in .env.local
- Do NOT install new packages
- Import types from `@/types`
