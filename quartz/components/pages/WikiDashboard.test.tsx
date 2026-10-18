import test, { describe } from "node:test"
import assert from "node:assert/strict"
import { register } from "node:module"
import { h } from "preact"
import render from "preact-render-to-string"
import { buildWikiDashboardData, normalizeWikiSummary } from "../../util/wiki"
import type { WikiPaperInput } from "../../util/wiki"
import { aggregate, extractPaperRecord, selectSpotlight } from "../../util/papers"
import type { WikiPapers } from "../../util/wikiPapers"
import type { QuartzComponent } from "../types"

// The component imports a .scss file and an .inline.ts browser script, which
// Quartz's esbuild turns into strings. Stub both for Node so the module loads.
const stubLoader = `
export async function load(url, context, next) {
  if (url.endsWith(".scss") || /\\.inline\\.(ts|js)$/.test(url)) {
    return { format: "module", source: "export default ''", shortCircuit: true }
  }
  return next(url, context)
}`
register(`data:text/javascript,${encodeURIComponent(stubLoader)}`)

const summary = normalizeWikiSummary({
  schema_version: "wiki-public-v1",
  generated_at: "2026-08-02T12:00:00Z",
  source_revision: "abc123456",
  notes: {
    total: 1124,
    by_type: { paper: 632, concept: 405, lecture: 60 },
    by_domain: {
      AI: 823,
      Psychology: 67,
      Study: 60,
      Mathematics: 41,
      Statistics: 33,
      "DS Lab": 31,
      "Reinforcement Learning": 20,
      Philosophy: 12,
      Books: 4,
    },
  },
  papers: { preread_v2_count: 0 },
  health: {
    broken: {
      issue_count: 665,
      affected_notes: 122,
      by_code: { "LINK-BROKEN": 601, "ASSET-MISSING": 64 },
    },
    metadata: {
      issue_count: 37,
      affected_notes: 28,
      by_code: { "META-DATE": 11, "META-PAPER-SOURCE": 9, "META-TYPE": 8, "META-X": 1 },
    },
    unwired: { issue_count: 574, affected_notes: 550, by_code: { "WIKI-ORPHAN": 533 } },
    content_review: { issue_count: 1, affected_notes: 1, by_code: { "CONTENT-THIN": 1 } },
    stale: { issue_count: 101, affected_notes: 101, by_code: { "REVIEW-STALE": 101 } },
    overall_affected_notes: 634,
  },
})

function paper(i: number, fm: Record<string, unknown>): WikiPaperInput {
  return {
    ...extractPaperRecord({ type: "paper", title: `Paper ${i}`, ...fm }, `public/AI/Papers/p${i}`, {
      slug: `public/AI/Papers/p${i}`,
      format: "legacy-v2",
      management: "driller",
      upgrade_status: "queued_not_started",
      topics: i % 2 ? ["LLM agents", "Benchmark"] : ["AI Safety", "Reinforcement Learning"],
      signals: {},
    }),
    venue: String(fm["Journal/Conference"] ?? ""),
  }
}

const records: WikiPaperInput[] = Array.from({ length: 60 }, (_, i) =>
  paper(i, {
    Author: "Dehghani, Gouws, Vinyals, Uszkoreit",
    "Published Year": 2019,
    "Journal/Conference": "ICLR 2019",
    Category: i % 2 ? "Benchmark/Evaluation" : "Architecture",
    "Reading-Status": i % 3 === 0 ? "✅ Done" : "▶️ In progress",
    "Read-Depth": i % 3 === 0 ? "📖 Full paper" : "📄 Summary",
    Topic: i % 2 ? "LLM Agent, Benchmark" : "AI safety, RL",
    "Review-Date": `2026-${String((i % 10) + 1).padStart(2, "0")}-0${(i % 9) + 1}`,
  }),
)

async function renderDashboard() {
  const mod = (await import("./WikiDashboard")) as {
    default: () => QuartzComponent
    INITIAL_ROWS: number
  }
  const WikiDashboard = mod.default()
  const engine: WikiPapers = {
    schema_version: "wiki-papers-v1",
    generated_at: "2026-10-18T00:00:00Z",
    source_revision: "abc123456",
    papers: [],
    quality: { by_format: { "legacy-v2": 60 }, planned_upgrades: 60, protected_current_v3: 0 },
    graph: {
      nodes: [
        { id: "LLM agents", count: 30 },
        { id: "Benchmark", count: 30 },
        { id: "AI Safety", count: 30 },
        { id: "Reinforcement Learning", count: 30 },
      ],
      edges: [
        { s: 0, t: 1, w: 30 },
        { s: 2, t: 3, w: 30 },
      ],
    },
  }
  const wikiData = buildWikiDashboardData(summary, records, new Date(2026, 9, 11), engine)
  const html = render(h(WikiDashboard as never, { fileData: { slug: "wiki", wikiData } } as never))
  return { html, wikiData, initial: mod.INITIAL_ROWS }
}

