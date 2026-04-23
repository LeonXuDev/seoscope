'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import type { AuditRecord } from '@/types'

export default function Home() {
  const router = useRouter()
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [history, setHistory] = useState<AuditRecord[]>([])
  useEffect(() => {
    fetch('/api/history').then(r => r.json()).then(setHistory).catch(() => {})
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!url.startsWith('http')) {
      setError('请输入以 http 或 https 开头的完整网址')
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? '请求失败')
        return
      }
      router.push(`/results/${data.id}`)
    } catch {
      setError('网络错误，请重试')
    } finally {
      setLoading(false)
    }
  }

  function statusLabel(status: AuditRecord['status']) {
    switch (status) {
      case 'pending': return <span className="text-yellow-400">等待中</span>
      case 'running': return <span className="text-blue-400">分析中</span>
      case 'completed': return <span className="text-green-400">已完成</span>
      case 'failed': return <span className="text-red-400">失败</span>
    }
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <div className="max-w-4xl mx-auto px-6 py-12">
        {/* Nav */}
        <div className="flex gap-2 mb-8">
          <a href="/" className="flex items-center gap-2 px-4 py-2 rounded-lg bg-green-400/10 border border-green-400/30 text-green-400 text-sm font-medium">
            🔍 SEO 诊断
          </a>
          <a href="/keywords" className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-800 border border-gray-700 text-gray-400 hover:text-white hover:border-gray-500 text-sm font-medium transition-colors">
            🔑 关键词研究
          </a>
        </div>

        {/* Header */}
        <div className="flex items-center gap-3 mb-10">
          <div className="w-8 h-8 rounded-lg bg-green-400 flex items-center justify-center">
            <svg className="w-5 h-5 text-gray-950" fill="currentColor" viewBox="0 0 20 20">
              <path d="M9 4.804A7.968 7.968 0 005.5 4c-1.255 0-2.443.29-3.5.804v10A7.969 7.969 0 015.5 14c1.669 0 3.218.51 4.5 1.385A7.962 7.962 0 0114.5 14c1.255 0 2.443.29 3.5.804v-10A7.968 7.968 0 0014.5 4c-1.255 0-2.443.29-3.5.804V12a1 1 0 11-2 0V4.804z" />
            </svg>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">SEOScope</h1>
            <p className="text-sm text-gray-400">SEO 诊断工具</p>
          </div>
          <a href="/settings" className="ml-auto text-gray-400 hover:text-white transition-colors p-2 rounded-lg hover:bg-gray-800" title="设置">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </a>
        </div>

        {/* Input Card */}
        <div className="bg-gray-900 rounded-xl p-6 mb-8">
          <h2 className="text-lg font-semibold text-white mb-4">开始诊断</h2>
          <form onSubmit={handleSubmit} className="flex gap-3">
            <input
              type="text"
              value={url}
              onChange={e => setUrl(e.target.value)}
              placeholder="请输入网站地址，例如 https://example.com"
              className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-green-400 transition-colors"
            />
            <button
              type="submit"
              disabled={loading || !url}
              className="bg-green-400 text-gray-950 font-semibold px-6 py-3 rounded-lg hover:bg-green-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
            >
              {loading ? '提交中...' : '开始诊断'}
            </button>
          </form>
          {error && <p className="mt-3 text-red-400 text-sm">{error}</p>}
        </div>

        {/* History */}
        <div className="bg-gray-900 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-white mb-4">最近诊断记录</h2>
          {history.length === 0 ? (
            <p className="text-gray-500 text-sm">暂无诊断记录</p>
          ) : (
            <div className="divide-y divide-gray-800">
              {history.map(record => (
                <div key={record.id} className="py-3 flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-medium truncate">{record.targetUrl}</p>
                    <p className="text-gray-500 text-xs mt-0.5">
                      {new Date(record.createdAt).toLocaleString('zh-CN')}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    {record.status === 'completed' && (
                      <span className="text-green-400 font-semibold text-sm">{record.overallScore} 分</span>
                    )}
                    <span className="text-sm">{statusLabel(record.status)}</span>
                    <a
                      href={`/results/${record.id}`}
                      className="text-xs text-green-400 hover:text-green-300 border border-green-400 hover:border-green-300 px-3 py-1 rounded-md transition-colors"
                    >
                      查看报告
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
