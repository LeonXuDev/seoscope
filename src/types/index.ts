// 共享类型定义 — 所有模块的输入输出接口

export interface CrawledPage {
  url: string
  html: string
  statusCode: number
  loadTimeMs: number
  isHomepage: boolean
}

export interface CrawlResult {
  targetUrl: string
  pages: CrawledPage[]
  sitemapUrls: string[]
  crawledAt: string
  errors: string[]
}

// 每个分析模块的输出基础结构
export interface ModuleResult {
  module: string
  score: number // 0-100
  issues: Issue[]
  strengths: string[]
}

export interface Issue {
  severity: 'critical' | 'high' | 'medium' | 'low'
  title: string
  description: string
  affectedUrls?: string[]
  howToFix: string
}

// 各模块具体结果
export interface TechHealthResult extends ModuleResult {
  module: 'tech-health'
  details: {
    https: boolean
    hasRobotsTxt: boolean
    hasSitemap: boolean
    coreWebVitals: {
      lcp: number | null  // ms
      fid: number | null  // ms
      cls: number | null
      performanceScore: number | null
    }
    mobileScore: number | null
  }
}

export interface OnPageResult extends ModuleResult {
  module: 'on-page'
  details: {
    pagesWithoutTitle: string[]
    pagesWithoutMeta: string[]
    pagesWithoutH1: string[]
    imagesWithoutAlt: number
    totalImages: number
    duplicateTitles: string[]
  }
}

export interface SchemaResult extends ModuleResult {
  module: 'schema'
  details: {
    foundTypes: string[]
    missingRecommended: string[]
    pagesWithSchema: number
    pagesWithoutSchema: number
  }
}

export interface ContentResult extends ModuleResult {
  module: 'content-quality'
  details: {
    averageWordCount: number
    thinContentPages: string[]  // < 300 words
    eatSignals: string[]        // found E-E-A-T signals
    missingEatSignals: string[]
  }
}

export interface LinksResult extends ModuleResult {
  module: 'internal-links'
  details: {
    orphanPages: string[]
    brokenLinks: { from: string; to: string }[]
    totalInternalLinks: number
    avgLinksPerPage: number
  }
}

export type AnalyzerResult = TechHealthResult | OnPageResult | SchemaResult | ContentResult | LinksResult

// 最终报告结构
export interface SeoReport {
  id: string
  targetUrl: string
  createdAt: string
  overallScore: number  // 0-100
  summary: string
  criticalIssues: Issue[]
  highIssues: Issue[]
  recommendations: string[]
  strengths: string[]
  moduleResults: AnalyzerResult[]
  reportMarkdown: string  // Claude 生成的完整中文报告
}

// 数据库记录
export interface AuditRecord {
  id: string
  targetUrl: string
  createdAt: string
  overallScore: number
  reportJson: string  // JSON.stringify(SeoReport)
  status: 'pending' | 'running' | 'completed' | 'failed'
  errorMessage?: string
}
