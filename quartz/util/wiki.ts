import fs from "node:fs"
import path from "node:path"
import { TOP_CATEGORIES, type PaperRecord } from "./papers"
import { buildKeywordGraph, createKeywordCanonicalizer, topicKeywords } from "./keywordGraph"
import type { KeywordGraph } from "./keywordGraph"

export interface HealthBucket {
  issueCount: number
  affectedNotes: number
  byCode: Record<string, number>
}

export interface WikiSummary {
  schemaVersion: string
  generatedAt: string
  sourceRevision: string
  notes: {
    total: number
    byType: Record<string, number>
    byDomain: Record<string, number>
  }
  papers: {
    prereadV2Count: number
    byProfile: Record<string, number>
    bySourceCoverage: Record<string, number>
    byReadingDecision: Record<string, number>
  }
  legacy: {
    qualityStatusUnset: number
    paperProfileUnset: number
    paperSourceCoverageUnset: number
    paperReadingDecisionUnset: number
  }
  schemaDrift: {
    missingDeclaredType: number
    invalidDeclaredTypes: Record<string, number>
  }
  health: {
    broken: HealthBucket
    metadata: HealthBucket
    unwired: HealthBucket
    contentReview: HealthBucket
    stale: HealthBucket
    overallAffectedNotes: number
  }
}

type JsonObject = Record<string, unknown>

function object(raw: unknown): JsonObject {
  return raw != null && typeof raw === "object" && !Array.isArray(raw) ? (raw as JsonObject) : {}
}

function number(raw: unknown): number {
  return typeof raw === "number" && Number.isFinite(raw) ? raw : 0
}

function string(raw: unknown, fallback = ""): string {
  return typeof raw === "string" && raw.length > 0 ? raw : fallback
}

function numberMap(raw: unknown): Record<string, number> {
  const result: Record<string, number> = {}
  for (const [key, value] of Object.entries(object(raw))) {
    if (typeof value === "number" && Number.isFinite(value)) result[key] = value
  }
  return result
}

function healthBucket(raw: unknown): HealthBucket {
  const value = object(raw)
  return {
    issueCount: number(value.issue_count),
    affectedNotes: number(value.affected_notes),
    byCode: numberMap(value.by_code),
  }
}

export function normalizeWikiSummary(raw: unknown): WikiSummary {
  const root = object(raw)
  const notes = object(root.notes)
  const papers = object(root.papers)
  const legacy = object(root.legacy)
  const drift = object(root.schema_drift)
  const health = object(root.health)
  return {
    schemaVersion: string(root.schema_version, "wiki-public-v1"),
    generatedAt: string(root.generated_at),
    sourceRevision: string(root.source_revision, "local"),
    notes: {
      total: number(notes.total),
      byType: numberMap(notes.by_type),
      byDomain: numberMap(notes.by_domain),
    },
    papers: {
      prereadV2Count: number(papers.preread_v2_count),
      byProfile: numberMap(papers.by_profile),
      bySourceCoverage: numberMap(papers.by_source_coverage),
      byReadingDecision: numberMap(papers.by_reading_decision),
    },
    legacy: {
      qualityStatusUnset: number(legacy.quality_status_unset),
      paperProfileUnset: number(legacy.paper_profile_unset),
      paperSourceCoverageUnset: number(legacy.paper_source_coverage_unset),
      paperReadingDecisionUnset: number(legacy.paper_reading_decision_unset),
    },
    schemaDrift: {
      missingDeclaredType: number(drift.missing_declared_type),
      invalidDeclaredTypes: numberMap(drift.invalid_declared_types),
    },
    health: {
      broken: healthBucket(health.broken),
      metadata: healthBucket(health.metadata),
      unwired: healthBucket(health.unwired),
      contentReview: healthBucket(health.content_review),
      stale: healthBucket(health.stale),
      overallAffectedNotes: number(health.overall_affected_notes),
    },
  }
}

export function loadWikiSummary(contentDirectory: string): WikiSummary {
  const summaryPath = path.join(contentDirectory, "_generated", "wiki-summary.json")
  return normalizeWikiSummary(JSON.parse(fs.readFileSync(summaryPath, "utf8")))
}

// ---------------------------------------------------------------------------
// Dashboard model for /wiki: summary aggregates + per-paper rows and charts.
// ---------------------------------------------------------------------------

export type PaperStatusKey = "done" | "prog" | "todo"
export type PaperDepth = 0 | 1 | 2 | 3

export interface WikiPaperInput extends PaperRecord {
  venue?: string
}

export interface WikiPaperRow {
  slug: string
  title: string
  author: string
  year: number | null
  venue: string
  category: string
  depth: PaperDepth
  status: PaperStatusKey
  review: string | null
  topics: string[]
}

export interface FacetCount {
  key: string
  label: string
  count: number
}

export interface MonthCount {
  month: number
  count: number
}

export interface DomainChart {
  top: { key: string; count: number }[]
  otherDomains: number
  otherCount: number
  domainCount: number
}

