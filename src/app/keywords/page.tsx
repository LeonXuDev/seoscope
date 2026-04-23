'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import type { KeywordResult, TopicIdea, KeywordResponse } from '@/app/api/keywords/route'
import type { KeywordSearchRecord } from '@/db'

const INTENT_LABEL: Record<KeywordResult['intent'], { label: string; color: string }> = {
  informational:  { label: '信息类', color: 'text-blue-400 bg-blue-400/10 border-blue-400/20' },
  commercial:     { label: '商业类', color: 'text-purple-400 bg-purple-400/10 border-purple-400/20' },
  transactional:  { label: '交易类', color: 'text-green-400 bg-green-400/10 border-green-400/20' },
  navigational:   { label: '导航类', color: 'text-gray-400 bg-gray-400/10 border-gray-400/20' },
}

const DIFFICULTY_LABEL: Record<KeywordResult['difficulty'], { label: string; color: string }> = {
  low:    { label: '低', color: 'text-green-400' },
  medium: { label: '中', color: 'text-yellow-400' },
  high:   { label: '高', color: 'text-red-400' },
}

function B2BDots({ score }: { score: number }) {
  return (
    <div className="flex gap-0.5">
      {[1,2,3,4,5].map(i => (
        <span key={i} className={`w-2 h-2 rounded-full ${i <= score ? 'bg-green-400' : 'bg-gray-700'}`} />
      ))}
    </div>
  )
}

