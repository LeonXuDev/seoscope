# Task: Build SEOScope Web UI + API Routes

## Working Directory
/Users/leon/My-Project/seoscope

## Goal
Build the Next.js web UI and API routes for SEOScope — an internal SEO audit tool. Chinese language only (no i18n). Access via LAN (no auth needed).

## What to Build

### 1. API Route: `src/app/api/audit/route.ts`

```ts
POST /api/audit
Body: { url: string }
Response: { id: string }  // immediately returns, audit runs in background
```

**Logic:**
- Validate URL (must start with http)
- Generate ID: `crypto.randomUUID()`
- Call `createAudit(id, url)` from db
- Start audit in background: `runAudit(url).then(report => completeAudit(id, report.overallScore, JSON.stringify(report))).catch(err => updateAuditStatus(id, 'failed', err.message))`
- Immediately return `{ id }`

### 2. API Route: `src/app/api/audit/[id]/route.ts`

```ts
GET /api/audit/{id}
Response: AuditRecord
```

Returns the audit record from SQLite.

### 3. API Route: `src/app/api/history/route.ts`

```ts
GET /api/history
Response: AuditRecord[]
```

Returns last 50 audits from SQLite.

### 4. Main Page: `src/app/page.tsx`

**Design:** Clean, professional, dark-themed dashboard.

**Layout:**
```
[SEOScope Logo] [标题: SEO诊断工具]

[输入框: 请输入网站地址] [开始诊断 按钮]

[最近诊断记录列表]
- 每条记录: URL | 评分 | 时间 | 状态 | [查看报告]
```

**Behavior:**
- User pastes URL, clicks button
- POST /api/audit → get ID → redirect to /results/{id}
- History loads from GET /api/history on page load

**Styling:** Use Tailwind only. Dark background (`bg-gray-950`), card containers (`bg-gray-900 rounded-xl`), accent color green (`text-green-400`).

### 5. Results Page: `src/app/results/[id]/page.tsx`

**Layout:**
```
[← 返回] SEO诊断报告

[总分圆形进度条: XX/100]  [基本信息: URL, 时间]

[如果 status=running: 显示加载动画 + "正在分析中..." 每3秒自动刷新]
[如果 status=completed: 显示完整 Markdown 报告]
[如果 status=failed: 显示错误信息]
```

**Behavior:**
- Fetch GET /api/audit/{id} on load
- If status is `pending` or `running`, poll every 3 seconds
- Render `report.reportMarkdown` as HTML (use `dangerouslySetInnerHTML` with the markdown pre-rendered, or a simple markdown renderer)

For markdown rendering, implement a simple converter:
```ts
function markdownToHtml(md: string): string {
  return md
    .replace(/^# (.*)/gm, '<h1 class="text-2xl font-bold text-white mt-6 mb-3">$1</h1>')
    .replace(/^## (.*)/gm, '<h2 class="text-xl font-semibold text-green-400 mt-5 mb-2">$1</h2>')
    .replace(/^### (.*)/gm, '<h3 class="text-lg font-medium text-gray-200 mt-4 mb-1">$1</h3>')
    .replace(/^\*\*(.*?)\*\*/gm, '<strong class="text-white font-semibold">$1</strong>')
    .replace(/^- \[ \] (.*)/gm, '<li class="flex gap-2 text-gray-300">☐ $1</li>')
    .replace(/^- (.*)/gm, '<li class="text-gray-300 ml-4">• $1</li>')
    .replace(/\n\n/g, '</p><p class="text-gray-400 my-2">')
    .replace(/^(?!<[h|l|p])/gm, '<p class="text-gray-400">')
}
```

## Acceptance Criteria
- All 5 files exist
- `npm run build` succeeds (or at least `npx tsc --noEmit` passes)
- Main page renders in browser at localhost:3000
- Submitting a URL shows the results page with loading state

## Notes
- Use `'use client'` directive for interactive components (page.tsx, results page)
- Import from `@/db` and `@/modules/orchestrator` only in API routes (server-side)
- Tailwind classes only, no additional UI libraries
- Do NOT install new packages
