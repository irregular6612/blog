import test, { describe } from "node:test"
import assert from "node:assert/strict"
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import {
  buildWikiDashboardData,
  depthLevel,
  domainChart,
  loadWikiSummary,
  normalizeWikiSummary,
  reviewMonths,
  statusKey,
} from "./wiki"
import type { WikiPaperInput } from "./wiki"
import { extractPaperRecord } from "./papers"
import type { WikiPapers } from "./wikiPapers"

const raw = {
  schema_version: "wiki-public-v1",
  generated_at: "2026-08-02T12:00:00Z",
  source_revision: "abc123",
  notes: {
    total: 3,
    by_type: { paper: 2, concept: 1 },
    by_domain: { AI: 3 },
  },
  papers: {
    preread_v2_count: 1,
    by_profile: { empirical: 1, "legacy/unset": 1 },
    by_source_coverage: { fulltext: 1, "legacy/unset": 1 },
    by_reading_decision: { read: 1, "legacy/unset": 1 },
  },
  legacy: {
    quality_status_unset: 2,
    paper_profile_unset: 1,
    paper_source_coverage_unset: 1,
    paper_reading_decision_unset: 1,
  },
  schema_drift: {
    missing_declared_type: 0,
    invalid_declared_types: {},
  },
  health: {
    broken: { issue_count: 2, affected_notes: 1, by_code: { "LINK-BROKEN": 2 } },
    metadata: { issue_count: 0, affected_notes: 0, by_code: {} },
    unwired: { issue_count: 0, affected_notes: 0, by_code: {} },
    content_review: { issue_count: 0, affected_notes: 0, by_code: {} },
    stale: { issue_count: 0, affected_notes: 0, by_code: {} },
    overall_affected_notes: 1,
  },
}

describe("normalizeWikiSummary", () => {
  test("preserves the public aggregate contract", () => {
    const summary = normalizeWikiSummary(raw)
    assert.equal(summary.notes.total, 3)
    assert.equal(summary.health.broken.affectedNotes, 1)
    assert.equal(summary.papers.prereadV2Count, 1)
    assert.equal(summary.sourceRevision, "abc123")
  })

  test("uses safe defaults for missing optional maps", () => {
    const summary = normalizeWikiSummary({
      schema_version: "wiki-public-v1",
      generated_at: "2026-08-02T12:00:00Z",
      notes: { total: 0 },
    })
    assert.deepEqual(summary.notes.byType, {})
    assert.deepEqual(summary.notes.byDomain, {})
    assert.equal(summary.health.overallAffectedNotes, 0)
    assert.equal(summary.sourceRevision, "local")
  })
})

describe("loadWikiSummary", () => {
  test("loads _generated/wiki-summary.json from the content directory", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "wiki-summary-"))
    const generated = path.join(dir, "_generated")
    mkdirSync(generated)
    writeFileSync(path.join(generated, "wiki-summary.json"), JSON.stringify(raw))

    const summary = loadWikiSummary(dir)

    assert.equal(summary.notes.total, 3)
    assert.equal(summary.generatedAt, "2026-08-02T12:00:00Z")
  })
})

