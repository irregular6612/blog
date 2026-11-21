import test, { describe } from "node:test"
import assert from "node:assert/strict"
import fs from "fs"
import os from "os"
import path from "path"
import { loadTips, splitInlineCode } from "./tips"

describe("loadTips", () => {
  test("throws when tips.yaml is missing", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tips-"))
    assert.throws(() => loadTips(dir), /Tips data not found/)
  })

  // Guards hand edits to the real content file: every block the pages render
  // must be present, and ids must be usable as unique in-page anchors.
  test("data/tips.yaml has the shape the pages render", () => {
    const tips = loadTips(path.join(process.cwd(), "data"))
    assert.ok(tips.lede)

    const packIds = tips.skills.packs.map((p) => p.id)
    assert.deepEqual(packIds, ["superpowers", "matt-pocock", "pstack"])
    for (const p of tips.skills.packs) {
      for (const key of ["name", "by", "slot", "human", "leaves", "when", "use"] as const) {
        assert.ok(p[key], `pack ${p.id} is missing ${key}`)
      }
      assert.match(p.url, /^https:\/\//)
      assert.ok(p.skills.length > 0, `pack ${p.id} lists no skills`)
    }
    assert.ok(tips.skills.combo.body.length > 0)

    const sectionIds = tips.prompts.sections.map((s) => s.id)
    assert.equal(new Set(sectionIds).size, sectionIds.length, "section ids must be unique")
    for (const id of ["common", "paper", "figure", "web", "gif", "slides"]) {
      assert.ok(sectionIds.includes(id), `missing prompt section ${id}`)
    }
    for (const s of tips.prompts.sections) {
      assert.match(s.id, /^[a-z][a-z0-9-]*$/)
      assert.ok(s.title && s.lede, `section ${s.id} needs a title and lede`)
      assert.ok(s.tips.length > 0, `section ${s.id} has no tips`)
      assert.ok(s.prompts.length > 0, `section ${s.id} has no prompts`)
      for (const p of s.prompts) {
        assert.ok(p.label && (p.text || p.description), `section ${s.id} has an empty step`)
      }
    }
  })

  // The page is public: prompts are published as templates, never with the
  // local paths they were first typed with.
  test("data/tips.yaml carries no local paths", () => {
    const raw = fs.readFileSync(path.join(process.cwd(), "data", "tips.yaml"), "utf-8")
    assert.doesNotMatch(raw, /\/Users\/|file:\/\/|Mobile Documents/)
  })
})

describe("splitInlineCode", () => {
  test("puts backticked spans at odd indexes", () => {
    assert.deepEqual(splitInlineCode("use `tdd` then `pr`"), ["use ", "tdd", " then ", "pr", ""])
  })

  test("leaves text without backticks whole", () => {
    assert.deepEqual(splitInlineCode("plain"), ["plain"])
  })
})
