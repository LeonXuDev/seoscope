import { getAudit } from '@/db'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const record = getAudit(id)

  if (!record) {
    return Response.json({ error: '未找到该诊断记录' }, { status: 404 })
  }

  return Response.json(record)
}
