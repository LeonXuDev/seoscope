# Task: Build SEOScope Orchestrator + LLM Report Synthesizer

## Working Directory
/Users/leon/My-Project/seoscope

## Goal
Build two files:
1. `src/modules/orchestrator/index.ts` — fans out to all analyzers in parallel, collects results
2. `src/synthesizer/report.ts` — takes all analyzer results, calls Claude to generate Chinese markdown report

All analyzer modules already exist. All types are in `src/types/index.ts`.

---

## File 1: `src/modules/orchestrator/index.ts`

```ts
export async function runAudit(targetUrl: string): Promise<SeoReport>
```

**Logic:**
1. Generate `id = crypto.randomUUID()`
2. Call `crawl(targetUrl)` — wait for it to complete
3. Fan out to all 5 analyzers in parallel using `Promise.all`:
   ```ts
   const [tech, onPage, schema, content, links] = await Promise.all([
     analyzeTechHealth(crawlResult, targetUrl),
     analyzeOnPage(crawlResult),
     analyzeSchema(crawlResult),
     analyzeContentQuality(crawlResult),
     analyzeInternalLinks(crawlResult, targetUrl),
   ])
   ```
4. Calculate `overallScore = Math.round((tech.score + onPage.score + schema.score + content.score + links.score) / 5)`
5. Collect all issues, sort by severity (critical → high → medium → low)
6. Call `generateReport(targetUrl, allResults, overallScore)` from synthesizer
7. Return `SeoReport`

---

## File 2: `src/synthesizer/report.ts`

```ts
export async function generateReport(
  targetUrl: string,
  results: AnalyzerResult[],
  overallScore: number
): Promise<string>  // returns markdown string
```

**Logic:**
- Build a structured summary of all issues and scores
- Call Claude API with:
  - Model: `claude-sonnet-4-6`
  - Prompt caching on system prompt

**System prompt (cache it):**
```
你是一位专业的SEO顾问，专门帮助外贸独立站提升搜索排名。
请根据提供的诊断数据，生成一份专业、易读的中文SEO诊断报告。
报告风格：专业但通俗，每个问题都要说明为什么重要、怎么修复、预期效果。
```

**User prompt format:**
```
网站：{targetUrl}
综合评分：{overallScore}/100

诊断数据：
{JSON.stringify(allIssuesAndScores, null, 2)}

请生成完整的SEO诊断报告，包含以下章节：

# SEO诊断报告 — {targetUrl}
**综合评分：{overallScore}/100**  生成时间：{date}

## 📊 概览
（2-3句总结，说明网站SEO现状）

## 🚨 紧急问题（必须立刻修复）
（critical级别问题，每个问题：标题、影响、修复步骤1/2/3）

## ⚠️ 重要问题（本月内修复）
（high级别问题，同上格式）

## 💡 优化建议（有空就做）
（medium/low级别，简洁列表）

## ✅ 做得好的地方
（表扬已经做好的部分）

## 📋 下一步行动清单
（按优先级排列的具体待办事项，格式：- [ ] 任务）
```

**Return** the full markdown string.

---

## Acceptance Criteria
- Both files exist with correct exports
- `npx tsc --noEmit` passes
- Orchestrator correctly imports from all 5 analyzer modules and the synthesizer

## Notes  
- Use `@anthropic-ai/sdk` already installed
- Import types from `@/types`
- Do NOT install new packages