export default function KeywordsPage() {
  const [seedKeyword, setSeedKeyword] = useState('')
  const [industry, setIndustry] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<KeywordResponse | null>(null)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState<'keywords' | 'topics'>('topics')
  const [expandedTopic, setExpandedTopic] = useState<number | null>(0)
  const [history, setHistory] = useState<KeywordSearchRecord[]>([])
  const [showHistory, setShowHistory] = useState(false)

  useEffect(() => {
    fetch('/api/keywords/history').then(r => r.json()).then(setHistory).catch(() => {})
  }, [])

  function loadFromHistory(record: KeywordSearchRecord) {
    const data = JSON.parse(record.resultJson) as KeywordResponse
    setResult(data)
    setSeedKeyword(record.seedKeyword)
    setIndustry(record.industry ?? '')
    setActiveTab('topics')
    setExpandedTopic(0)
    setShowHistory(false)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!seedKeyword.trim()) return
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const res = await fetch('/api/keywords', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ seedKeyword: seedKeyword.trim(), industry: industry.trim() }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? '请求失败'); return }
      setResult(data)
      setExpandedTopic(0)
      fetch('/api/keywords/history').then(r => r.json()).then(setHistory).catch(() => {})
    } catch {
      setError('网络错误，请重试')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <div className="max-w-5xl mx-auto px-6 py-12">

        {/* Nav */}
        <div className="flex gap-2 mb-8">
          <Link href="/" className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-800 border border-gray-700 text-gray-400 hover:text-white hover:border-gray-500 text-sm font-medium transition-colors">
            🔍 SEO 诊断
          </Link>
          <Link href="/keywords" className="flex items-center gap-2 px-4 py-2 rounded-lg bg-green-400/10 border border-green-400/30 text-green-400 text-sm font-medium">
            🔑 关键词研究
          </Link>
        </div>

        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold">关键词研究</h1>
            <p className="text-sm text-gray-400">发现适合 B2B 外贸的 SEO 选题机会</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {history.length > 0 && (
              <button
                onClick={() => setShowHistory(v => !v)}
                className="text-gray-400 hover:text-white text-sm px-3 py-2 rounded-lg hover:bg-gray-800 transition-colors border border-gray-700 hover:border-gray-500"
              >
                📋 历史记录 ({history.length})
              </button>
            )}
          </div>
          <a href="/settings" className="text-gray-400 hover:text-white p-2 rounded-lg hover:bg-gray-800 transition-colors" title="设置">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </a>
        </div>

        {/* History Panel */}
        {showHistory && history.length > 0 && (
          <div className="bg-gray-900 rounded-xl p-4 mb-6">
            <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">历史分析记录</p>
            <div className="divide-y divide-gray-800">
              {history.map(record => (
                <div
                  key={record.id}
                  onClick={() => loadFromHistory(record)}
                  className="py-3 flex items-center gap-3 cursor-pointer hover:bg-gray-800/50 -mx-2 px-2 rounded-lg transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-mono truncate">{record.seedKeyword}</p>
                    {record.industry && <p className="text-xs text-gray-500 truncate">{record.industry}</p>}
                  </div>
                  <p className="text-xs text-gray-500 shrink-0">{new Date(record.createdAt).toLocaleString('zh-CN')}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <form onSubmit={handleSubmit} className="bg-gray-900 rounded-xl p-6 mb-6">
          <div className="flex gap-3 mb-3">
            <div className="flex-1">
              <label className="block text-xs text-gray-500 mb-1.5">种子关键词（英文）</label>
              <input
                value={seedKeyword}
                onChange={e => setSeedKeyword(e.target.value)}
                placeholder="例如：disposable facial towel / wax strips / cotton pads"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-green-400 transition-colors"
              />
            </div>
            <div className="w-64">
              <label className="block text-xs text-gray-500 mb-1.5">行业背景（可选）</label>
              <input
                value={industry}
                onChange={e => setIndustry(e.target.value)}
                placeholder="例如：美容耗材 B2B 供应商"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-green-400 transition-colors"
              />
            </div>
          </div>
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">会调用 Google 自动补全 + AI 分析，约 15-30 秒</p>
            <button
              type="submit"
              disabled={loading || !seedKeyword.trim()}
              className="bg-green-400 text-gray-950 font-semibold px-6 py-2.5 rounded-lg hover:bg-green-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? '分析中...' : '开始分析'}
            </button>
          </div>
          {error && <p className="mt-3 text-red-400 text-sm">{error}</p>}
        </form>

        {/* Loading */}
        {loading && (
          <div className="bg-gray-900 rounded-xl p-10 text-center">
            <div className="w-10 h-10 border-2 border-green-400 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-400 text-sm">正在获取搜索建议并分析 B2B 价值...</p>
          </div>
        )}

        {/* Results */}
        {result && !loading && (
          <>
            {/* Autocomplete hints */}
            {result.autocompleteHints.length > 0 && (
              <div className="bg-gray-900 rounded-xl p-5 mb-4">
                <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Google 真实搜索建议</p>
                <div className="flex flex-wrap gap-2">
                  {result.autocompleteHints.map(h => (
                    <span key={h}
                      onClick={() => setSeedKeyword(h)}
                      className="text-xs bg-gray-800 text-gray-300 border border-gray-700 px-3 py-1.5 rounded-full cursor-pointer hover:border-green-400 hover:text-green-400 transition-colors"
                    >
                      {h}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Tabs */}
            <div className="flex gap-1 mb-4 bg-gray-900 p-1 rounded-xl w-fit">
              <button
                onClick={() => setActiveTab('topics')}
                className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === 'topics' ? 'bg-green-400 text-gray-950' : 'text-gray-400 hover:text-white'}`}
              >
                📝 文章选题 ({result.topicIdeas.length})
              </button>
              <button
                onClick={() => setActiveTab('keywords')}
                className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === 'keywords' ? 'bg-green-400 text-gray-950' : 'text-gray-400 hover:text-white'}`}
              >
                🔍 关键词列表 ({result.keywords.length})
              </button>
            </div>

            {/* Topic Ideas */}
            {activeTab === 'topics' && (
              <div className="space-y-3">
                {result.topicIdeas.map((topic, i) => (
                  <div key={i} className="bg-gray-900 rounded-xl overflow-hidden">
                    <button
                      onClick={() => setExpandedTopic(expandedTopic === i ? null : i)}
                      className="w-full p-5 text-left flex items-start gap-4 hover:bg-gray-800/50 transition-colors"
                    >
                      <span className="w-7 h-7 rounded-lg bg-green-400/10 text-green-400 text-sm font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-white font-semibold leading-snug mb-1">{topic.title}</p>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs text-gray-500 font-mono bg-gray-800 px-2 py-0.5 rounded">
                            {topic.targetKeyword}
                          </span>
                          <span className="text-xs text-gray-500">{topic.contentFormat}</span>
                          <span className="text-xs text-gray-500">{topic.estimatedWords} 字</span>
                        </div>
                      </div>
                      <span className="text-gray-500 text-sm shrink-0">{expandedTopic === i ? '▲' : '▼'}</span>
                    </button>

                    {expandedTopic === i && (
                      <div className="px-5 pb-5 border-t border-gray-800">
                        <div className="pt-4 mb-4">
                          <p className="text-xs text-gray-500 uppercase tracking-wider mb-1.5">为什么对 B2B 有价值</p>
                          <p className="text-sm text-gray-300">{topic.whyB2B}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">文章大纲</p>
                          <ol className="space-y-1.5">
                            {topic.outline.map((h2, j) => (
                              <li key={j} className="flex items-start gap-3 text-sm text-gray-300">
                                <span className="text-green-400 font-mono text-xs mt-0.5 shrink-0">H2</span>
                                {h2}
                              </li>
                            ))}
                          </ol>
                        </div>
                        <div className="mt-4 flex gap-2">
                          <Link
                            href={`/write?title=${encodeURIComponent(topic.title)}&keyword=${encodeURIComponent(topic.targetKeyword)}&format=${encodeURIComponent(topic.contentFormat)}&outline=${encodeURIComponent(JSON.stringify(topic.outline))}`}
                            className="text-sm bg-green-400 text-gray-950 font-semibold px-4 py-2 rounded-lg hover:bg-green-300 transition-colors"
                          >
                            ✍️ 开始写这篇文章
                          </Link>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Keywords Table */}
            {activeTab === 'keywords' && (
              <div className="bg-gray-900 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-800">
                        <th className="text-left px-5 py-3 text-xs text-gray-500 uppercase tracking-wider font-medium">关键词</th>
                        <th className="text-left px-4 py-3 text-xs text-gray-500 uppercase tracking-wider font-medium">意图</th>
                        <th className="text-left px-4 py-3 text-xs text-gray-500 uppercase tracking-wider font-medium">B2B 价值</th>
                        <th className="text-left px-4 py-3 text-xs text-gray-500 uppercase tracking-wider font-medium">难度</th>
                        <th className="text-left px-4 py-3 text-xs text-gray-500 uppercase tracking-wider font-medium">月搜索量</th>
                        <th className="text-left px-4 py-3 text-xs text-gray-500 uppercase tracking-wider font-medium">内容角度</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800">
                      {result.keywords
                        .sort((a, b) => b.b2bPotential - a.b2bPotential)
                        .map((kw, i) => (
                          <tr key={i} className="hover:bg-gray-800/40 transition-colors">
                            <td className="px-5 py-3">
                              <span
                                onClick={() => setSeedKeyword(kw.keyword)}
                                className="font-mono text-white cursor-pointer hover:text-green-400 transition-colors"
                                title="点击深挖这个关键词"
                              >
                                {kw.keyword}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`text-xs px-2 py-0.5 rounded-full border ${INTENT_LABEL[kw.intent].color}`}>
                                {INTENT_LABEL[kw.intent].label}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <B2BDots score={kw.b2bPotential} />
                            </td>
                            <td className={`px-4 py-3 font-medium ${DIFFICULTY_LABEL[kw.difficulty].color}`}>
                              {DIFFICULTY_LABEL[kw.difficulty].label}
                            </td>
                            <td className="px-4 py-3 text-gray-400">{kw.volumeEstimate}</td>
                            <td className="px-4 py-3 text-gray-400 max-w-xs">{kw.contentAngle}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
