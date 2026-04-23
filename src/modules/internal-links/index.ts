import * as cheerio from 'cheerio'
import type { CrawlResult, LinksResult, Issue } from '@/types'

function isSameDomain(href: string, targetUrl: string): boolean {
  try {
    const base = new URL(targetUrl)
    const link = new URL(href, targetUrl)
    return link.hostname === base.hostname
  } catch {
    return false
  }
}

function normalizeHref(href: string, pageUrl: string): string | null {
  if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) {
    return null
  }
  try {
    return new URL(href, pageUrl).href.replace(/#.*$/, '')
  } catch {
    return null
  }
}

export function analyzeInternalLinks(crawl: CrawlResult, targetUrl: string): LinksResult {
  const crawledUrls = new Set(crawl.pages.map(p => p.url.replace(/#.*$/, '')))
  const statusByUrl = new Map(crawl.pages.map(p => [p.url.replace(/#.*$/, ''), p.statusCode]))

  // incomingLinks[url] = set of pages that link to it
  const incomingLinks = new Map<string, Set<string>>()
  for (const url of crawledUrls) incomingLinks.set(url, new Set())

  // outgoingInternal[url] = list of internal hrefs found on that page
  const outgoingInternal = new Map<string, string[]>()

  let totalInternalLinks = 0
  const brokenLinks: { from: string; to: string }[] = []

  for (const page of crawl.pages) {
    const $ = cheerio.load(page.html)
    const internalOnPage: string[] = []

    $('a[href]').each((_, el) => {
      const raw = $(el).attr('href') ?? ''
      const resolved = normalizeHref(raw, page.url)
      if (!resolved) return

      if (isSameDomain(resolved, targetUrl)) {
        totalInternalLinks++
        internalOnPage.push(resolved)

        // Update incoming links for crawled pages
        if (incomingLinks.has(resolved)) {
          incomingLinks.get(resolved)!.add(page.url)
        }

        // Broken link: points to a crawled URL that returned non-200
        const status = statusByUrl.get(resolved)
        if (status !== undefined && status !== 200) {
          brokenLinks.push({ from: page.url, to: resolved })
        }
      }
    })

    outgoingInternal.set(page.url, internalOnPage)
  }

  // Orphan pages: crawled pages (non-homepage) with no incoming internal links
  const orphanPages: string[] = []
  for (const [url, incoming] of incomingLinks) {
    const page = crawl.pages.find(p => p.url === url)
    if (!page?.isHomepage && incoming.size === 0) {
      orphanPages.push(url)
    }
  }

  // Link depth BFS from homepage
  const homepage = crawl.pages.find(p => p.isHomepage)?.url
  const depth = new Map<string, number>()
  if (homepage) {
    depth.set(homepage, 0)
    const queue: string[] = [homepage]
    while (queue.length > 0) {
      const current = queue.shift()!
      const currentDepth = depth.get(current) ?? 0
      const links = outgoingInternal.get(current) ?? []
      for (const link of links) {
        if (!depth.has(link)) {
          depth.set(link, currentDepth + 1)
          queue.push(link)
        }
      }
    }
  }

  const avgLinksPerPage = crawl.pages.length > 0 ? totalInternalLinks / crawl.pages.length : 0

  const issues: Issue[] = []

  if (orphanPages.length > 0) {
    issues.push({
      severity: orphanPages.length > 5 ? 'high' : 'medium',
      title: 'Orphan pages detected',
      description: `${orphanPages.length} page(s) have no incoming internal links, making them hard for search engines to discover.`,
      affectedUrls: orphanPages,
      howToFix: 'Add internal links pointing to these pages from relevant content on the site.',
    })
  }

  if (brokenLinks.length > 0) {
    issues.push({
      severity: 'high',
      title: 'Broken internal links detected',
      description: `${brokenLinks.length} internal link(s) point to pages that returned a non-200 status code.`,
      affectedUrls: [...new Set(brokenLinks.map(l => l.from))],
      howToFix: 'Fix or remove broken links. Use 301 redirects for moved pages.',
    })
  }

  if (avgLinksPerPage < 3 && crawl.pages.length > 1) {
    issues.push({
      severity: 'medium',
      title: 'Low internal linking density',
      description: `Average of ${avgLinksPerPage.toFixed(1)} internal links per page. Strong internal linking improves crawlability and PageRank distribution.`,
      howToFix: 'Add more contextual internal links throughout your content.',
    })
  }

  const strengths: string[] = []
  if (orphanPages.length === 0) strengths.push('No orphan pages — all pages are internally linked')
  if (brokenLinks.length === 0) strengths.push('No broken internal links detected')
  if (avgLinksPerPage >= 5) strengths.push(`Good internal linking density: ${avgLinksPerPage.toFixed(1)} links per page`)

  const orphanPenalty = Math.min(orphanPages.length * 5, 30)
  const brokenPenalty = Math.min(brokenLinks.length * 10, 40)
  const densityPenalty = avgLinksPerPage < 3 && crawl.pages.length > 1 ? 10 : 0
  const score = Math.max(0, 100 - orphanPenalty - brokenPenalty - densityPenalty)

  return {
    module: 'internal-links',
    score,
    issues,
    strengths,
    details: {
      orphanPages,
      brokenLinks,
      totalInternalLinks,
      avgLinksPerPage,
    },
  }
}

if (require.main === module) {
  const mockCrawl: CrawlResult = {
    targetUrl: 'https://example.com',
    pages: [
      {
        url: 'https://example.com',
        html: `<html><body><a href="/about">About</a><a href="/products">Products</a></body></html>`,
        statusCode: 200,
        loadTimeMs: 200,
        isHomepage: true,
      },
      {
        url: 'https://example.com/about',
        html: `<html><body><a href="/">Home</a></body></html>`,
        statusCode: 200,
        loadTimeMs: 180,
        isHomepage: false,
      },
      {
        url: 'https://example.com/orphan',
        html: `<html><body><p>Nobody links here</p></body></html>`,
        statusCode: 200,
        loadTimeMs: 150,
        isHomepage: false,
      },
    ],
    sitemapUrls: [],
    crawledAt: new Date().toISOString(),
    errors: [],
  }
  const result = analyzeInternalLinks(mockCrawl, 'https://example.com')
  console.log(JSON.stringify({ score: result.score, issues: result.issues.length, details: result.details }, null, 2))
}
