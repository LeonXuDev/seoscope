import { NextResponse } from 'next/server'
import { listKeywordSearches, getKeywordSearch } from '@/db'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (id) {
    const record = getKeywordSearch(id)
    if (!record) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json(record)
  }
  return NextResponse.json(listKeywordSearches())
}
