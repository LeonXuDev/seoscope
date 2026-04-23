// 服务端专用 — 不可在客户端组件中直接导入
import Anthropic from '@anthropic-ai/sdk'
import OpenAI from 'openai'
import { getSetting } from '@/db'
import { PROVIDERS, type Provider } from '@/lib/providers'

export type { Provider } from '@/lib/providers'
export { PROVIDERS } from '@/lib/providers'

export interface LLMConfig {
  provider: Provider
  model: string
  apiKey: string
}

export function getLLMConfig(): LLMConfig {
  const provider = (getSetting('provider') ?? 'anthropic') as Provider
  const providerConfig = PROVIDERS[provider]
  const model = getSetting('model') ?? providerConfig.models[1]?.id ?? providerConfig.models[0]?.id ?? ''
  const apiKey = getSetting(`${provider}_api_key`) ?? ''
  if (!apiKey) throw new Error(`未配置 ${providerConfig.name} 的 API Key，请在设置页面填写`)
  return { provider, model, apiKey }
}

export async function callLLM(
  userPrompt: string,
  systemPrompt: string,
  options?: { maxTokens?: number }
): Promise<string> {
  const { provider, model, apiKey } = getLLMConfig()
  const maxTokens = options?.maxTokens ?? 4096

  if (provider === 'anthropic') {
    const client = new Anthropic({ apiKey })
    const response = await client.messages.create({
      model,
      max_tokens: maxTokens,
      system: [{ type: 'text', text: systemPrompt, cache_control: { type: 'ephemeral' } }],
      messages: [{ role: 'user', content: userPrompt }],
    })
    const block = response.content[0]
    return block.type === 'text' ? block.text : ''
  }

  const providerConfig = PROVIDERS[provider]
  // custom provider reads baseUrl from DB
  const baseURL = provider === 'custom'
    ? (getSetting('custom_base_url') ?? undefined)
    : providerConfig.baseUrl
  const client = new OpenAI({ apiKey, baseURL })
  const response = await client.chat.completions.create({
    model,
    max_tokens: maxTokens,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
  })
  return response.choices[0]?.message?.content ?? ''
}
