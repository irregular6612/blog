import fs from "node:fs"
import path from "node:path"
import { BODY_FORMAT_LABELS, type BodyFormat, type PaperManagement } from "./paperBody"
import type { KeywordGraphInput } from "./keywordGraph"

export interface PaperAssessment {
  slug: string
  format: BodyFormat
  management: PaperManagement
  upgrade_status: string
  topics: string[]
  signals: Record<string, string>
}

export interface PaperQuality {
  by_format: Record<string, number>
  planned_upgrades: number
  protected_current_v3: number
}

export interface WikiPapers {
  schema_version: "wiki-papers-v1"
  generated_at: string
  source_revision: string
  papers: PaperAssessment[]
  quality: PaperQuality
  graph: KeywordGraphInput
}

function invalid(field: string): never {
  throw new Error(
    `wiki-papers.json: invalid ${field}; regenerate with content/_tools/wiki_engine.py`,
  )
}

function object(value: unknown, field: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return invalid(field)
  return value as Record<string, unknown>
}

function text(value: unknown, field: string): string {
  if (typeof value !== "string" || !value) return invalid(field)
  return value
}

function count(value: unknown, field: string): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) return invalid(field)
  return value
}

function array(value: unknown, field: string): unknown[] {
  if (!Array.isArray(value)) return invalid(field)
  return value
}

export function parseWikiPapers(raw: unknown): WikiPapers {
  const root = object(raw, "root")
  if (root.schema_version !== "wiki-papers-v1") invalid("schema_version")
  const generatedAt = text(root.generated_at, "generated_at")
  if (!Number.isFinite(Date.parse(generatedAt))) invalid("generated_at")
  const seen = new Set<string>()
  const papers = array(root.papers, "papers").map((rawPaper): PaperAssessment => {
    const paper = object(rawPaper, "paper")
    const slug = text(paper.slug, "paper.slug")
    if (seen.has(slug)) invalid(`duplicate paper slug ${slug}`)
    seen.add(slug)
    const format = text(paper.format, "paper.format")
    if (!Object.hasOwn(BODY_FORMAT_LABELS, format)) invalid("paper.format")
    if (paper.management !== "driller" && paper.management !== "unconfirmed")
      invalid("paper.management")
    const signals: Record<string, string> = {}
    for (const [key, value] of Object.entries(object(paper.signals, "paper.signals"))) {
      if (typeof value !== "string") invalid(`paper.signals.${key}`)
      signals[key] = value
    }
    return {
      slug,
      format: format as BodyFormat,
      management: paper.management,
      upgrade_status: text(paper.upgrade_status, "paper.upgrade_status"),
      topics: array(paper.topics, "paper.topics").map((v) => text(v, "paper.topic")),
      signals,
    }
  })
  const rawQuality = object(root.quality, "quality")
  const byFormat: Record<string, number> = {}
  for (const [key, value] of Object.entries(object(rawQuality.by_format, "quality.by_format"))) {
    if (!Object.hasOwn(BODY_FORMAT_LABELS, key)) invalid("quality.by_format")
    byFormat[key] = count(value, `quality.by_format.${key}`)
  }
  const graph = object(root.graph, "graph")
  const nodeIds = new Set<string>()
  const nodes = array(graph.nodes, "graph.nodes").map((rawNode) => {
    const node = object(rawNode, "graph.node")
    const id = text(node.id, "graph.node.id")
    if (nodeIds.has(id)) invalid(`duplicate graph node ${id}`)
    nodeIds.add(id)
    return { id, count: count(node.count, "graph.node.count") }
  })
  const edges = array(graph.edges, "graph.edges").map((rawEdge) => {
    const edge = object(rawEdge, "graph.edge")
    const s = count(edge.s, "graph.edge.s")
    const t = count(edge.t, "graph.edge.t")
    const w = count(edge.w, "graph.edge.w")
    if (s >= nodes.length || t >= nodes.length || s === t || w === 0) invalid("graph.edge")
    return { s, t, w }
  })
  return {
    schema_version: "wiki-papers-v1",
    generated_at: generatedAt,
    source_revision: text(root.source_revision, "source_revision"),
    papers,
    quality: {
      by_format: byFormat,
      planned_upgrades: count(rawQuality.planned_upgrades, "quality.planned_upgrades"),
      protected_current_v3: count(rawQuality.protected_current_v3, "quality.protected_current_v3"),
    },
    graph: { nodes, edges },
  }
}

export function loadWikiPapers(contentDirectory: string): WikiPapers {
  const filename = path.join(contentDirectory, "_generated", "wiki-papers.json")
  if (!fs.existsSync(filename))
    throw new Error(
      `Missing ${filename}; generate it with content/_tools/wiki_engine.py before building`,
    )
  return parseWikiPapers(JSON.parse(fs.readFileSync(filename, "utf8")))
}

export function requirePaperAssessment(data: WikiPapers, slug: string): PaperAssessment {
  const assessment = data.papers.find((paper) => paper.slug === slug)
  if (!assessment) throw new Error(`wiki-papers.json: missing paper assessment for ${slug}`)
  return assessment
}
