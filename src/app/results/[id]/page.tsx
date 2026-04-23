'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams } from 'next/navigation'
import type { AuditRecord, SeoReport } from '@/types'

function markdownToHtml(md: string): string {
  return md
    .replace(/^# (.*)/gm, '<h1 class="text-2xl font-bold text-white mt-6 mb-3">$1</h1>')
    .replace(/^## (.*)/gm, '<h2 class="text-xl font-semibold text-green-400 mt-5 mb-2">$1</h2>')
    .replace(/^### (.*)/gm, '<h3 class="text-lg font-medium text-gray-200 mt-4 mb-1">$1</h3>')
    .replace(/\*\*(.*?)\*\*/gm, '<strong class="text-white font-semibold">$1</strong>')
    .replace(/^- \[ \] (.*)/gm, '<li class="flex gap-2 text-gray-300">☐ $1</li>')
    .replace(/^- (.*)/gm, '<li class="text-gray-300 ml-4">• $1</li>')
    .replace(/\n\n/g, '</p><p class="text-gray-400 my-2">')
    .replace(/^(?!<[h|l|p])/gm, '<p class="text-gray-400">')
}

function ScoreCircle({ score }: { score: number }) {
  const radius = 54
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (score / 100) * circumference
  const color = score >= 80 ? '#4ade80' : score >= 60 ? '#facc15' : '#f87171'

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-36 h-36">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r={radius} fill="none" stroke="#1f2937" strokeWidth="10" />
          <circle
            cx="60" cy="60" r={radius} fill="none"
            stroke={color} strokeWidth="10"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 0.8s ease' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold text-white">{score}</span>
          <span className="text-xs text-gray-400">/ 100</span>
        </div>
      </div>
      <p className="mt-2 text-sm text-gray-400">总体评分</p>
    </div>
  )
}

export default function ResultsPage() {
  const params = useParams()
  const id = params.id as string

  const [record, setRecord] = useState<AuditRecord | null>(null)
  const [error, setError] = useState('')

  const fetchRecord = useCallback(async () => {
    try {
      const res = await fetch(`/api/audit/${id}`)
      if (!res.ok) {
        setError('未找到该诊断记录')
        return
      }
      const data: AuditRecord = await res.json()
      setRecord(data)
      return data
    } catch {
      setError('加载失败，请刷新重试')
    }
  }, [id])

  useEffect(() => {
    fetchRecord()
  }, [fetchRecord])

  useEffect(() => {
    if (!record) return
    if (record.status !== 'pending' && record.status !== 'running') return

    const timer = setInterval(async () => {
      const updated = await fetchRecord()
      if (updated && updated.status !== 'pending' && updated.status !== 'running') {
        clearInterval(timer)
      }
    }, 3000)

    return () => clearInterval(timer)
  }, [record, fetchRecord])

  const report: SeoReport | null = record?.reportJson ? JSON.parse(record.reportJson) : null

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <div className="max-w-4xl mx-auto px-6 py-12">
        {/* Back link */}
        <a href="/" className="inline-flex items-center gap-2 text-gray-400 hover:text-white text-sm mb-8 transition-colors">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          返回
        </a>

        <h1 className="text-2xl font-bold text-white mb-8">SEO 诊断报告</h1>

        {error && (
          <div className="bg-red-900/30 border border-red-500 rounded-xl p-6 text-red-400">
            {error}
          </div>
        )}

        {!error && !record && (
          <div className="flex items-center gap-3 text-gray-400">
            <div className="w-5 h-5 border-2 border-gray-600 border-t-green-400 rounded-full animate-spin" />
            加载中...
          </div>
        )}

        {record && (
          <>
            {/* Summary card */}
            <div className="bg-gray-900 rounded-xl p-6 mb-6 flex flex-col sm:flex-row gap-8 items-start sm:items-center">
              {record.status === 'completed' && report ? (
                <ScoreCircle score={record.overallScore} />
              ) : (
                <div className="w-36 h-36 flex items-center justify-center">
                  <div className="w-10 h-10 border-2 border-gray-600 border-t-green-400 rounded-full animate-spin" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">目标网址</p>
                <p className="text-green-400 font-medium break-all mb-4">{record.targetUrl}</p>
                <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">创建时间</p>
                <p className="text-gray-300 text-sm">{new Date(record.createdAt).toLocaleString('zh-CN')}</p>
              </div>
            </div>

            {/* Status: running / pending */}
            {(record.status === 'pending' || record.status === 'running') && (
              <div className="bg-gray-900 rounded-xl p-8 flex flex-col items-center gap-4">
                <div className="w-10 h-10 border-2 border-gray-600 border-t-green-400 rounded-full animate-spin" />
                <p className="text-gray-400 text-lg">正在分析中...</p>
                <p className="text-gray-600 text-sm">每 3 秒自动刷新</p>
              </div>
            )}

            {/* Status: failed */}
            {record.status === 'failed' && (
              <div className="bg-red-900/30 border border-red-500 rounded-xl p-6">
                <h2 className="text-red-400 font-semibold mb-2">诊断失败</h2>
                <p className="text-gray-400 text-sm">{record.errorMessage ?? '未知错误'}</p>
              </div>
            )}

            {/* Status: completed */}
            {record.status === 'completed' && report && (
              <div className="bg-gray-900 rounded-xl p-6">
                <div
                  className="prose-sm max-w-none"
                  dangerouslySetInnerHTML={{ __html: markdownToHtml(report.reportMarkdown) }}
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
