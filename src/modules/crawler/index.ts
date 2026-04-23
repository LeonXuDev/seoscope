import { chromium } from 'playwright'
import type { CrawlResult, CrawledPage } from '@/types'

function normalizeUrl(url: string): string {
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    return `https://${url}`
  }
  return url
}

async function fetchSitemapUrls(baseUrl: string): Promise<string[]> {
  const candidates = [`${baseUrl}/sitemap.xml`, `${baseUrl}/sitemap_index.xml`]
  for (const url of candidates) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
      if (res.ok) {
        const xml = await res.text()
        const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1].trim())
        if (urls.length > 0) return urls
      }
    } catch {
      // try next candidate
    }
  }
  return []
}

export async function crawl(targetUrl: string): Promise<CrawlResult> {
  const base = normalizeUrl(targetUrl)
  const crawledAt = new Date().toISOString()
  const errors: string[] = []
  const pages: CrawledPage[] = []

  const sitemapUrls = await fetchSitemapUrls(base)
  const urlsToCrawl = [base, ...sitemapUrls.filter(u => u !== base).slice(0, 9)]

  const browser = await chromium.launch({ headless: true })
  try {
    const context = await browser.newContext({
      userAgent: 'Mozilla/5.0 (compatible; SEOScope/1.0)',
      viewport: { width: 1280, height: 800 },
    })

    for (const url of urlsToCrawl) {
      const page = await context.newPage()
      try {
        await page.route('**/*.{png,jpg,gif,svg,woff,woff2}', r => r.abort())
        const start = Date.now()
        const response = await page.goto(url, { timeout: 15000, waitUntil: 'networkidle' })
        const loadTimeMs = Date.now() - start
        const html = await page.content()
        pages.push({
          url,
          html,
          statusCode: response?.status() ?? 0,
          loadTimeMs,
          isHomepage: url === base,
        })
      } catch (err) {
        errors.push(`Failed to crawl ${url}: ${err instanceof Error ? err.message : String(err)}`)
      } finally {
        await page.close()
      }
    }
  } finally {
    await browser.close()
  }

  return { targetUrl: base, pages, sitemapUrls, crawledAt, errors }
}

// Test runner (remove before production)
if (require.main === module) {
  crawl('https://www.idealdailyuse.com').then(r => {
    console.log(JSON.stringify({ pages: r.pages.length, sitemap: r.sitemapUrls.length, errors: r.errors }, null, 2))
  })
}
