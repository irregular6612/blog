import test, { describe } from "node:test"
import assert from "node:assert/strict"
import {
  GRAPH_HEIGHT,
  GRAPH_WIDTH,
  buildKeywordGraph,
  createKeywordCanonicalizer,
  labelInside,
  nodeRadius,
  splitTopic,
} from "./keywordGraph"

const records = [
  { topic: "LLM Agent, ARC, Mechanistic interpretability" },
  { topic: "LLM agents; arc-agi; XAI" },
  { topic: "llm agents / ARC-AGI" },
  { topic: "AI Safety, RL" },
  { topic: "safety, Reinforcement Learning" },
  { topic: "LLM Safety, rl" },
  { topic: "Recurrent depth, Looped Transformer" },
  { topic: "looped transformer, Interpretability" },
  { topic: "Lonely Topic" },
  { topic: "TBD" },
  { topic: "—" },
  { topic: "Theory of Mind, A keyword phrase that is far too long to be a topic tag" },
]

describe("splitTopic", () => {
  test("splits on comma, semicolon and slash and drops placeholders", () => {
    assert.deepEqual(splitTopic("A, B; C / D"), ["A", "B", "C", "D"])
    assert.deepEqual(splitTopic("TBD, , x"), ["x"])
    assert.deepEqual(splitTopic("—"), [])
    assert.deepEqual(splitTopic("ok, " + "y".repeat(41)), ["ok"])
  })
})

describe("createKeywordCanonicalizer", () => {
  test("maps synonyms case-insensitively and keeps the dominant casing otherwise", () => {
    const canon = createKeywordCanonicalizer(["Foo Bar, foo bar, Foo Bar", "LLM AGENT"])
    assert.equal(canon("LLM AGENT"), "LLM agents")
    assert.equal(canon("Mechanistic Interpretability"), "Interpretability")
    assert.equal(canon("foo bar"), "Foo Bar")
  })
})

describe("buildKeywordGraph", () => {
  test("merges synonyms into canonical labels with per-paper counts", () => {
    const g = buildKeywordGraph(records, { top: 34, minEdge: 2, iterations: 50 })
    const count = (id: string) => g.nodes.find((n) => n.id === id)?.count
    assert.equal(count("LLM agents"), 3)
    assert.equal(count("ARC-AGI"), 3)
    assert.equal(count("Interpretability"), 3)
    assert.equal(count("AI Safety"), 3)
    assert.equal(count("Reinforcement Learning"), 3)
    // Recurrent depth + Looped Transformer in one paper count once.
    assert.equal(count("Looped transformer"), 2)
    assert.equal(count("TBD"), undefined)
    assert.ok(g.nodes.every((n) => n.id.length <= 40))
  })

  test("keeps only the top N keywords, ordered by count", () => {
    const g = buildKeywordGraph(records, { top: 3, minEdge: 2, iterations: 50 })
    assert.equal(g.nodes.length, 3)
    for (let i = 1; i < g.nodes.length; i++) {
      assert.ok(g.nodes[i - 1].count >= g.nodes[i].count)
    }
    assert.ok(g.edges.every((e) => e.s < 3 && e.t < 3))
  })

  test("drops weak edges but gives every connected node its strongest edge", () => {
    const g = buildKeywordGraph(records, { top: 34, minEdge: 2, iterations: 50 })
    const idx = (id: string) => g.nodes.findIndex((n) => n.id === id)
    const has = (a: string, b: string) =>
      g.edges.some((e) => (e.s === idx(a) && e.t === idx(b)) || (e.s === idx(b) && e.t === idx(a)))
    assert.ok(has("LLM agents", "ARC-AGI"))
    assert.ok(has("AI Safety", "Reinforcement Learning"))
    // Looped transformer meets Interpretability in one paper only: below
    // minEdge, but it is Looped transformer's strongest edge, so it survives.
    assert.ok(has("Looped transformer", "Interpretability"))
    const lonely = idx("Lonely Topic")
    assert.ok(lonely >= 0)
    assert.ok(!g.edges.some((e) => e.s === lonely || e.t === lonely))
    for (let i = 0; i < g.nodes.length; i++) {
      // Theory of Mind never shares a paper with another kept keyword.
      if (i === lonely || g.nodes[i].id === "Theory of Mind") continue
      assert.ok(
        g.edges.some((e) => e.s === i || e.t === i),
        `${g.nodes[i].id} has an edge`,
      )
    }
  })

  test("isolated-in-threshold node keeps its single strongest edge", () => {
    const g = buildKeywordGraph(
      [{ topic: "A, B" }, { topic: "A, B" }, { topic: "A, C" }, { topic: "C" }],
      { top: 10, minEdge: 2, iterations: 50 },
    )
    const idx = (id: string) => g.nodes.findIndex((n) => n.id === id)
    const c = idx("C")
    const cEdges = g.edges.filter((e) => e.s === c || e.t === c)
    assert.equal(cEdges.length, 1)
    assert.equal(cEdges[0].w, 1)
  })

  test("places every circle inside the 760x520 viewBox with the spec radius", () => {
    const many = Array.from({ length: 120 }, (_, i) => ({
      topic: `K${i % 40}, K${(i * 7) % 40}, Common`,
    }))
    const g = buildKeywordGraph(many, { top: 34, minEdge: 2 })
    assert.equal(g.nodes.length, 34)
    for (const n of g.nodes) {
      assert.ok(Math.abs(n.r - nodeRadius(n.count)) < 0.06)
      assert.ok(n.x - n.r >= 0 && n.x + n.r <= GRAPH_WIDTH, `${n.id} x=${n.x}`)
      assert.ok(n.y - n.r >= 0 && n.y + n.r <= GRAPH_HEIGHT, `${n.id} y=${n.y}`)
      if (!labelInside(n)) assert.ok(n.y + n.r + 13 <= GRAPH_HEIGHT, `${n.id} label`)
      assert.ok(Number.isFinite(n.x) && Number.isFinite(n.y))
    }
  })

  test("is deterministic", () => {
    const a = buildKeywordGraph(records, { top: 34, minEdge: 2 })
    const b = buildKeywordGraph(records, { top: 34, minEdge: 2 })
    assert.deepEqual(a, b)
  })
})
