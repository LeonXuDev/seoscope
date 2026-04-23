# Task: Build SEOScope Analyzer Modules (4 modules)

## Working Directory
/Users/leon/My-Project/seoscope

## Goal
Build 4 analyzer modules that each consume a `CrawlResult` and return a typed result. All types are defined in `src/types/index.ts`. The crawler module already exists at `src/modules/crawler/index.ts`.

## Modules to Build

### 1. `src/modules/tech-health/index.ts`

```ts
export async function analyzeTechHealth(crawl: CrawlResult, targetUrl: string): Promise<TechHealthResult>
```

**Logic:**
- **HTTPS**: check if targetUrl starts with `https://`
- **robots.txt**: fetch `{targetUrl}/robots.txt`, status 200 = exists
- **sitemap**: check `crawl.sitemapUrls.length > 0`
- **Core Web Vitals**: call Google PageSpeed Insights API (no key needed for basic use):
  ```
  https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url={targetUrl}&strategy=mobile
  ```
  Extract: `lighthouseResult.audits['largest-contentful-paint'].numericValue` (LCP in ms)
  Extract: `lighthouseResult.audits['cumulative-layout-shift'].numericValue` (CLS)
  Extract: `lighthouseResult.categories.performance.score * 100` (performance score)
  Extract: `lighthouseResult.categories.performance.score` for mobile score too
  If API fails, set all to null, don't crash.
- **Score calculation**:
  - HTTPS: +20
  - robots.txt: +10
  - sitemap: +10
  - Performance score >= 90: +30, >= 50: +15, else: 0
  - Mobile score >= 90: +30, >= 50: +15, else: 0

**Issues to flag:**
- critical: no HTTPS
- high: no robots.txt
- high: no sitemap
- high: LCP > 4000ms
- medium: LCP > 2500ms
- high: CLS > 0.25
- medium: CLS > 0.1

---

### 2. `src/modules/on-page/index.ts`

```ts
export function analyzeOnPage(crawl: CrawlResult): OnPageResult
```

**Logic (use cheerio to parse each page's HTML):**
- For each page, check:
  - `<title>` exists and length 10-60 chars
  - `<meta name="description">` exists and length 50-160 chars
  - Exactly one `<h1>` exists
  - All `<img>` tags have non-empty `alt` attribute
- Collect: pagesWithoutTitle, pagesWithoutMeta, pagesWithoutH1
- Count: imagesWithoutAlt, totalImages
- Duplicate titles: find pages sharing same title text
- **Score**: start 100, deduct per issue count

---

### 3. `src/modules/schema/index.ts`

```ts
export function analyzeSchema(crawl: CrawlResult): SchemaResult
```

**Logic:**
- For each page, find all `<script type="application/ld+json">` tags
- Parse JSON, extract `@type` values
- Collect all unique types found
- Recommended types for B2B e-commerce: `Organization`, `Product`, `BreadcrumbList`, `FAQPage`, `WebSite`
- missingRecommended = recommended types not found anywhere

---

### 4. `src/modules/internal-links/index.ts`

```ts
export function analyzeInternalLinks(crawl: CrawlResult, targetUrl: string): LinksResult
```

**Logic (use cheerio):**
- For each page, extract all `<a href>` links
- Classify as internal (same domain) or external
- Build a link graph: which pages link to which
- **Orphan pages**: crawled pages that have NO incoming internal links from other crawled pages
- **Broken links**: links pointing to URLs that returned non-200 status (check against crawl.pages statusCode)
- **Link depth**: homepage = depth 0, pages linked from homepage = depth 1, etc.
- Count totalInternalLinks, avgLinksPerPage

---

## Acceptance Criteria
- All 4 files exist with correct exports
- No TypeScript errors: `npx tsc --noEmit`
- Each file has a minimal test at bottom (wrapped in `if (require.main === module)`) that imports mock crawl data and logs the result shape

## Notes
- Import cheerio: `import * as cheerio from 'cheerio'`
- Use `fetch()` for HTTP calls (Node 18+ built-in)
- Do NOT install any new npm packages
- Import types from `@/types`
