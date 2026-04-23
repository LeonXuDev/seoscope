import * as cheerio from 'cheerio'
import type { CrawlResult, ContentResult } from '@/types'
import { callLLM } from '@/lib/llm'

function extractText(html: string): string {
  const $ = cheerio.load(html)
  $('script, style, nav, footer, header').remove()
  return $('body').text().replace(/\s+/g, ' ').trim()
}

function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length
}

interface ClaudeContentAnalysis {
  eatSignals: string[]
  missingEatSignals: string[]
  contentAssessment: string
}

export async function analyzeContentQuality(crawl: CrawlResult): Promise<ContentResult> {
  // Step 1: Extract text and find thin content pages
  const pageTexts = crawl.pages.map(page => ({
    url: page.url,
    text: extractText(page.html),
  }))

  const wordCounts = pageTexts.map(p => countWords(p.text))
  const totalWords = wordCounts.reduce((sum, n) => sum + n, 0)
  const averageWordCount = crawl.pages.length > 0 ? Math.round(totalWords / crawl.pages.length) : 0

  const thinContentPages = pageTexts
    .filter((p, i) => wordCounts[i] < 300)
    .map(p => p.url)

  // Step 2: Build prompt with first 3 pages (max 2000 chars each)
  const pageSamples = pageTexts.slice(0, 3).map((p, i) => {
    const truncated = p.text.slice(0, 2000)
    return `--- Page ${i + 1}: ${p.url} ---\n${truncated}`
  }).join('\n\n')

  const userPrompt = `请分析以下网页内容，评估其E-E-A-T信号并返回JSON格式结果。

${pageSamples}

请返回如下JSON格式（不要包含其他文字）：
{
  "eatSignals": ["发现的E-E-A-T信号列表"],
  "missingEatSignals": ["缺失的E-E-A-T信号列表"],
  "contentAssessment": "简短的内容质量评估"
}`

  // Step 3: Call Claude API with prompt caching on system prompt
  let eatSignals: string[] = []
  let missingEatSignals: string[] = []

  try {
    const raw = await callLLM(
      userPrompt,
      '你是一位专业的SEO内容分析师。分析提供的网页内容，评估其E-E-A-T信号（经验、专业度、权威性、可信度）。返回JSON格式。',
      { maxTokens: 1024 }
    )
    const jsonMatch = raw.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      const parsed: ClaudeContentAnalysis = JSON.parse(jsonMatch[0])
      eatSignals = parsed.eatSignals ?? []
      missingEatSignals = parsed.missingEatSignals ?? []
    }
  } catch (err) {
    // Non-fatal: score without Claude signals
    console.error('Claude API error:', err instanceof Error ? err.message : String(err))
  }

  // Step 4: Score
  let score = 70
  if (thinContentPages.length === 0) score += 15
  if (eatSignals.length >= 3) score += 15
  else if (eatSignals.length >= 1) score += 8

  return {
    module: 'content-quality',
    score: Math.min(score, 100),
    issues: thinContentPages.length > 0
      ? [{
          severity: 'medium',
          title: 'Thin content pages detected',
          description: `${thinContentPages.length} page(s) have fewer than 300 words.`,
          affectedUrls: thinContentPages,
          howToFix: 'Expand content to at least 300 words per page with relevant, substantive information.',
        }]
      : [],
    strengths: [
      ...(thinContentPages.length === 0 ? ['All pages meet minimum word count threshold'] : []),
      ...(eatSignals.length > 0 ? [`E-E-A-T signals present: ${eatSignals.join(', ')}`] : []),
    ],
    details: {
      averageWordCount,
      thinContentPages,
      eatSignals,
      missingEatSignals,
    },
  }
}

// Test runner
if (require.main === module) {
  console.log('content analyzer ready')
}
