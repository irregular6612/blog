import test, { describe } from "node:test"
import assert from "node:assert/strict"
import { h } from "preact"
import render from "preact-render-to-string"
import type { Root } from "hast"
import NoteMetaConstructor from "./NoteMeta"
import type { QuartzComponentProps } from "./types"
import {
  buildNoteMeta,
  findBodyTitle,
  formatDate,
  formatReadDepth,
  formatReadingStatus,
  formatValue,
  formatVenue,
  parseWikilinks,
  shortenUrl,
  splitTopics,
  stripEmoji,
  withoutTitleEntry,
} from "../util/noteMeta"

const PAPER = {
  title: "The Superintelligent Will - Motivation and Instrumental Rationality",
  type: "paper",
  "Reading-Status": ["▶️ In progress"],
  "Read-Depth": "📄 Summary",
  Author: "Nick Bostrom",
  "Journal/Conference": "Minds and Machines, Vol. 22, Iss. 2",
  "Published Year": 2012,
  Topic: "Superintelligence, AI Safety, Orthogonality Thesis",
  "Review-Date": "2026-04-02",
  Comment: "지능과 최종 목표는 독립적이다.",
  URL: "https://nickbostrom.com/superintelligentwill.pdf",
  Category: "Theory",
  "linked-bases": "[[AGI.base]]",
  Lab: null,
}

describe("read depth and status", () => {
  test("strips emoji from depth values", () => {
    assert.equal(stripEmoji("📖 Full paper"), "Full paper")
    assert.equal(formatReadDepth("📄 Summary"), "Summary")
    assert.equal(formatReadDepth(["📜 Abstract"]), "Abstract")
    assert.equal(formatReadDepth(["📕 Unread", "📄 Summary", "📄 Summary"]), "Unread / Summary")
    assert.equal(formatReadDepth(undefined), "")
    assert.equal(formatReadDepth([]), "")
  })

  test("maps reading status to Korean labels", () => {
    assert.equal(formatReadingStatus(["▶️ In progress"]), "읽는 중")
    assert.equal(formatReadingStatus("✅ Done"), "완료")
    assert.equal(formatReadingStatus("☑️ Not Started"), "시작 전")
    assert.equal(formatReadingStatus("something else"), "")
    assert.equal(formatReadingStatus(null), "")
  })
})

describe("dates, urls, venues", () => {
  test("formats review dates as YYYY-MM-DD", () => {
    assert.equal(formatDate("2026-04-02"), "2026-04-02")
    assert.equal(formatDate("2026-04-02T10:20:00Z"), "2026-04-02")
    assert.equal(formatDate("2026.4.2"), "2026-04-02")
    assert.equal(formatDate(new Date(Date.UTC(2026, 3, 2))), "2026-04-02")
    assert.equal(formatDate(["2025-12-31"]), "2025-12-31")
    assert.equal(formatDate("someday"), "someday")
    assert.equal(formatDate(undefined), "")
  })

  test("shortens urls to host + path", () => {
    assert.equal(
      shortenUrl("https://nickbostrom.com/superintelligentwill.pdf"),
      "nickbostrom.com/superintelligentwill.pdf",
    )
    assert.equal(
      shortenUrl("https://www.arxiv.org/abs/2401.00001/?utm=x#top"),
      "arxiv.org/abs/2401.00001",
    )
    assert.equal(shortenUrl("https://example.com/"), "example.com")
    assert.equal(
      shortenUrl("https://ko.wikipedia.org/wiki/%EC%9D%98%EC%A7%80"),
      "ko.wikipedia.org/wiki/의지",
    )
    assert.equal(shortenUrl("not a url"), "not a url")
    assert.equal(shortenUrl(""), "")
  })

  test("compacts volume/issue and appends the year once", () => {
    assert.equal(
      formatVenue("Minds and Machines, Vol. 22, Iss. 2", 2012),
      "Minds and Machines 22(2), 2012",
    )
    assert.equal(formatVenue("NeurIPS 2023", "2023"), "NeurIPS 2023")
    assert.equal(formatVenue("ICML", undefined), "ICML")
    assert.equal(formatVenue(undefined, 2020), "2020")
    assert.equal(formatVenue(null, null), "")
  })
})

describe("topics, wikilinks, generic values", () => {
  test("splits topics on commas and semicolons", () => {
    assert.deepEqual(splitTopics("A, B; C, A"), ["A", "B", "C"])
    assert.deepEqual(splitTopics(["LLM, Agents", "RL"]), ["LLM", "Agents", "RL"])
    assert.deepEqual(splitTopics(undefined), [])
  })

  test("parses wikilinks", () => {
    assert.deepEqual(parseWikilinks("[[AGI.base]]"), [{ target: "AGI.base", label: "AGI.base" }])
    assert.deepEqual(parseWikilinks(["[[dir/X.canvas|My map]]"]), [
      { target: "dir/X.canvas", label: "My map" },
    ])
    assert.deepEqual(parseWikilinks(""), [])
  })

  test("formats arbitrary values", () => {
    assert.equal(formatValue(["a", "b"]), "a, b")
    assert.equal(formatValue("[[Note|Alias]] and [[Other]]"), "Alias and Other")
    assert.equal(formatValue(true), "예")
    assert.equal(formatValue({ a: 1 }), '{"a":1}')
  })
})

