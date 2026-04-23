// 纯静态数据 — 无任何服务端依赖，客户端可安全导入

export type Provider =
  | 'anthropic'
  | 'openai'
  | 'deepseek'
  | 'google'
  | 'grok'
  | 'qwen'
  | 'aihubmix'
  | 'openrouter'
  | 'siliconflow'
  | 'groq'
  | 'custom'

export interface ModelOption {
  id: string
  name: string
  description: string
}

export interface ProviderConfig {
  name: string
  logo: string
  keyPlaceholder: string
  keyHint: string
  models: ModelOption[]
  baseUrl?: string
  badge?: string
  isCustom?: boolean  // 自定义平台，baseUrl/model 由用户输入
}

export const PROVIDERS: Record<Provider, ProviderConfig> = {

  // ─── 原生大模型厂商 ──────────────────────────────────────────
  anthropic: {
    name: 'Anthropic (Claude)',
    logo: '🟣',
    keyPlaceholder: 'sk-ant-api03-...',
    keyHint: 'console.anthropic.com → API Keys',
    models: [
      { id: 'claude-opus-4-7',           name: 'Claude Opus 4.7',   description: '最强推理，适合复杂分析' },
      { id: 'claude-sonnet-4-6',         name: 'Claude Sonnet 4.6', description: '速度与质量平衡，推荐' },
      { id: 'claude-haiku-4-5-20251001', name: 'Claude Haiku 4.5',  description: '最快速，适合简单任务' },
    ],
  },

  openai: {
    name: 'OpenAI (GPT)',
    logo: '🟢',
    keyPlaceholder: 'sk-...',
    keyHint: 'platform.openai.com → API Keys',
    models: [
      { id: 'gpt-4o',      name: 'GPT-4o',      description: '最强多模态，速度快' },
      { id: 'gpt-4o-mini', name: 'GPT-4o Mini', description: '性价比高，速度最快' },
      { id: 'gpt-4-turbo', name: 'GPT-4 Turbo', description: '高质量推理' },
      { id: 'o1-mini',     name: 'o1 Mini',      description: '深度推理模型' },
    ],
  },

  deepseek: {
    name: 'DeepSeek',
    logo: '🔵',
    keyPlaceholder: 'sk-...',
    keyHint: 'platform.deepseek.com → API Keys',
    baseUrl: 'https://api.deepseek.com',
    models: [
      { id: 'deepseek-chat',     name: 'DeepSeek V3', description: '综合能力强，国产首选' },
      { id: 'deepseek-reasoner', name: 'DeepSeek R1', description: '深度推理，类 o1' },
    ],
  },

  google: {
    name: 'Google (Gemini)',
    logo: '🔴',
    keyPlaceholder: 'AIza...',
    keyHint: 'aistudio.google.com → Get API Key',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai/',
    models: [
      { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash', description: '最快，免费额度高' },
      { id: 'gemini-1.5-pro',   name: 'Gemini 1.5 Pro',   description: '长上下文，超强分析' },
      { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash', description: '速度与质量平衡' },
    ],
  },

  grok: {
    name: 'Grok (xAI)',
    logo: '⚫',
    keyPlaceholder: 'xai-...',
    keyHint: 'console.x.ai → API Keys',
    baseUrl: 'https://api.x.ai/v1',
    models: [
      { id: 'grok-3',      name: 'Grok 3',      description: '最新旗舰' },
      { id: 'grok-2',      name: 'Grok 2',       description: '稳定版' },
      { id: 'grok-2-mini', name: 'Grok 2 Mini',  description: '轻量快速版' },
    ],
  },

  qwen: {
    name: '通义千问 (Qwen)',
    logo: '🟡',
    keyPlaceholder: 'sk-...',
    keyHint: 'dashscope.aliyuncs.com → API Key管理',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    models: [
      { id: 'qwen-max',      name: 'Qwen Max',      description: '阿里旗舰，中文优秀' },
      { id: 'qwen-plus',     name: 'Qwen Plus',     description: '性价比高' },
      { id: 'qwen-turbo',    name: 'Qwen Turbo',    description: '最快速' },
      { id: 'qwen3-235b-a22b', name: 'Qwen3 235B', description: '最新旗舰，支持思考' },
    ],
  },

  // ─── 聚合平台（支持多家模型，一个 Key 搞定）─────────────────
  aihubmix: {
    name: 'AIHubMix',
    logo: '🌐',
    badge: '聚合平台',
    keyPlaceholder: 'hm-...',
    keyHint: 'aihubmix.com → 控制台 → API Keys',
    baseUrl: 'https://aihubmix.com/v1',
    models: [
      // Claude
      { id: 'claude-opus-4-7',              name: 'Claude Opus 4.7',       description: '最强推理' },
      { id: 'claude-sonnet-4-6',            name: 'Claude Sonnet 4.6',     description: '速度质量平衡，推荐' },
      { id: 'claude-haiku-4-5-20251001',    name: 'Claude Haiku 4.5',      description: '极速轻量' },
      { id: 'claude-3-5-sonnet-20241022',   name: 'Claude 3.5 Sonnet',     description: '稳定旗舰' },
      // OpenAI
      { id: 'gpt-4o',                       name: 'GPT-4o',                description: '多模态旗舰' },
      { id: 'gpt-4o-mini',                  name: 'GPT-4o Mini',           description: '性价比首选' },
      { id: 'o1',                           name: 'o1',                    description: '深度推理' },
      { id: 'o3-mini',                      name: 'o3 Mini',               description: '推理快速版' },
      { id: 'gpt-4-turbo',                  name: 'GPT-4 Turbo',           description: '高质量推理' },
      // Gemini
      { id: 'gemini-2.5-pro-preview-03-25', name: 'Gemini 2.5 Pro',        description: '谷歌最新旗舰' },
      { id: 'gemini-2.0-flash',             name: 'Gemini 2.0 Flash',      description: '极速，免费额度高' },
      { id: 'gemini-1.5-pro',               name: 'Gemini 1.5 Pro',        description: '超长上下文' },
      // DeepSeek
      { id: 'deepseek-chat',                name: 'DeepSeek V3',           description: '国产强模型' },
      { id: 'deepseek-reasoner',            name: 'DeepSeek R1',           description: '深度推理，类 o1' },
      // Grok
      { id: 'grok-3',                       name: 'Grok 3',                description: 'xAI 最新旗舰' },
      { id: 'grok-2',                       name: 'Grok 2',                description: 'xAI 稳定版' },
      // Llama / 开源
      { id: 'meta-llama/llama-3.3-70b-instruct', name: 'Llama 3.3 70B',   description: 'Meta 开源旗舰' },
      { id: 'meta-llama/llama-4-maverick',  name: 'Llama 4 Maverick',      description: 'Meta 最新多模态' },
      // Qwen
      { id: 'qwen-max',                     name: 'Qwen Max',              description: '阿里旗舰，中文优秀' },
      { id: 'qwen3-235b-a22b',              name: 'Qwen3 235B',            description: '最新千问，支持思考' },
    ],
  },

  openrouter: {
    name: 'OpenRouter',
    logo: '🔀',
    badge: '聚合平台',
    keyPlaceholder: 'sk-or-v1-...',
    keyHint: 'openrouter.ai → Keys',
    baseUrl: 'https://openrouter.ai/api/v1',
    models: [
      { id: 'anthropic/claude-sonnet-4-5',    name: 'Claude Sonnet 4.5',  description: '通过 OpenRouter 调用' },
      { id: 'openai/gpt-4o',                  name: 'GPT-4o',             description: '通过 OpenRouter 调用' },
      { id: 'google/gemini-2.0-flash-001',    name: 'Gemini 2.0 Flash',   description: '通过 OpenRouter 调用' },
      { id: 'deepseek/deepseek-chat-v3-0324', name: 'DeepSeek V3',        description: '通过 OpenRouter 调用' },
      { id: 'meta-llama/llama-3.3-70b-instruct', name: 'Llama 3.3 70B',  description: '开源，免费可用' },
    ],
  },

  siliconflow: {
    name: '硅基流动 (SiliconFlow)',
    logo: '💎',
    badge: '聚合平台',
    keyPlaceholder: 'sk-...',
    keyHint: 'cloud.siliconflow.cn → API Keys',
    baseUrl: 'https://api.siliconflow.cn/v1',
    models: [
      { id: 'deepseek-ai/DeepSeek-V3',              name: 'DeepSeek V3',       description: '国产最强，性价比高' },
      { id: 'deepseek-ai/DeepSeek-R1',              name: 'DeepSeek R1',       description: '深度推理' },
      { id: 'Qwen/Qwen2.5-72B-Instruct',            name: 'Qwen2.5 72B',       description: '通义大杯，中文强' },
      { id: 'THUDM/glm-4-9b-chat',                  name: 'GLM-4 9B',          description: '清华智谱，轻量' },
      { id: 'meta-llama/Meta-Llama-3.1-70B-Instruct', name: 'Llama 3.1 70B', description: '开源旗舰' },
    ],
  },

  groq: {
    name: 'Groq',
    logo: '⚡',
    badge: '极速推理',
    keyPlaceholder: 'gsk_...',
    keyHint: 'console.groq.com → API Keys',
    baseUrl: 'https://api.groq.com/openai/v1',
    models: [
      { id: 'llama-3.3-70b-versatile',  name: 'Llama 3.3 70B',   description: '速度极快，免费额度高' },
      { id: 'llama-3.1-8b-instant',     name: 'Llama 3.1 8B',    description: '最快响应，适合简单任务' },
      { id: 'mixtral-8x7b-32768',       name: 'Mixtral 8x7B',    description: '长上下文，均衡' },
      { id: 'gemma2-9b-it',             name: 'Gemma 2 9B',       description: 'Google 开源，轻量' },
    ],
  },

  // ─── 自定义平台 ──────────────────────────────────────────────
  custom: {
    name: '自定义平台',
    logo: '🔧',
    badge: '自定义',
    keyPlaceholder: '你的 API Key',
    keyHint: '任何 OpenAI 兼容接口均可接入',
    baseUrl: '',
    models: [],
    isCustom: true,
  },
}