export interface WikiDashboardData {
  summary: WikiSummary
  builtOn: string
  papersTotal: number
  reviewedThisMonth: number
  reviewYear: number
  reviewsThisYear: number
  reviewMonths: MonthCount[]
  depthTouched: number
  depth: FacetCount[]
  categories: FacetCount[]
  statuses: FacetCount[]
  domains: DomainChart
  graph: KeywordGraph
  rows: WikiPaperRow[]
}

export const STATUS_LABELS: Record<PaperStatusKey, string> = {
  done: "완료",
  prog: "읽는 중",
  todo: "시작 전",
}

export const DEPTH_LABELS: Record<Exclude<PaperDepth, 0>, string> = {
  3: "Full paper",
  2: "Summary",
  1: "Abstract",
}

export function statusKey(status: PaperRecord["status"]): PaperStatusKey {
  if (status === "Done") return "done"
  if (status === "In progress") return "prog"
  return "todo"
}

// Read-Depth arrives as an emoji label ("📖 Full paper", "📄 Summary",
// "📜 Abstract", "📕 Unread") or "복수: a / b"; the deepest level wins.
export function depthLevel(readDepth: string): PaperDepth {
  const v = readDepth.toLowerCase()
  if (v.includes("full")) return 3
  if (v.includes("summary")) return 2
  if (v.includes("abstract")) return 1
  return 0
}

// "Benchmark/Evaluation" reads as "Benchmark" in chips and pills.
export function categoryLabel(category: string): string {
  return category.split("/")[0]
}

function ymd(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function compareRows(a: WikiPaperRow, b: WikiPaperRow): number {
  const ra = a.review ?? ""
  const rb = b.review ?? ""
  if (ra !== rb) return ra < rb ? 1 : -1
  return a.title.localeCompare(b.title)
}

export function domainChart(byDomain: Record<string, number>, top = 7): DomainChart {
  const sorted = Object.entries(byDomain)
    .map(([key, count]) => ({ key, count }))
    .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key))
  const rest = sorted.slice(top)
  return {
    top: sorted.slice(0, top),
    otherDomains: rest.length,
    otherCount: rest.reduce((sum, d) => sum + d.count, 0),
    domainCount: sorted.length,
  }
}

// Monthly review counts for `year`, from the first month with a review up to
// `lastMonth` (the build month). Falls back to just `lastMonth` when empty.
export function reviewMonths(
  reviews: (string | null)[],
  year: number,
  lastMonth: number,
): MonthCount[] {
  const counts = new Array<number>(13).fill(0)
  for (const r of reviews) {
    if (!r || !r.startsWith(`${year}-`)) continue
    const m = Number(r.slice(5, 7))
    if (m >= 1 && m <= lastMonth) counts[m]++
  }
  let first = 1
  while (first < lastMonth && counts[first] === 0) first++
  const out: MonthCount[] = []
  for (let m = first; m <= lastMonth; m++) out.push({ month: m, count: counts[m] })
  return out
}

export function buildWikiDashboardData(
  summary: WikiSummary,
  records: WikiPaperInput[],
  now: Date,
): WikiDashboardData {
  const canonical = createKeywordCanonicalizer(records.map((r) => r.topic))
  const rows: WikiPaperRow[] = records
    .map((r) => ({
      slug: r.slug,
      title: r.title,
      author: r.author === "—" ? "" : r.author,
      year: r.year,
      venue: r.venue ?? "",
      category: r.category,
      depth: depthLevel(r.readDepth),
      status: statusKey(r.status),
      review: r.reviewDate,
      topics: topicKeywords(r.topic, canonical),
    }))
    .sort(compareRows)

  const builtOn = ymd(now)
  const year = now.getFullYear()
  const month = now.getMonth() + 1
  const thisMonth = builtOn.slice(0, 7)
  const months = reviewMonths(
    rows.map((r) => r.review),
    year,
    month,
  )

  const count = (pred: (r: WikiPaperRow) => boolean) => rows.filter(pred).length
  const depth: FacetCount[] = ([3, 2, 1] as const).map((d) => ({
    key: String(d),
    label: DEPTH_LABELS[d],
    count: count((r) => r.depth === d),
  }))
  const statuses: FacetCount[] = (["done", "prog", "todo"] as const).map((key) => ({
    key,
    label: STATUS_LABELS[key],
    count: count((r) => r.status === key),
  }))
  const categoryKeys = [...TOP_CATEGORIES, "Other"]
  const categories: FacetCount[] = categoryKeys
    .map((key) => ({ key, label: categoryLabel(key), count: count((r) => r.category === key) }))
    .filter((c) => c.count > 0)
    .sort((a, b) => {
      if (a.key === "Other") return 1
      if (b.key === "Other") return -1
      return b.count - a.count
    })

  return {
    summary,
    builtOn,
    papersTotal: rows.length,
    reviewedThisMonth: count((r) => (r.review ?? "").startsWith(thisMonth)),
    reviewYear: year,
    reviewsThisYear: months.reduce((sum, m) => sum + m.count, 0),
    reviewMonths: months,
    depthTouched: count((r) => r.depth > 0),
    depth,
    categories,
    statuses,
    domains: domainChart(summary.notes.byDomain),
    graph: buildKeywordGraph(records, { top: 34, minEdge: 2 }),
    rows,
  }
}

declare module "vfile" {
  interface DataMap {
    wikiData: WikiDashboardData
  }
}
