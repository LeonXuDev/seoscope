import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs'
import type { AuditRecord } from '@/types'

const DATA_DIR = path.join(process.cwd(), 'data')
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })

const db = new Database(path.join(DATA_DIR, 'seoscope.db'))

db.exec(`
  CREATE TABLE IF NOT EXISTS audits (
    id TEXT PRIMARY KEY,
    target_url TEXT NOT NULL,
    created_at TEXT NOT NULL,
    overall_score INTEGER DEFAULT 0,
    report_json TEXT,
    status TEXT DEFAULT 'pending',
    error_message TEXT
  );
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS keyword_searches (
    id TEXT PRIMARY KEY,
    seed_keyword TEXT NOT NULL,
    industry TEXT,
    created_at TEXT NOT NULL,
    result_json TEXT NOT NULL
  );
`)

export function createAudit(id: string, targetUrl: string): void {
  db.prepare(`
    INSERT INTO audits (id, target_url, created_at, status)
    VALUES (?, ?, ?, 'pending')
  `).run(id, targetUrl, new Date().toISOString())
}

export function updateAuditStatus(id: string, status: AuditRecord['status'], errorMessage?: string): void {
  db.prepare(`UPDATE audits SET status = ?, error_message = ? WHERE id = ?`)
    .run(status, errorMessage ?? null, id)
}

export function completeAudit(id: string, score: number, reportJson: string): void {
  db.prepare(`
    UPDATE audits SET status = 'completed', overall_score = ?, report_json = ? WHERE id = ?
  `).run(score, reportJson, id)
}

export function getAudit(id: string): AuditRecord | null {
  const row = db.prepare(`SELECT * FROM audits WHERE id = ?`).get(id) as any
  if (!row) return null
  return {
    id: row.id,
    targetUrl: row.target_url,
    createdAt: row.created_at,
    overallScore: row.overall_score,
    reportJson: row.report_json,
    status: row.status,
    errorMessage: row.error_message,
  }
}

export function getSetting(key: string): string | null {
  const row = db.prepare(`SELECT value FROM settings WHERE key = ?`).get(key) as any
  return row?.value ?? null
}

export function setSetting(key: string, value: string): void {
  db.prepare(`INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`)
    .run(key, value)
}

export function deleteSetting(key: string): void {
  db.prepare(`DELETE FROM settings WHERE key = ?`).run(key)
}

export interface KeywordSearchRecord {
  id: string
  seedKeyword: string
  industry: string | null
  createdAt: string
  resultJson: string
}

export function saveKeywordSearch(id: string, seedKeyword: string, industry: string | null, resultJson: string): void {
  db.prepare(`INSERT INTO keyword_searches (id, seed_keyword, industry, created_at, result_json) VALUES (?, ?, ?, ?, ?)`)
    .run(id, seedKeyword, industry ?? null, new Date().toISOString(), resultJson)
}

export function listKeywordSearches(): KeywordSearchRecord[] {
  const rows = db.prepare(`SELECT * FROM keyword_searches ORDER BY created_at DESC LIMIT 30`).all() as any[]
  return rows.map(r => ({ id: r.id, seedKeyword: r.seed_keyword, industry: r.industry, createdAt: r.created_at, resultJson: r.result_json }))
}

export function getKeywordSearch(id: string): KeywordSearchRecord | null {
  const row = db.prepare(`SELECT * FROM keyword_searches WHERE id = ?`).get(id) as any
  if (!row) return null
  return { id: row.id, seedKeyword: row.seed_keyword, industry: row.industry, createdAt: row.created_at, resultJson: row.result_json }
}

export function listAudits(): AuditRecord[] {
  const rows = db.prepare(`SELECT * FROM audits ORDER BY created_at DESC LIMIT 50`).all() as any[]
  return rows.map(row => ({
    id: row.id,
    targetUrl: row.target_url,
    createdAt: row.created_at,
    overallScore: row.overall_score,
    reportJson: row.report_json,
    status: row.status,
    errorMessage: row.error_message,
  }))
}
