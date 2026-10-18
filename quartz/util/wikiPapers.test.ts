import test from "node:test"
import assert from "node:assert/strict"
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs"
import path from "node:path"
import { tmpdir } from "node:os"
import { loadWikiPapers, parseWikiPapers, requirePaperAssessment } from "./wikiPapers"

import { extractPaperRecord } from "./papers"

test("paper records consume the engine assessment instead of reclassifying body or metadata", () => {
  const assessment = {
    slug: "AI/Papers/engine",
    format: "legacy-v2" as const,
    management: "driller" as const,
    upgrade_status: "queued_not_started",
    topics: ["LLM agents"],
    signals: { profile: "survey", "source-coverage": "abstract-only" },
  }
  assert.doesNotThrow(() => extractPaperRecord({}, assessment.slug, assessment))
  const record = extractPaperRecord({ profile: "empirical" }, assessment.slug, assessment)
  assert.equal(record.bodyFormat, "legacy-v2")
  assert.equal(record.management, "driller")
  assert.equal(record.profile, "survey")
  assert.equal(record.sourceCoverage, "abstract-only")
  assert.equal(record.upgradeStatus, "queued_not_started")
  assert.deepEqual(record.topics, ["LLM agents"])
})

const payload = {
  schema_version: "wiki-papers-v1",
  generated_at: "2026-10-18T00:00:00Z",
  source_revision: "abc123",
  papers: [
    {
      slug: "paper",
      format: "other",
      management: "unconfirmed",
      upgrade_status: "not_planned",
      topics: ["Original Label"],
      signals: {},
    },
  ],
  quality: { by_format: { other: 1 }, planned_upgrades: 0, protected_current_v3: 0 },
  graph: { nodes: [{ id: "Original Label", count: 1 }], edges: [] },
}

test("loads engine JSON unchanged and requires the exact paper slug", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "wiki-papers-"))
  mkdirSync(path.join(dir, "_generated"))
  writeFileSync(path.join(dir, "_generated", "wiki-papers.json"), JSON.stringify(payload))
  const data = loadWikiPapers(dir)
  assert.deepEqual(data, payload)
  assert.equal(requirePaperAssessment(data, "paper").format, "other")
  assert.throws(() => requirePaperAssessment(data, "absent"), /missing paper assessment for absent/)
  assert.throws(() => extractPaperRecord({}, "different", data.papers[0]), /mismatched/)
})

test("fails explicitly when generated JSON is missing, malformed or has broken graph references", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "wiki-papers-missing-"))
  assert.throws(() => loadWikiPapers(dir), /Missing .*wiki-papers.json/)
  assert.throws(() => parseWikiPapers({ ...payload, schema_version: "unknown" }), /schema_version/)
  assert.throws(
    () => parseWikiPapers({ ...payload, papers: [...payload.papers, ...payload.papers] }),
    /duplicate paper slug/,
  )
  assert.throws(
    () =>
      parseWikiPapers({ ...payload, graph: { ...payload.graph, edges: [{ s: 0, t: 7, w: 1 }] } }),
    /graph.edge/,
  )
  assert.throws(
    () => parseWikiPapers({ ...payload, papers: [{ ...payload.papers[0], format: "made-up" }] }),
    /paper.format/,
  )
})