describe("buildNoteMeta", () => {
  test("paper notes get the six fields in mockup order", () => {
    const meta = buildNoteMeta(PAPER)
    assert.equal(meta.isPaper, true)
    assert.deepEqual(
      meta.rows.map((r) => [r.label, r.value]),
      [
        ["저자", "Nick Bostrom"],
        ["출처", "Minds and Machines 22(2), 2012"],
        ["분류", "Theory"],
        ["읽은 깊이", "Summary, 읽는 중"],
        ["리뷰", "2026-04-02"],
        ["원문", "nickbostrom.com/superintelligentwill.pdf"],
      ],
    )
    assert.equal(meta.rows[5].href, "https://nickbostrom.com/superintelligentwill.pdf")
    assert.deepEqual(meta.topics, ["Superintelligence", "AI Safety", "Orthogonality Thesis"])
    assert.equal(meta.comment, "지능과 최종 목표는 독립적이다.")
  })

  test("omits missing fields and hides excluded keys", () => {
    const meta = buildNoteMeta({ type: "concept", title: "X", tags: ["a"], draft: false, Lab: "" })
    assert.equal(meta.isPaper, false)
    assert.deepEqual(meta.rows, [])
    assert.deepEqual(meta.topics, [])
    assert.equal(meta.comment, "")
  })

  test("non-paper notes keep only present fields plus extra keys", () => {
    const meta = buildNoteMeta({
      type: "project",
      "Start-Date": "2025-03-01",
      Status: "Active",
      Lab: "MILab",
      URL: "ftp-less text",
    })
    assert.deepEqual(
      meta.rows.map((r) => [r.label, r.value, r.href]),
      [
        ["원문", "ftp-less text", undefined],
        ["Start-Date", "2025-03-01", undefined],
        ["Status", "Active", undefined],
        ["Lab", "MILab", undefined],
      ],
    )
  })
})

describe("body title promotion", () => {
  const h1 = (id: string, text: string) => ({
    type: "element" as const,
    tagName: "h1",
    properties: { id },
    children: [{ type: "text" as const, value: text }],
  })
  const p = { type: "element" as const, tagName: "p", properties: {}, children: [] }
  const nl = { type: "text" as const, value: "\n" }

  test("finds a single leading h1", () => {
    const tree: Root = { type: "root", children: [h1("t", "초지능의 의지"), nl, p] }
    assert.deepEqual(findBodyTitle(tree), { id: "t", text: "초지능의 의지" })
  })

  test("ignores bodies that do not open with the only h1", () => {
    assert.equal(findBodyTitle({ type: "root", children: [p, h1("t", "T")] } as Root), null)
    assert.equal(
      findBodyTitle({ type: "root", children: [h1("a", "A"), h1("b", "B")] } as Root),
      null,
    )
    assert.equal(findBodyTitle(undefined), null)
  })

  test("drops the title entry from the toc and rebases depths", () => {
    const toc = [
      { depth: 0, slug: "t", text: "Title" },
      { depth: 1, slug: "a", text: "A" },
      { depth: 2, slug: "b", text: "B" },
    ]
    assert.deepEqual(
      withoutTitleEntry(toc, "t").map((e) => [e.slug, e.depth]),
      [
        ["a", 0],
        ["b", 1],
      ],
    )
    assert.equal(withoutTitleEntry(toc, undefined).length, 3)
  })
})

describe("NoteMeta component", () => {
  const NoteMeta = NoteMetaConstructor()
  const props = (frontmatter: Record<string, unknown>) =>
    ({ fileData: { frontmatter } }) as unknown as QuartzComponentProps

  test("renders the metadata card, chips and comment", () => {
    const html = render(h(NoteMeta, props(PAPER)))
    assert.match(html, /<dl class="meta">/)
    assert.match(html, /<dt>읽은 깊이<\/dt><dd title="Summary, 읽는 중">Summary, 읽는 중<\/dd>/)
    assert.match(html, /href="https:\/\/nickbostrom\.com\/superintelligentwill\.pdf"/)
    assert.equal(html.match(/class="chip"/g)?.length, 3)
    assert.match(html, /<p class="comment">/)
    assert.doesNotMatch(html, /AGI\.base/)
  })

  test("uses the two-column variant for non-paper notes and renders nothing when empty", () => {
    assert.match(render(h(NoteMeta, props({ type: "concept", Category: "X" }))), /meta meta-2/)
    assert.equal(render(h(NoteMeta, props({ title: "only a title" }))), "")
  })
})
