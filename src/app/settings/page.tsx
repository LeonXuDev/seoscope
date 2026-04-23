'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { PROVIDERS, type Provider } from '@/lib/providers'

interface SettingsState {
  provider: Provider
  model: string
  providerKeys: Record<string, { configured: boolean; preview: string | null }>
  customName: string
  customBaseUrl: string
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingsState | null>(null)
  const [selectedProvider, setSelectedProvider] = useState<Provider>('anthropic')
  const [selectedModel, setSelectedModel] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [customName, setCustomName] = useState('')
  const [customBaseUrl, setCustomBaseUrl] = useState('')
  const [customModel, setCustomModel] = useState('')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<Provider | null>(null)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ success: boolean; provider: string; model?: string; latencyMs?: number; reply?: string; error?: string } | null>(null)

  async function loadSettings() {
    const data: SettingsState = await fetch('/api/settings').then(r => r.json())
    setSettings(data)
    setSelectedProvider(data.provider)
    setSelectedModel(data.model)
    setCustomName(data.customName)
    setCustomBaseUrl(data.customBaseUrl)
  }

  useEffect(() => { loadSettings() }, [])

  async function handleTest() {
    setTesting(true)
    setTestResult(null)
    try {
      const model = selectedProvider === 'custom' ? customModel : selectedModel
      const body: Record<string, string> = { provider: selectedProvider, model }
      if (apiKey.trim()) body.apiKey = apiKey
      if (selectedProvider === 'custom') body.customBaseUrl = customBaseUrl
      const res = await fetch('/api/settings/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      setTestResult(data)
    } catch {
      setTestResult({ success: false, provider: '', error: '网络错误' })
    } finally {
      setTesting(false)
    }
  }

  function selectProvider(p: Provider) {
    setSelectedProvider(p)
    const cfg = PROVIDERS[p]
    setSelectedModel(cfg.models[1]?.id ?? cfg.models[0]?.id ?? '')
    setApiKey('')
    setMessage(null)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setMessage(null)
    const model = selectedProvider === 'custom' ? customModel : selectedModel
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: selectedProvider,
          model,
          apiKey,
          customName: selectedProvider === 'custom' ? customName : undefined,
          customBaseUrl: selectedProvider === 'custom' ? customBaseUrl : undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setMessage({ type: 'error', text: data.error ?? '保存失败' })
      } else {
        setMessage({ type: 'success', text: '设置已保存' })
        setApiKey('')
        await loadSettings()
      }
    } catch {
      setMessage({ type: 'error', text: '网络错误，请重试' })
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(p: Provider, e: React.MouseEvent) {
    e.stopPropagation()
    if (!confirm(`确定删除 ${PROVIDERS[p].name} 的 API Key 吗？`)) return
    setDeleting(p)
    try {
      await fetch('/api/settings', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: p }),
      })
      await loadSettings()
    } finally {
      setDeleting(null)
    }
  }

  const providerConfig = PROVIDERS[selectedProvider]
  const isCustom = providerConfig?.isCustom

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <div className="max-w-2xl mx-auto px-6 py-12">

        {/* Header */}
        <div className="flex items-center gap-4 mb-10">
          <Link href="/" className="text-gray-400 hover:text-white transition-colors text-sm">← 返回</Link>
          <div>
            <h1 className="text-2xl font-bold">设置</h1>
            <p className="text-sm text-gray-400">选择 AI 模型和配置 API Key</p>
          </div>
        </div>

        <div className="bg-gray-900 rounded-xl p-6 mb-4">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">选择 AI 提供商</h2>

          {/* Provider Grid */}
          <div className="grid grid-cols-2 gap-2 mb-6">
            {(Object.keys(PROVIDERS) as Provider[]).map(p => {
              const cfg = PROVIDERS[p]
              const keyStatus = settings?.providerKeys[p]
              return (
                <div
                  key={p}
                  onClick={() => selectProvider(p)}
                  className={`relative p-3 rounded-lg border text-left transition-all group cursor-pointer ${
                    selectedProvider === p
                      ? 'border-green-400 bg-green-400/10'
                      : 'border-gray-700 hover:border-gray-500 bg-gray-800'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-lg">{cfg.logo}</span>
                    {cfg.badge && (
                      <span className="text-xs text-gray-500 bg-gray-700 px-1.5 py-0.5 rounded">{cfg.badge}</span>
                    )}
                    <div className="ml-auto flex items-center gap-1.5">
                      {keyStatus?.configured && (
                        <>
                          <span className="w-2 h-2 rounded-full bg-green-400 shrink-0" title="已配置" />
                          <button
                            onClick={(e) => handleDelete(p, e)}
                            disabled={deleting === p}
                            className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-300 transition-all text-xs px-1.5 py-0.5 rounded hover:bg-red-400/10"
                            title="删除 Key"
                          >
                            {deleting === p ? '...' : '删除'}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  <p className="text-xs font-medium text-white leading-tight">{cfg.name}</p>
                </div>
              )
            })}
          </div>

          {/* Form */}
          <form onSubmit={handleSave} className="space-y-4">

            {/* Custom platform fields */}
            {isCustom && (
              <>
                <div>
                  <label className="block text-sm text-gray-400 mb-2">平台名称</label>
                  <input
                    type="text"
                    value={customName}
                    onChange={e => setCustomName(e.target.value)}
                    placeholder="例如：我的私有部署"
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white text-sm placeholder-gray-600 focus:outline-none focus:border-green-400 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-2">Base URL <span className="text-gray-600 text-xs">（OpenAI 兼容接口地址）</span></label>
                  <input
                    type="url"
                    value={customBaseUrl}
                    onChange={e => setCustomBaseUrl(e.target.value)}
                    placeholder="https://your-api.com/v1"
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white font-mono text-sm placeholder-gray-600 focus:outline-none focus:border-green-400 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-2">模型 ID</label>
                  <input
                    type="text"
                    value={customModel}
                    onChange={e => setCustomModel(e.target.value)}
                    placeholder="例如：gpt-4o 或 your-custom-model"
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white font-mono text-sm placeholder-gray-600 focus:outline-none focus:border-green-400 transition-colors"
                  />
                </div>
              </>
            )}

            {/* Model selector for non-custom */}
            {!isCustom && providerConfig?.models.length > 0 && (
              <div>
                <label className="block text-sm text-gray-400 mb-2">模型选择</label>
                <select
                  value={selectedModel}
                  onChange={e => setSelectedModel(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-green-400 transition-colors"
                >
                  {providerConfig.models.map(m => (
                    <option key={m.id} value={m.id}>
                      {m.name} — {m.description}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* API Key */}
            <div>
              <label className="block text-sm text-gray-400 mb-2">
                API Key
                {settings?.providerKeys[selectedProvider]?.configured && (
                  <span className="ml-2 text-xs text-green-400">
                    当前：{settings.providerKeys[selectedProvider].preview}（留空保持不变）
                  </span>
                )}
              </label>
              <input
                type="password"
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
                placeholder={providerConfig?.keyPlaceholder}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white font-mono text-sm placeholder-gray-600 focus:outline-none focus:border-green-400 transition-colors"
              />
              {!isCustom && (
                <p className="mt-1.5 text-xs text-gray-500">获取方式：{providerConfig?.keyHint}</p>
              )}
            </div>

            {message && (
              <p className={`text-sm ${message.type === 'success' ? 'text-green-400' : 'text-red-400'}`}>
                {message.text}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full bg-green-400 text-gray-950 font-semibold py-3 rounded-lg hover:bg-green-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {saving ? '保存中...' : '保存设置'}
            </button>
          </form>
        </div>

        {/* Current config summary */}
        {settings && (
          <div className="bg-gray-900 rounded-xl p-5 mb-4">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">当前配置</h2>
            <div className="flex items-center gap-3">
              <span className="text-2xl">{PROVIDERS[settings.provider]?.logo}</span>
              <div>
                <p className="text-white font-medium">
                  {settings.provider === 'custom' && settings.customName
                    ? settings.customName
                    : PROVIDERS[settings.provider]?.name}
                </p>
                <p className="text-sm text-gray-400">{settings.model}</p>
                {settings.provider === 'custom' && settings.customBaseUrl && (
                  <p className="text-xs text-gray-500 font-mono">{settings.customBaseUrl}</p>
                )}
              </div>
              <span className={`ml-auto text-xs px-2 py-1 rounded-full border ${
                settings.providerKeys[settings.provider]?.configured
                  ? 'bg-green-400/10 text-green-400 border-green-400/20'
                  : 'bg-red-400/10 text-red-400 border-red-400/20'
              }`}>
                {settings.providerKeys[settings.provider]?.configured ? '✓ Key 已配置' : '⚠ 未配置 Key'}
              </span>
            </div>
          </div>
        )}

        {/* Connection Test */}
        <div className="bg-gray-900 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">连接测试</h2>
              <p className="text-xs text-gray-600 mt-1">验证当前配置的 Key 是否可以正常调用</p>
            </div>
            <button
              onClick={handleTest}
              disabled={testing}
              className="bg-gray-800 border border-gray-700 text-white text-sm font-medium px-4 py-2 rounded-lg hover:border-gray-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
            >
              {testing ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  测试中...
                </>
              ) : '🔌 测试连接'}
            </button>
          </div>

          {testResult && (
            <div className={`rounded-lg p-4 border ${
              testResult.success
                ? 'bg-green-400/5 border-green-400/20'
                : 'bg-red-400/5 border-red-400/20'
            }`}>
              {testResult.success ? (
                <div className="space-y-1">
                  <p className="text-green-400 font-medium text-sm">✅ 连接成功</p>
                  <div className="flex flex-wrap gap-4 text-xs text-gray-400 mt-2">
                    <span>Provider：{testResult.provider}</span>
                    {testResult.model && <span className="font-mono">{testResult.model}</span>}
                    {testResult.latencyMs && <span>响应时间：{testResult.latencyMs} ms</span>}
                    {testResult.reply && <span>模型回复：{testResult.reply}</span>}
                  </div>
                </div>
              ) : (
                <div>
                  <p className="text-red-400 font-medium text-sm">❌ 连接失败</p>
                  <p className="text-xs text-gray-400 mt-1.5 font-mono break-all">{testResult.error}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
