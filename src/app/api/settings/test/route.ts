import { NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import OpenAI from 'openai'
import { getSetting } from '@/db'
import { PROVIDERS, type Provider } from '@/lib/providers'

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({})) as {
    provider?: string
    model?: string
    apiKey?: string
    customBaseUrl?: string
  }

  const provider = (body.provider ?? getSetting('provider') ?? 'anthropic') as Provider
  const providerConfig = PROVIDERS[provider]
  const providerName = providerConfig?.name ?? provider
  const model = body.model ?? getSetting('model') ?? providerConfig?.models[0]?.id ?? ''
  const apiKey = (body.apiKey?.replace(/\s+/g, '') || getSetting(`${provider}_api_key`) || '').replace(/\s+/g, '')

  if (!apiKey) {
    return NextResponse.json({ success: false, provider: providerName, model, error: '未填写 API Key，请先输入或保存 Key' })
  }

  const start = Date.now()

  try {
    let reply: string

    if (provider === 'anthropic') {
      const client = new Anthropic({ apiKey })
      const response = await client.messages.create({
        model,
        max_tokens: 20,
        system: 'You are a test assistant. Follow instructions precisely.',
        messages: [{ role: 'user', content: 'Reply with exactly: OK' }],
      })
      const block = response.content[0]
      reply = block.type === 'text' ? block.text : ''
    } else {
      const baseURL = provider === 'custom'
        ? (body.customBaseUrl ?? getSetting('custom_base_url') ?? undefined)
        : providerConfig?.baseUrl
      const client = new OpenAI({ apiKey, baseURL })
      const response = await client.chat.completions.create({
        model,
        max_tokens: 20,
        messages: [
          { role: 'system', content: 'You are a test assistant. Follow instructions precisely.' },
          { role: 'user', content: 'Reply with exactly: OK' },
        ],
      })
      reply = response.choices[0]?.message?.content ?? ''
    }

    return NextResponse.json({
      success: true,
      provider: providerName,
      model,
      latencyMs: Date.now() - start,
      reply: reply.trim(),
    })
  } catch (err: unknown) {
    const status = (err as { status?: number })?.status
    const message = err instanceof Error ? err.message : String(err)
    return NextResponse.json({
      success: false,
      provider: providerName,
      model,
      error: status ? `[HTTP ${status}] ${message}` : message,
    })
  }
}
