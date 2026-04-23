import { NextResponse } from 'next/server'
import { randomUUID } from 'crypto'
import { callLLM } from '@/lib/llm'
import { saveKeywordSearch } from '@/db'

export interface KeywordResult {
  keyword: string
  intent: 'informational' | 'commercial' | 'transactional' | 'navigational'
  b2bPotential: 1 | 2 | 3 | 4 | 5
  difficulty: 'low' | 'medium' | 'high'
  volumeEstimate: string
  contentAngle: string
}

export interface TopicIdea {
  title: string
  targetKeyword: string
  whyB2B: string
  contentFormat: string
  estimatedWords: string
  outline: string[]
}

export interface KeywordResponse {
  seedKeyword: string
  autocompleteHints: string[]
  keywords: KeywordResult[]
  topicIdeas: TopicIdea[]
}

async function fetchAutocomplete(query: string): Promise<string[]> {
  try {
    const url = `https://suggestqueries.google.com/complete/search?client=firefox&q=${encodeURIComponent(query)}&hl=en`
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(5000),
    })
    const data = await res.json() as [string, string[]]
    return data[1]?.slice(0, 10) ?? []
  } catch {
    return []
  }
}

export async function POST(req: Request) {
  const { seedKeyword, industry } = await req.json() as {
    seedKeyword: string
    industry?: string
  }

  if (!seedKeyword?.trim()) {
    return NextResponse.json({ error: '请输入关键词' }, { status: 400 })
  }

  // Fetch autocomplete suggestions in parallel (seed + common B2B modifiers)
  const [base, wholesale, supplier, manufacturer] = await Promise.all([
    fetchAutocomplete(seedKeyword),
    fetchAutocomplete(`${seedKeyword} wholesale`),
    fetchAutocomplete(`${seedKeyword} supplier`),
    fetchAutocomplete(`${seedKeyword} manufacturer`),
  ])

  const allSuggestions = [...new Set([...base, ...wholesale, ...supplier, ...manufacturer])]
    .filter(s => s !== seedKeyword)
    .slice(0, 20)

  const systemPrompt = `你是一位专注于B2B外贸独立站的SEO专家。
你的任务是分析关键词，帮助外贸工厂/供应商通过内容营销吸引国际采购商。
目标买家：国际批发商、品牌方、美容院/Spa连锁、酒店采购方。
返回严格的JSON格式，不要包含任何其他文字。`

  const userPrompt = `种子关键词：${seedKeyword}
行业背景：${industry || '一次性美容用品（无纺布毛巾、脱毛产品、棉制品）B2B外贸供应商'}

Google 自动补全建议（真实搜索数据）：
${allSuggestions.map((s, i) => `${i + 1}. ${s}`).join('\n')}

请基于以上数据，返回以下JSON结构：

{
  "keywords": [
    {
      "keyword": "完整关键词短语（英文）",
      "intent": "informational|commercial|transactional|navigational",
      "b2bPotential": 1-5（5=极高B2B价值），
      "difficulty": "low|medium|high",
      "volumeEstimate": "月搜索量估算如 100-1K",
      "contentAngle": "用这个词写什么角度的文章（一句话）"
    }
  ],
  "topicIdeas": [
    {
      "title": "文章标题（英文，SEO优化）",
      "targetKeyword": "主要目标关键词",
      "whyB2B": "为什么这个topic能吸引B2B采购商（2句话）",
      "contentFormat": "文章类型：如 Buyer's Guide / How-to / Comparison / FAQ / Case Study",
      "estimatedWords": "建议字数如 1500-2000",
      "outline": ["H2标题1", "H2标题2", "H2标题3", "H2标题4", "H2标题5"]
    }
  ]
}

要求：
- keywords数组包含15-20个关键词，覆盖不同意图和难度
- topicIdeas数组包含5个最有价值的文章选题，按B2B价值排序
- 优先长尾词（3-5个词组），竞争小、意图明确
- 重点关注 wholesale / bulk / supplier / OEM / manufacturer / custom 等B2B信号词
- 所有keyword和title必须是英文（外贸目标市场）`

  try {
    const raw = await callLLM(userPrompt, systemPrompt, { maxTokens: 4096 })
    // Strip markdown code fences if present, then extract JSON object
    const cleaned = raw.replace(/```(?:json)?\s*/gi, '').replace(/```/g, '')
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/)
    if (!jsonMatch) throw new Error('LLM 返回格式错误')

    const parsed = JSON.parse(jsonMatch[0]) as {
      keywords: KeywordResult[]
      topicIdeas: TopicIdea[]
    }

    const responseData: KeywordResponse = {
      seedKeyword,
      autocompleteHints: allSuggestions,
      keywords: parsed.keywords ?? [],
      topicIdeas: parsed.topicIdeas ?? [],
    }
    saveKeywordSearch(randomUUID(), seedKeyword, industry ?? null, JSON.stringify(responseData))
    return NextResponse.json(responseData)
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    return NextResponse.json({ error: `分析失败：${msg}` }, { status: 500 })
  }
}