describe("WikiDashboard", () => {
  test("renders header, segment counts and metric cards from the summary", async () => {
    const { html } = await renderDashboard()
    assert.match(html, /<h1>Research Wiki<\/h1>/)
    assert.match(html, /Obsidian 노트 1,124장을/)
    assert.match(html, /data-seg="concept"[^>]*>개념<span class="c">405<\/span>/)
    assert.match(html, /data-seg="lecture"[^>]*>강의<span class="c">60<\/span>/)
    assert.match(html, /class="annot">lint가 자동으로 만든 리포트/)
    // Six of the 60 fixtures are reviewed in October 2026 (build month).
    assert.match(html, /<span class="up">\+6<\/span><small>이번 달<\/small>/)
    assert.match(html, /634<small>노트, 56%<\/small>/)
  })

  test("renders the keyword graph statically with hot nodes", async () => {
    const { html, wikiData } = await renderDashboard()
    assert.match(html, /<svg id="wk-graph" viewBox="0 0 760 520"/)
    assert.equal((html.match(/<g class="node/g) ?? []).length, wikiData.graph.nodes.length)
    assert.equal((html.match(/<line /g) ?? []).length, wikiData.graph.edges.length)
    assert.match(html, /class="node hot"[^>]*data-id="LLM agents"/)
    assert.match(html, /논문 25편 이상/)
  })

  test("renders all paper rows, hides those after the first page", async () => {
    const { html, initial } = await renderDashboard()
    assert.equal((html.match(/<tr data-type="paper"/g) ?? []).length, 60)
    assert.equal((html.match(/<tr data-type="paper"[^>]* hidden/g) ?? []).length, 60 - initial)
    assert.match(html, /data-topics="LLM agents\|Benchmark"/)
    assert.match(
      html,
      /<a href="\.\/public\/AI\/Papers\/p\d+">Paper \d+<\/a><small>ICLR 2019<\/small>/,
    )
    assert.match(html, /<td class="au">Dehghani et al\.<\/td>/)
    assert.match(html, /<span class="pill done">완료<\/span>/)
    assert.match(html, /<span class="pill prog">읽는 중<\/span>/)
    assert.match(html, /<span class="pill">Benchmark<\/span>/)
    assert.match(
      html,
      /<span class="depth"><i class="on"><\/i><i class="on"><\/i><i class="on"><\/i><span>Full<\/span>/,
    )
    assert.match(html, /더 보기<span class="c">10편 남음<\/span>/)
  })

  test("renders facets, charts and quality queues", async () => {
    const { html } = await renderDashboard()
    assert.match(
      html,
      /data-f="cat" data-v="Benchmark\/Evaluation"[^>]*>Benchmark<span class="c">30/,
    )
    assert.match(html, /data-f="st" data-v="done"[^>]*>완료<span class="c">20/)
    assert.match(html, /data-f="dp" data-v="3"[^>]*>Full paper<span class="c">20/)
    assert.match(html, /2026년, Review-Date 기준/)
    assert.match(html, /9개 중 상위 7/)
    assert.match(html, /그 외 2개 분야/)
    assert.match(html, /LINK-BROKEN 601<br\/?>ASSET-MISSING 64/)
    assert.match(html, /META-DATE 11<br\/?>META-PAPER-SOURCE 9<br\/?>META-TYPE 8<\/code>/)
    assert.match(html, /집계 기준 2026-08-02\./)
    assert.match(html, /논문 형식 대기목록/)
    assert.match(html, /전환 대기 60편/)
    assert.match(html, /자동 수정하지 않습니다/)
    assert.match(html, /구형 v2 구조 60편/)
    assert.doesNotMatch(html, /—|–/)
    assert.doesNotMatch(html, /secret-note/)
  })
})

test("PapersDashboard displays engine format and pending counts without exposing private details", async () => {
  const { default: makeDashboard } = await import("./PapersDashboard")
  const papersData = {
    records,
    aggregate: aggregate(records),
    spotlight: selectSpotlight(records),
    quality: { by_format: { "legacy-v2": 60 }, planned_upgrades: 60, protected_current_v3: 0 },
  }
  const html = render(
    h(makeDashboard() as never, { fileData: { slug: "papers", papersData } } as never),
  )
  assert.match(html, /논문 형식 대기목록/)
  assert.match(html, /전환 대기 60편/)
  assert.match(html, /구형 v2 구조 60편/)
  assert.match(html, /본문을 자동 수정하지 않습니다/)
  assert.doesNotMatch(html, /bodyReasons|private_path|upgrade_reason/)
})
