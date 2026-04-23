import { createAudit, completeAudit, updateAuditStatus } from '@/db'
import { runAudit } from '@/modules/orchestrator'

export async function POST(request: Request) {
  const body = await request.json()
  const { url } = body as { url: string }

  if (!url || !url.startsWith('http')) {
    return Response.json({ error: '无效的URL，必须以 http 开头' }, { status: 400 })
  }

  const id = crypto.randomUUID()
  createAudit(id, url)

  runAudit(url)
    .then(report => completeAudit(id, report.overallScore, JSON.stringify(report)))
    .catch(err => updateAuditStatus(id, 'failed', err instanceof Error ? err.message : String(err)))

  return Response.json({ id })
}
