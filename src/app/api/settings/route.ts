import { NextResponse } from 'next/server'
import { getSetting, setSetting, deleteSetting } from '@/db'
import { PROVIDERS, type Provider } from '@/lib/providers'

export async function GET() {
  const provider = (getSetting('provider') ?? 'anthropic') as Provider
  const model = getSetting('model') ?? PROVIDERS[provider]?.models[1]?.id ?? PROVIDERS[provider]?.models[0]?.id

  const providerKeys: Record<string, { configured: boolean; preview: string | null }> = {}
  for (const p of Object.keys(PROVIDERS) as Provider[]) {
    const key = getSetting(`${p}_api_key`)
    providerKeys[p] = {
      configured: !!key,
      preview: key ? `...${key.slice(-6)}` : null,
    }
  }

  return NextResponse.json({
    provider,
    model,
    providerKeys,
    customName: getSetting('custom_name') ?? '',
    customBaseUrl: getSetting('custom_base_url') ?? '',
  })
}

export async function POST(req: Request) {
  const body = await req.json()
  const { provider, model, apiKey, customName, customBaseUrl } = body as {
    provider: Provider
    model?: string
    apiKey?: string
    customName?: string
    customBaseUrl?: string
  }

  if (!PROVIDERS[provider]) {
    return NextResponse.json({ error: '不支持的 Provider' }, { status: 400 })
  }

  setSetting('provider', provider)
  if (model) setSetting('model', model)

  if (provider === 'custom') {
    if (customName) setSetting('custom_name', customName)
    if (customBaseUrl) setSetting('custom_base_url', customBaseUrl)
  }

  const cleanKey = apiKey?.replace(/\s+/g, '') ?? ''
  if (cleanKey) {
    setSetting(`${provider}_api_key`, cleanKey)
  }

  return NextResponse.json({ success: true })
}

export async function DELETE(req: Request) {
  const { provider } = await req.json() as { provider: Provider }
  if (!PROVIDERS[provider]) {
    return NextResponse.json({ error: '不支持的 Provider' }, { status: 400 })
  }
  deleteSetting(`${provider}_api_key`)
  if (provider === 'custom') {
    deleteSetting('custom_name')
    deleteSetting('custom_base_url')
  }
  return NextResponse.json({ success: true })
}
