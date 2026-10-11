import test from "node:test"
import assert from "node:assert/strict"
import { stampWikiSummary } from "./wiki-summary-ci.mjs"

const valid = {
  schema_version: "wiki-public-v1",
  generated_at: "2026-08-02T13:51:05Z",
  source_revision: "local",
  notes: { total: 3, by_type: { paper: 2 }, by_domain: { AI: 3 } },
  papers: {},
  health: {},
  legacy: {},
  schema_drift: {},
}

test("stamps the checked-out content revision", () => {
  const stamped = stampWikiSummary(valid, "abc123")
  assert.equal(stamped.source_revision, "abc123")
  assert.equal(valid.source_revision, "local")
})

test("rejects the wrong public schema", () => {
  assert.throws(
    () => stampWikiSummary({ ...valid, schema_version: "wiki-health-v1" }, "abc123"),
    /wiki-public-v1/,
  )
})

test("rejects private queue keys recursively", () => {
  assert.throws(
    () =>
      stampWikiSummary(
        { ...valid, notes: { ...valid.notes, path: "Public/private.md" } },
        "abc123",
      ),
    /forbidden key: path/,
  )
  assert.throws(() => stampWikiSummary({ ...valid, queues: [] }, "abc123"), /forbidden key: queues/)
})