describe("wiki dashboard model", () => {
  const summary = normalizeWikiSummary(raw)
  const record = (i: number, fm: Record<string, unknown>): WikiPaperInput => ({
    ...extractPaperRecord({ type: "paper", title: `P${i}`, ...fm }, `public/AI/Papers/p${i}`, {
      slug: `public/AI/Papers/p${i}`,
      format: "other",
      management: "unconfirmed",
      upgrade_status: "not_planned",
      topics: i === 1 ? ["LLM agents", "ARC-AGI"] : i === 2 ? ["ARC-AGI"] : [],
      signals: {},
    }),
    venue: "arXiv",
  })

  test("maps Read-Depth labels to levels, deepest wins", () => {
    assert.equal(depthLevel("📖 Full paper"), 3)
    assert.equal(depthLevel("📄 Summary"), 2)
    assert.equal(depthLevel("📜 Abstract"), 1)
    assert.equal(depthLevel("📕 Unread"), 0)
    assert.equal(depthLevel("미지정"), 0)
    assert.equal(depthLevel("복수: 📜 Abstract / 📄 Summary"), 2)
  })

  test("maps reading status to done / prog / todo", () => {
    assert.equal(statusKey("Done"), "done")
    assert.equal(statusKey("In progress"), "prog")
    assert.equal(statusKey("Not Started"), "todo")
    assert.equal(statusKey("Unknown"), "todo")
  })

  test("counts reviews per month from the first active month to the build month", () => {
    const months = reviewMonths(
      ["2026-02-03", "2026-02-10", "2026-04-01", "2025-12-01", "2026-11-01", null],
      2026,
      10,
    )
    assert.equal(months[0].month, 2)
    assert.equal(months.at(-1)?.month, 10)
    assert.equal(months.length, 9)
    assert.equal(months.find((m) => m.month === 2)?.count, 2)
    assert.equal(months.find((m) => m.month === 3)?.count, 0)
    assert.deepEqual(reviewMonths([], 2026, 10), [{ month: 10, count: 0 }])
  })

  test("keeps the top domains and folds the rest", () => {
    const chart = domainChart({ A: 5, B: 4, C: 3, D: 2 }, 2)
    assert.deepEqual(
      chart.top.map((d) => d.key),
      ["A", "B"],
    )
    assert.equal(chart.otherDomains, 2)
    assert.equal(chart.otherCount, 5)
    assert.equal(chart.domainCount, 4)
  })

  test("builds rows, facets and monthly metrics from paper records", () => {
    const records = [
      record(1, {
        "Review-Date": "2026-10-02",
        "Read-Depth": "📖 Full paper",
        "Reading-Status": "✅ Done",
        Category: "Theory",
        Topic: "LLM Agent, ARC",
      }),
      record(2, {
        "Review-Date": "2026-03-01",
        "Read-Depth": ["📜 Abstract"],
        "Reading-Status": ["▶️ In progress"],
        Category: "Benchmark/Evaluation",
        Topic: "arc-agi",
      }),
      record(3, { "Read-Depth": "📕 Unread", Category: "Weird", Topic: "TBD" }),
    ]
    const engine: WikiPapers = {
      schema_version: "wiki-papers-v1",
      generated_at: "2026-10-18T00:00:00Z",
      source_revision: "abc123",
      papers: [],
      quality: { by_format: { other: 3 }, planned_upgrades: 2, protected_current_v3: 0 },
      graph: {
        nodes: [
          { id: "ARC-AGI", count: 2 },
          { id: "LLM agents", count: 1 },
        ],
        edges: [{ s: 0, t: 1, w: 1 }],
      },
    }
    const data = buildWikiDashboardData(summary, records, new Date(2026, 9, 11), engine)
    assert.deepEqual(data.quality, engine.quality)
    assert.equal(data.builtOn, "2026-10-11")
    assert.equal(data.papersTotal, 3)
    assert.equal(data.reviewedThisMonth, 1)
    assert.equal(data.reviewYear, 2026)
    assert.equal(data.reviewsThisYear, 2)
    assert.equal(data.reviewMonths[0].month, 3)
    assert.equal(data.depthTouched, 2)
    assert.deepEqual(
      data.rows.map((r) => r.title),
      ["P1", "P2", "P3"],
    )
    assert.deepEqual(data.rows[0].topics, ["LLM agents", "ARC-AGI"])
    assert.deepEqual(data.rows[1].topics, ["ARC-AGI"])
    assert.deepEqual(data.rows[2].topics, [])
    assert.equal(data.rows[0].status, "done")
    // extractPaperRecord's "—" placeholder never reaches the UI.
    assert.equal(data.rows[2].author, "")
    assert.equal(data.rows[1].depth, 1)
    assert.deepEqual(
      data.categories.map((c) => [c.key, c.label, c.count]),
      [
        ["Benchmark/Evaluation", "Benchmark", 1],
        ["Theory", "Theory", 1],
        ["Other", "Other", 1],
      ],
    )
    assert.deepEqual(
      data.statuses.map((s) => [s.label, s.count]),
      [
        ["완료", 1],
        ["읽는 중", 1],
        ["시작 전", 1],
      ],
    )
    assert.equal(data.graph.nodes[0].id, "ARC-AGI")
    assert.equal(data.summary.notes.total, 3)
  })
})
