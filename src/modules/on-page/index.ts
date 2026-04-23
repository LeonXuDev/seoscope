import * as cheerio from 'cheerio'
import type { CrawlResult, OnPageResult, Issue } from '@/types'

export function analyzeOnPage(crawl: CrawlResult): OnPageResult {
  const pagesWithoutTitle: string[] = []
  const pagesWithoutMeta: string[] = []
  const pagesWithoutH1: string[] = []
  let imagesWithoutAlt = 0
  let totalImages = 0
  const titleMap = new Map<string, string[]>()

  for (const page of crawl.pages) {
    const $ = cheerio.load(page.html)

    // Title check
    const titleText = $('title').first().text().trim()
    if (!titleText || titleText.length < 10 || titleText.length > 60) {
      pagesWithoutTitle.push(page.url)
    }
    if (titleText) {
      const existing = titleMap.get(titleText) ?? []
      existing.push(page.url)
      titleMap.set(titleText, existing)
    }

    // Meta description check
    const metaDesc = $('meta[name="description"]').attr('content')?.trim() ?? ''
    if (!metaDesc || metaDesc.length < 50 || metaDesc.length > 160) {
      pagesWithoutMeta.push(page.url)
    }

    // H1 check — exactly one
    const h1Count = $('h1').length
    if (h1Count !== 1) {
      pagesWithoutH1.push(page.url)
    }

    // Image alt checks
    $('img').each((_, el) => {
      totalImages++
      const alt = $(el).attr('alt')
      if (!alt || alt.trim() === '') {
        imagesWithoutAlt++
      }
    })
  }

  // Duplicate titles: title text used by more than one page
  const duplicateTitles: string[] = []
  for (const [, urls] of titleMap) {
    if (urls.length > 1) {
      duplicateTitles.push(...urls)
    }
  }

  const issues: Issue[] = []

  if (pagesWithoutTitle.length > 0) {
    issues.push({
      severity: pagesWithoutTitle.length > 3 ? 'high' : 'medium',
      title: 'Pages missing or with invalid title tags',
      description: `${pagesWithoutTitle.length} page(s) have no title or a title outside the 10-60 character range.`,
      affectedUrls: pagesWithoutTitle,
      howToFix: 'Add unique, descriptive title tags between 10 and 60 characters to every page.',
    })
  }

  if (pagesWithoutMeta.length > 0) {
    issues.push({
      severity: pagesWithoutMeta.length > 3 ? 'high' : 'medium',
      title: 'Pages missing or with invalid meta descriptions',
      description: `${pagesWithoutMeta.length} page(s) have no meta description or one outside the 50-160 character range.`,
      affectedUrls: pagesWithoutMeta,
      howToFix: 'Add unique meta descriptions between 50 and 160 characters to every page.',
    })
  }

  if (pagesWithoutH1.length > 0) {
    issues.push({
      severity: 'medium',
      title: 'Pages missing a single H1 tag',
      description: `${pagesWithoutH1.length} page(s) do not have exactly one <h1> tag.`,
      affectedUrls: pagesWithoutH1,
      howToFix: 'Ensure every page has exactly one <h1> tag that describes the main topic.',
    })
  }

  if (imagesWithoutAlt > 0) {
    issues.push({
      severity: imagesWithoutAlt > 10 ? 'high' : 'medium',
      title: 'Images missing alt attributes',
      description: `${imagesWithoutAlt} of ${totalImages} images are missing alt text.`,
      howToFix: 'Add descriptive alt attributes to all images for accessibility and SEO.',
    })
  }

  if (duplicateTitles.length > 0) {
    issues.push({
      severity: 'medium',
      title: 'Duplicate title tags detected',
      description: `${duplicateTitles.length} pages share duplicate title text.`,
      affectedUrls: duplicateTitles,
      howToFix: 'Ensure every page has a unique title tag.',
    })
  }

  const strengths: string[] = []
  if (pagesWithoutTitle.length === 0) strengths.push('All pages have valid title tags')
  if (pagesWithoutMeta.length === 0) strengths.push('All pages have valid meta descriptions')
  if (pagesWithoutH1.length === 0) strengths.push('All pages have exactly one H1 tag')
  if (imagesWithoutAlt === 0 && totalImages > 0) strengths.push('All images have alt attributes')
  if (duplicateTitles.length === 0) strengths.push('No duplicate title tags found')

  // Score: start 100, deduct for issues
  let score = 100
  score -= pagesWithoutTitle.length * 5
  score -= pagesWithoutMeta.length * 4
  score -= pagesWithoutH1.length * 4
  score -= Math.min(imagesWithoutAlt * 2, 20)
  score -= duplicateTitles.length * 3
  score = Math.max(0, Math.min(100, score))

  return {
    module: 'on-page',
    score,
    issues,
    strengths,
    details: {
      pagesWithoutTitle,
      pagesWithoutMeta,
      pagesWithoutH1,
      imagesWithoutAlt,
      totalImages,
      duplicateTitles,
    },
  }
}

if (require.main === module) {
  const mockCrawl: CrawlResult = {
    targetUrl: 'https://example.com',
    pages: [
      {
        url: 'https://example.com',
        html: `<html><head><title>Example Home - Quality Products</title><meta name="description" content="We sell high quality products that you will love. Browse our catalog today and find what you need."></head><body><h1>Welcome</h1><img src="a.jpg" alt="product"><img src="b.jpg"></body></html>`,
        statusCode: 200,
        loadTimeMs: 300,
        isHomepage: true,
      },
    ],
    sitemapUrls: [],
    crawledAt: new Date().toISOString(),
    errors: [],
  }
  const result = analyzeOnPage(mockCrawl)
  console.log(JSON.stringify({ score: result.score, issues: result.issues.length, details: result.details }, null, 2))
}
