import { listAudits } from '@/db'

export async function GET() {
  const audits = listAudits()
  return Response.json(audits)
}
