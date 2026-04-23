import { callLLM } from '@/lib/llm'
import type { AnalyzerResult, Issue } from '@/types'

export async function generateReport(
  targetUrl: string,
  results: AnalyzerResult[],
  overallScore: number
): Promise<string> {
  const allIssues: Issue[] = results.flatMap(r => r.issues)
  const criticalIssues = allIssues.filter(i => i.severity === 'critical')
  const highIssues = allIssues.filter(i => i.severity === 'high')
  const mediumLowIssues = allIssues.filter(i => i.severity === 'medium' || i.severity === 'low')
  const allStrengths = results.flatMap(r => r.strengths)
  const moduleScores = results.map(r => `${r.module}: ${r.score}/100`).join(', ')
  const date = new Date().toLocaleDateString('zh-CN')

  const systemPrompt = `你是一位专业的SEO顾问，专门帮助外贸独立站提升搜索排名。
请根据提供的诊断数据，生成一份专业、易读的中文SEO诊断报告。
报告风格：专业但通俗，每个问题都要说明为什么重要、怎么修复、预期效果。
使用Markdown格式，内容务必具体实用。`

  const userPrompt = `网站：${targetUrl}
综合评分：${overallScore}/100（各模块：${moduleScores}）
诊断日期：${date}

紧急问题（${criticalIssues.length}个）：
${criticalIssues.map(i => `- ${i.title}: ${i.description} | 修复：${i.howToFix}`).join('\n') || '无'}

重要问题（${highIssues.length}个）：
${highIssues.map(i => `- ${i.title}: ${i.description} | 修复：${i.howToFix}`).join('\n') || '无'}

优化建议（${mediumLowIssues.length}个）：
${mediumLowIssues.map(i => `- ${i.title}: ${i.howToFix}`).join('\n') || '无'}

已做好的地方：
${allStrengths.join('\n') || '待发现'}

请生成完整的SEO诊断报告，包含以下章节：

# SEO诊断报告 — ${targetUrl}
**综合评分：${overallScore}/100**  |  诊断日期：${date}

## 📊 概览
（2-3句总结网站SEO现状，给出整体判断）

## 🚨 紧急问题（必须立刻修复）
（每个critical问题：标题、为什么重要、修复步骤1/2/3、预期效果）

## ⚠️ 重要问题（本月内修复）
（每个high问题，同上格式）

## 💡 优化建议（有空就做）
（medium/low级别问题，简洁列表，每条一句话说明）

## ✅ 做得好的地方
（具体表扬已经做好的部分）

## 📋 下一步行动清单
（按优先级排列的具体待办事项，格式：- [ ] 任务描述）`

  return callLLM(userPrompt, systemPrompt, { maxTokens: 4096 })
}
