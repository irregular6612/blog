import test, { describe } from "node:test"
import assert from "node:assert/strict"
import {
  GRAPH_HEIGHT,
  GRAPH_WIDTH,
  layoutKeywordGraph,
  labelInside,
  nodeRadius,
} from "./keywordGraph"

const graph = {
  nodes: [
    { id: "LLM agents", count: 30 },
    { id: "ARC-AGI", count: 3 },
    { id: "Unmodified label", count: 1 },
  ],
  edges: [{ s: 0, t: 1, w: 3 }],
}

describe("layoutKeywordGraph", () => {
  test("preserves engine labels, counts, ordering and even isolated nodes without new inference", () => {
    const result = layoutKeywordGraph(graph)
    assert.deepEqual(
      result.nodes.map(({ id, count }) => ({ id, count })),
      graph.nodes,
    )
    assert.deepEqual(result.edges, graph.edges)
    assert.deepEqual(graph.nodes[0], { id: "LLM agents", count: 30 })
  })
  test("places circles and labels inside the unchanged 760x520 viewBox", () => {
    const many = {
      nodes: Array.from({ length: 34 }, (_, i) => ({ id: `K${i}`, count: 40 - i })),
      edges: [],
    }
    const result = layoutKeywordGraph(many)
    for (const n of result.nodes) {
      assert.ok(Math.abs(n.r - nodeRadius(n.count)) < 0.06)
      assert.ok(n.x - n.r >= 0 && n.x + n.r <= GRAPH_WIDTH, `${n.id} x=${n.x}`)
      assert.ok(n.y - n.r >= 0 && n.y + n.r <= GRAPH_HEIGHT, `${n.id} y=${n.y}`)
      if (!labelInside(n)) assert.ok(n.y + n.r + 13 <= GRAPH_HEIGHT, `${n.id} label`)
      assert.ok(Number.isFinite(n.x) && Number.isFinite(n.y))
    }
  })
  test("is deterministic and leaves empty graphs empty", () => {
    assert.deepEqual(layoutKeywordGraph(graph), layoutKeywordGraph(graph))
    assert.deepEqual(layoutKeywordGraph({ nodes: [], edges: [] }), { nodes: [], edges: [] })
  })
})
