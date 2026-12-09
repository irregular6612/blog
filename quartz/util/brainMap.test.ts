import { strict as assert } from "node:assert"
import { describe, test } from "node:test"
import type { QuartzPluginData } from "../plugins/vfile"
import { buildBrainGraph } from "./brainMap"
import type { FilePath, FullSlug, SimpleSlug } from "./path"

function note(
  relativePath: string,
  title: string,
  type: string,
  links: string[] = [],
): QuartzPluginData {
  return {
    slug: relativePath.toLowerCase().replace(/\.md$/, "") as FullSlug,
    relativePath: relativePath as FilePath,
    frontmatter: { title, type, tags: [] },
    links: links as SimpleSlug[],
  }
}

function edgeNames(graph: ReturnType<typeof buildBrainGraph>, direct?: boolean) {
  return graph.edges
    .filter((edge) => direct === undefined || edge.direct === direct)
    .map(({ s, t }) => [graph.nodes[s].label, graph.nodes[t].label].sort().join(" / "))
    .sort()
}

describe("home interest map", () => {
  test("shows papers and keyword evidence while deduplicating reciprocal wikilinks", () => {
    const graph = buildBrainGraph(
      [
        note("AI/a.md", "Paper A", "paper", ["ai/persona"]),
        note("AI/b.md", "Paper B", "paper", ["ai/persona"]),
        note("AI/persona.md", "Persona", "concept", ["ai/memory", "ai/missing"]),
        note("AI/memory.md", "Memory", "concept", ["ai/persona"]),
        note("AI/private.md", "Unlisted", "concept", ["ai/memory"]),
        note("AI/hub.md", "Hub", "hub", ["ai/persona"]),
      ].map((file) => (file.slug === "ai/private" ? { ...file, unlisted: true } : file)),
      new Map([
        ["ai/a", ["Agents", "Persona"]],
        ["ai/b", ["agents", "persona"]],
      ]),
    )
    assert.deepEqual(edgeNames(graph, true), [
      "Memory / Persona",
      "Paper A / Persona",
      "Paper B / Persona",
    ])
    assert.deepEqual(edgeNames(graph, false), [
      "Agents / Paper A",
      "Agents / Paper B",
      "Agents / Persona",
    ])
    assert.equal(graph.nodes.find((node) => node.label === "Persona")?.kind, "mixed")
    assert.equal(graph.nodes.find((node) => node.label === "Agents")?.notes.length, 2)
    const reciprocal = graph.edges.find(
      ({ s, t }) => [graph.nodes[s].label, graph.nodes[t].label].sort().join() === "Memory,Persona",
    )
    assert.equal(reciprocal?.w, 1)
    assert.ok(!graph.nodes.some((node) => ["Unlisted", "Hub"].includes(node.label)))
  })

  test("keeps cross-domain wikilinks and evidence from papers without requiring keywords", () => {
    const graph = buildBrainGraph(
      [
        note("AI/attention.md", "Attention", "concept", ["mathematics/gradient"]),
        note("Mathematics/gradient.md", "Gradient", "concept"),
        note("Psychology/p.md", "Psychology paper", "paper", ["ai/attention"]),
        note("Neuroscience/memory.md", "Memory", "concept"),
        note("Information-Theory/entropy.md", "Entropy", "concept"),
      ],
      new Map(),
    )
    assert.deepEqual(
      graph.groups.map(({ id }) => id),
      ["ai", "psychology", "mathematics", "information-theory"],
    )
    assert.deepEqual(edgeNames(graph, true), [
      "Attention / Gradient",
      "Attention / Psychology paper",
    ])
    assert.ok(graph.nodes.some((node) => node.label === "Entropy"))
  })
})
