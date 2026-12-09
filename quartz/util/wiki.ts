import fs from "node:fs"
import path from "node:path"
import { TOP_CATEGORIES, type PaperRecord } from "./papers"
import { layoutKeywordGraph } from "./keywordGraph"
import type { WikiPapers } from "./wikiPapers"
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

export interface WikiPaperInput extends PaperRecord {
  venue?: string
}

export interface WikiNoteRow {
  type: string
  slug: string
  title: string
  author: string
  year: number | null
  venue: string
  category: string
  topics: string[]
}

export interface FacetCount {
  key: string
  label: string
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
  categories: FacetCount[]
  domains: DomainChart
  graph: KeywordGraph
  rows: WikiNoteRow[]
}

// "Benchmark/Evaluation" reads as "Benchmark" in chips and pills.
export function categoryLabel(category: string): string {
  return category.split("/")[0]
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

export function buildWikiDashboardData(
  summary: WikiSummary,
  records: WikiPaperInput[],
  otherNotes: WikiNoteRow[],
  engine: WikiPapers,
): WikiDashboardData {
  const papers: WikiNoteRow[] = records.map((record) => ({
    type: "paper",
    slug: record.slug,
    title: record.title,
    author: record.author === "—" ? "" : record.author,
    year: record.year,
    venue: record.venue ?? "",
    category: record.category,
    topics: record.topics,
  }))
  const rows = [...papers, ...otherNotes].sort(
    (a, b) => (b.year ?? 0) - (a.year ?? 0) || a.title.localeCompare(b.title),
  )

  const categoryKeys = [...TOP_CATEGORIES, "Other"]
  const categories: FacetCount[] = categoryKeys
    .map((key) => ({
      key,
      label: categoryLabel(key),
      count: papers.filter((r) => r.category === key).length,
    }))
    .filter((c) => c.count > 0)
    .sort((a, b) => {
      if (a.key === "Other") return 1
      if (b.key === "Other") return -1
      return b.count - a.count
    })

  return {
    summary,
    categories,
    domains: domainChart(summary.notes.byDomain),
    graph: layoutKeywordGraph(engine.graph),
    rows,
  }
}

declare module "vfile" {
  interface DataMap {
    wikiData: WikiDashboardData
  }
}
