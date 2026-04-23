import type { CrawlResult, TechHealthResult, Issue } from '@/types'

interface PageSpeedResponse {
  lighthouseResult?: {
    audits?: {
      'largest-contentful-paint'?: { numericValue?: number }
      'cumulative-layout-shift'?: { numericValue?: number }
    }
    categories?: {
      performance?: { score?: number }
    }
  }
}

export async function analyzeTechHealth(crawl: CrawlResult, targetUrl: string): Promise<TechHealthResult> {
  const https = targetUrl.startsWith('https://')

  let hasRobotsTxt = false
  try {
    const res = await fetch(`${targetUrl}/robots.txt`, { signal: AbortSignal.timeout(8000) })
    hasRobotsTxt = res.status === 200
  } catch {
    // leave false
  }

  const hasSitemap = crawl.sitemapUrls.length > 0

  let lcp: number | null = null
  let cls: number | null = null
  let performanceScore: number | null = null
  let mobileScore: number | null = null

  try {
    const apiUrl = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${encodeURIComponent(targetUrl)}&strategy=mobile`
    const res = await fetch(apiUrl, { signal: AbortSignal.timeout(30000) })
    if (res.ok) {
      const data: PageSpeedResponse = await res.json()
      const audits = data.lighthouseResult?.audits
      const categories = data.lighthouseResult?.categories

      lcp = audits?.['largest-contentful-paint']?.numericValue ?? null
      cls = audits?.['cumulative-layout-shift']?.numericValue ?? null
      const score = categories?.performance?.score ?? null
      performanceScore = score !== null ? score * 100 : null
      mobileScore = performanceScore
    }
  } catch {
    // leave all null
  }

  const issues: Issue[] = []

  if (!https) {
    issues.push({
      severity: 'critical',
      title: 'Site not served over HTTPS',
      description: 'The site is using HTTP instead of HTTPS, which is insecure and penalized by search engines.',
      affectedUrls: [targetUrl],
      howToFix: 'Install an SSL certificate and configure your server to redirect all HTTP traffic to HTTPS.',
    })
  }

  if (!hasRobotsTxt) {
    issues.push({
      severity: 'high',
      title: 'Missing robots.txt',
      description: 'No robots.txt file was found at the expected location.',
      affectedUrls: [`${targetUrl}/robots.txt`],
      howToFix: 'Create a robots.txt file at the root of your domain to guide search engine crawlers.',
    })
  }

  if (!hasSitemap) {
    issues.push({
      severity: 'high',
      title: 'No sitemap detected',
      description: 'No XML sitemap was found. Sitemaps help search engines discover and index your pages.',
      howToFix: 'Generate an XML sitemap and submit it to Google Search Console.',
    })
  }

  if (lcp !== null && lcp > 4000) {
    issues.push({
      severity: 'high',
      title: 'Poor Largest Contentful Paint (LCP)',
      description: `LCP is ${Math.round(lcp)}ms, which is above the 4000ms threshold.`,
      howToFix: 'Optimize images, reduce server response times, and eliminate render-blocking resources.',
    })
  } else if (lcp !== null && lcp > 2500) {
    issues.push({
      severity: 'medium',
      title: 'Needs Improvement: Largest Contentful Paint (LCP)',
      description: `LCP is ${Math.round(lcp)}ms, which exceeds the 2500ms "good" threshold.`,
      howToFix: 'Optimize images, use a CDN, and preload key resources.',
    })
  }

  if (cls !== null && cls > 0.25) {
    issues.push({
      severity: 'high',
      title: 'Poor Cumulative Layout Shift (CLS)',
      description: `CLS is ${cls.toFixed(3)}, which is above the 0.25 threshold.`,
      howToFix: 'Set explicit size attributes on images and ads. Avoid inserting content above existing content.',
    })
  } else if (cls !== null && cls > 0.1) {
    issues.push({
      severity: 'medium',
      title: 'Needs Improvement: Cumulative Layout Shift (CLS)',
      description: `CLS is ${cls.toFixed(3)}, which exceeds the 0.1 "good" threshold.`,
      howToFix: 'Reserve space for dynamic content and set dimensions on media elements.',
    })
  }

  const strengths: string[] = []
  if (https) strengths.push('Site is served over HTTPS')
  if (hasRobotsTxt) strengths.push('robots.txt is present')
  if (hasSitemap) strengths.push('XML sitemap detected')
  if (performanceScore !== null && performanceScore >= 90) strengths.push(`Excellent performance score: ${Math.round(performanceScore)}`)
  if (lcp !== null && lcp <= 2500) strengths.push(`Good LCP: ${Math.round(lcp)}ms`)
  if (cls !== null && cls <= 0.1) strengths.push(`Good CLS: ${cls.toFixed(3)}`)

  let score = 0
  if (https) score += 20
  if (hasRobotsTxt) score += 10
  if (hasSitemap) score += 10
  if (performanceScore !== null) {
    if (performanceScore >= 90) score += 30
    else if (performanceScore >= 50) score += 15
  }
  if (mobileScore !== null) {
    if (mobileScore >= 90) score += 30
    else if (mobileScore >= 50) score += 15
  }

  return {
    module: 'tech-health',
    score,
    issues,
    strengths,
    details: {
      https,
      hasRobotsTxt,
      hasSitemap,
      coreWebVitals: { lcp, fid: null, cls, performanceScore },
      mobileScore,
    },
  }
}

if (require.main === module) {
  const mockCrawl = {
    targetUrl: 'https://example.com',
    pages: [],
    sitemapUrls: ['https://example.com/sitemap.xml'],
    crawledAt: new Date().toISOString(),
    errors: [],
  }
  analyzeTechHealth(mockCrawl, 'https://example.com').then(r => {
    console.log(JSON.stringify({ score: r.score, issues: r.issues.length, details: r.details }, null, 2))
  })
}
