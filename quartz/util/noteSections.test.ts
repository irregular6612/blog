import assert from "node:assert/strict"
import { test } from "node:test"
import { fromHtml } from "hast-util-from-html"
import { toHtml } from "hast-util-to-html"
import { foldNoteSections } from "./noteSections"
import { nestTocEntries } from "./noteMeta"

test("folds nested headings while preserving H1 and Figure anchors", () => {
  const source =
    '<div class="el-h1"><h1>Paper</h1></div><div class="el-h2"><h2>Results</h2></div><p>Table</p><div class="el-h3"><h3 id="figure-1"><span class="heading-collapse-indicator"></span>Figure 1</h3></div><p>Caption</p><h4>Details</h4><p>Values</p><h2>Conclusion</h2><p>Summary</p>'
  const tree = fromHtml(source, { fragment: true })
  const folded = toHtml(foldNoteSections(tree))
  assert.equal(
    folded,
    '<div class="el-h1"><h1>Paper</h1></div><details class="note-section" open><summary><h2>Results</h2></summary><p>Table</p><details class="note-section"><summary><h3 id="figure-1">Figure 1</h3></summary><p>Caption</p><details class="note-section" open><summary><h4>Details</h4></summary><p>Values</p></details></details></details><details class="note-section" open><summary><h2>Conclusion</h2></summary><p>Summary</p></details>',
  )
  assert.equal(toHtml(tree), source)
})

test("nests the TOC by nearest ancestor after skipped heading levels", () => {
  const entries = [
    { depth: 0, slug: "results", text: "Results" },
    { depth: 2, slug: "chart", text: "Chart" },
    { depth: 3, slug: "chart-notes", text: "Chart notes" },
    { depth: 1, slug: "table", text: "Table" },
    { depth: 0, slug: "conclusion", text: "Conclusion" },
  ]
  const [results, conclusion] = nestTocEntries(entries)
  assert.equal(results.entry.slug, "results")
  assert.deepEqual(
    results.children.map(({ entry }) => entry.slug),
    ["chart", "table"],
  )
  assert.equal(results.children[0].children[0].entry.slug, "chart-notes")
  assert.equal(conclusion.entry.slug, "conclusion")
  assert.deepEqual(conclusion.children, [])
})
