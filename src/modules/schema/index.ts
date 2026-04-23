import * as cheerio from 'cheerio'
import type { CrawlResult, SchemaResult, Issue } from '@/types'

const RECOMMENDED_TYPES = ['Organization', 'Product', 'BreadcrumbList', 'FAQPage', 'WebSite']

function extractTypes(json: unknown): string[] {
  if (!json || typeof json !== 'object') return []
  const types: string[] = []
  if (Array.isArray(json)) {
    for (const item of json) {
      types.push(...extractTypes(item))
    }
    return types
  }
  const obj = json as Record<string, unknown>
  const t = obj['@type']
  if (typeof t === 'string') types.push(t)
  else if (Array.isArray(t)) types.push(...t.filter((x): x is string => typeof x === 'string'))
  // Recurse into @graph
  if (Array.isArray(obj['@graph'])) {
    for (const node of obj['@graph']) {
      types.push(...extractTypes(node))
    }
  }
  return types
}

export function analyzeSchema(crawl: CrawlResult): SchemaResult {
  const foundTypesSet = new Set<string>()
  let pagesWithSchema = 0
  let pagesWithoutSchema = 0

  for (const page of crawl.pages) {
    const $ = cheerio.load(page.html)
    const scripts = $('script[type="application/ld+json"]')
    let pageHasSchema = false

    scripts.each((_, el) => {
      try {
        const raw = $(el).html() ?? ''
        const parsed = JSON.parse(raw)
        const types = extractTypes(parsed)
        for (const t of types) foundTypesSet.add(t)
        if (types.length > 0) pageHasSchema = true
      } catch {
        // malformed JSON — skip
      }
    })

    if (pageHasSchema) pagesWithSchema++
    else pagesWithoutSchema++
  }

  const foundTypes = [...foundTypesSet]
  const missingRecommended = RECOMMENDED_TYPES.filter(t => !foundTypesSet.has(t))

  const issues: Issue[] = []

  if (pagesWithoutSchema === crawl.pages.length && crawl.pages.length > 0) {
    issues.push({
      severity: 'high',
      title: 'No structured data (Schema.org) found',
      description: 'None of the crawled pages contain JSON-LD structured data.',
      howToFix: 'Add JSON-LD structured data to your key pages. Start with Organization and WebSite schema.',
    })
  } else if (pagesWithoutSchema > 0) {
    issues.push({
      severity: 'medium',
      title: 'Some pages missing structured data',
      description: `${pagesWithoutSchema} page(s) have no JSON-LD structured data.`,
      howToFix: 'Add appropriate schema markup to all key pages.',
    })
  }

  if (missingRecommended.length > 0) {
    issues.push({
      severity: missingRecommended.length >= 3 ? 'high' : 'medium',
      title: 'Missing recommended schema types',
      description: `The following recommended schema types were not found: ${missingRecommended.join(', ')}.`,
      howToFix: `Implement the missing schema types to improve search engine understanding. Consider adding: ${missingRecommended.join(', ')}.`,
    })
  }

  const strengths: string[] = []
  if (pagesWithSchema > 0) strengths.push(`${pagesWithSchema} page(s) have structured data`)
  const presentRecommended = RECOMMENDED_TYPES.filter(t => foundTypesSet.has(t))
  if (presentRecommended.length > 0) strengths.push(`Recommended schema types implemented: ${presentRecommended.join(', ')}`)

  const total = crawl.pages.length || 1
  const schemaCoverage = pagesWithSchema / total
  let score = Math.round(schemaCoverage * 60)
  score += Math.round(((RECOMMENDED_TYPES.length - missingRecommended.length) / RECOMMENDED_TYPES.length) * 40)
  score = Math.max(0, Math.min(100, score))

  return {
    module: 'schema',
    score,
    issues,
    strengths,
    details: {
      foundTypes,
      missingRecommended,
      pagesWithSchema,
      pagesWithoutSchema,
    },
  }
}

if (require.main === module) {
  const mockCrawl: CrawlResult = {
    targetUrl: 'https://example.com',
    pages: [
      {
        url: 'https://example.com',
        html: `<html><body>
          <script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","name":"Example"}</script>
          <script type="application/ld+json">{"@context":"https://schema.org","@type":"WebSite","name":"Example"}</script>
        </body></html>`,
        statusCode: 200,
        loadTimeMs: 200,
        isHomepage: true,
      },
    ],
    sitemapUrls: [],
    crawledAt: new Date().toISOString(),
    errors: [],
  }
  const result = analyzeSchema(mockCrawl)
  console.log(JSON.stringify({ score: result.score, issues: result.issues.length, details: result.details }, null, 2))
}
