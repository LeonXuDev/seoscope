# Task: Build SEOScope Crawler Module

## Working Directory
/Users/leon/My-Project/seoscope

## Goal
Build `src/modules/crawler/index.ts` — the entry point for all audits. It fetches a target URL using Playwright, discovers pages via sitemap, and returns structured data for downstream analyzer modules.

## What to Build

### File: `src/modules/crawler/index.ts`

Export one main function:

```ts
export async function crawl(targetUrl: string): Promise<CrawlResult>
```

### Logic

1. **Normalize URL** — ensure it has https:// prefix
2. **Fetch sitemap** — try `{targetUrl}/sitemap.xml` and `{targetUrl}/sitemap_index.xml`. Parse XML to extract page URLs. Take first 10 URLs max.
3. **Crawl pages** — for each URL (homepage + up to 9 sitemap pages), use Playwright headless Chromium to:
   - Navigate to URL (timeout: 15000ms)
   - Wait for `networkidle`
   - Get full page HTML via `page.content()`
   - Record statusCode (from response), loadTimeMs, isHomepage
4. **Error handling** — if a page fails, add to `errors[]`, continue with others
5. **Close browser** after all pages crawled

### Types
Import from `@/types` — `CrawlResult`, `CrawledPage` are already defined there.

### Playwright Setup
- Use `chromium.launch({ headless: true })`
- Set user agent to: `'Mozilla/5.0 (compatible; SEOScope/1.0)'`
- Viewport: 1280x800
- Block images and fonts to speed up crawl (`page.route('**/*.{png,jpg,gif,svg,woff,woff2}', r => r.abort())`)

### Sitemap Parsing
Use built-in `DOMParser` is not available in Node — use simple regex or string matching to extract `<loc>` tags from sitemap XML. No extra XML library needed.

```ts
const urls = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1].trim())
```

## Acceptance Criteria
- Running `npx tsx src/modules/crawler/index.ts` with a hardcoded test URL (`https://www.idealdailyuse.com`) prints the CrawlResult JSON to console
- At least 1 page crawled successfully
- No TypeScript errors (`npx tsc --noEmit`)

## Add Test Runner
At the bottom of the file, add:
```ts
// Test runner (remove before production)
if (require.main === module) {
  crawl('https://www.idealdailyuse.com').then(r => {
    console.log(JSON.stringify({ pages: r.pages.length, sitemap: r.sitemapUrls.length, errors: r.errors }, null, 2))
  })
}
```

## Notes
- Import `playwright` not `@playwright/test`
- `tsx` is available via `npx tsx`
- Do NOT install any new npm packages
