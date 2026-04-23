import { crawl } from '@/modules/crawler'
import { analyzeTechHealth } from '@/modules/tech-health'
import { analyzeOnPage } from '@/modules/on-page'
import { analyzeSchema } from '@/modules/schema'
import { analyzeContentQuality } from '@/modules/content-quality'
import { analyzeInternalLinks } from '@/modules/internal-links'
import { generateReport } from '@/synthesizer/report'
import type { SeoReport, AnalyzerResult, Issue } from '@/types'

export async function runAudit(targetUrl: string): Promise<SeoReport> {
  const id = crypto.randomUUID()
  const crawlResult = await crawl(targetUrl)

  const [tech, onPage, schema, content, links] = await Promise.all([
    analyzeTechHealth(crawlResult, targetUrl),
    Promise.resolve(analyzeOnPage(crawlResult)),
    Promise.resolve(analyzeSchema(crawlResult)),
    analyzeContentQuality(crawlResult),
    Promise.resolve(analyzeInternalLinks(crawlResult, targetUrl)),
  ])

  const results: AnalyzerResult[] = [tech, onPage, schema, content, links]
  const overallScore = Math.round(results.reduce((sum, r) => sum + r.score, 0) / results.length)

  const allIssues: Issue[] = results.flatMap(r => r.issues)
  const criticalIssues = allIssues.filter(i => i.severity === 'critical')
  const highIssues = allIssues.filter(i => i.severity === 'high')
  const recommendations = results.flatMap(r =>
    r.issues.filter(i => i.severity === 'medium' || i.severity === 'low').map(i => i.title)
  )
  const strengths = results.flatMap(r => r.strengths)

  const reportMarkdown = await generateReport(targetUrl, results, overallScore)

  return {
    id,
    targetUrl,
    createdAt: new Date().toISOString(),
    overallScore,
    summary: `综合评分 ${overallScore}/100，发现 ${criticalIssues.length} 个紧急问题，${highIssues.length} 个重要问题。`,
    criticalIssues,
    highIssues,
    recommendations,
    strengths,
    moduleResults: results,
    reportMarkdown,
  }
}
