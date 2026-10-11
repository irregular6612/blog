// Topic keyword co-occurrence graph for the /wiki dashboard ("관심 지도").
// Pure and deterministic: the same records always yield the same nodes, edges
// and coordinates, so the SVG can be rendered statically at build time.

export interface KeywordNode {
  id: string
  count: number
  x: number
  y: number
  r: number
}

export interface KeywordEdge {
  s: number
  t: number
  w: number
}

export interface KeywordGraph {
  nodes: KeywordNode[]
  edges: KeywordEdge[]
}

export interface KeywordGraphOptions {
  top?: number
  minEdge?: number
  iterations?: number
}

export const GRAPH_WIDTH = 760
export const GRAPH_HEIGHT = 520

const MAX_KEYWORD_LENGTH = 40

// Keywords that are not research topics (placeholders, affiliations).
const STOP_KEYWORDS = new Set(["tbd", "gist ds lab"])

// Lower-cased raw keyword -> canonical label. Covers both true synonyms
// (RL -> Reinforcement Learning) and the preferred casing of common topics.
export const KEYWORD_SYNONYMS: Readonly<Record<string, string>> = {
  "llm agent": "LLM agents",
  "llm agents": "LLM agents",
  "llm-based agents": "LLM agents",
  "ai agent": "LLM agents",
  "ai agents": "LLM agents",
  agents: "LLM agents",
  arc: "ARC-AGI",
  "arc-agi": "ARC-AGI",
  "arc-agi-2": "ARC-AGI",
  "mechanistic interpretability": "Interpretability",
  xai: "Interpretability",
  interpretability: "Interpretability",
  explainability: "Interpretability",
  safety: "AI Safety",
  "ai safety": "AI Safety",
  "llm safety": "AI Safety",
  rl: "Reinforcement Learning",
  "reinforcement learning": "Reinforcement Learning",
  "self-awareness": "Self-awareness",
  "llm self-awareness": "Self-awareness",
  "self-knowledge": "Self-knowledge",
  "llm self-knowledge": "Self-knowledge",
  "llm introspection": "Self-knowledge",
  introspection: "Self-knowledge",
  benchmark: "Benchmark",
  benchmarks: "Benchmark",
  "llm benchmark": "Benchmark",
  "recurrent depth": "Looped transformer",
  "looped transformer": "Looped transformer",
  "looped transformers": "Looped transformer",
  evaluation: "LLM evaluation",
  "llm evaluation": "LLM evaluation",
  reasoning: "Reasoning",
  "llm reasoning": "Reasoning",
  "latent reasoning": "Latent reasoning",
  "theory of mind": "Theory of Mind",
  tom: "Theory of Mind",
  llm: "LLM",
  llms: "LLM",
  "large language model": "LLM",
  "large language models": "LLM",
  metacognition: "Metacognition",
  "self-preservation": "Self-preservation",
  "self-improvement": "Self-improvement",
  "world model": "World model",
  "world models": "World model",
  "question answering": "Question answering",
  "fine-tuning": "Fine-tuning",
  finetuning: "Fine-tuning",
  "self-supervised learning": "Self-supervised learning",
  "test-time compute": "Test-time compute",
  "tool use": "Tool use",
  "llm-as-a-judge": "LLM-as-a-Judge",
  "llm as a judge": "LLM-as-a-Judge",
  alignment: "Alignment",
  hallucination: "Hallucination",
  calibration: "Calibration",
  uncertainty: "Uncertainty",
  survey: "Survey",
  "instrumental convergence": "Instrumental Convergence",
  rlhf: "RLHF",
  scaling: "Scaling",
  "scaling laws": "Scaling",
  generalization: "Generalization",
  "vision transformer": "Vision Transformer",
  vit: "Vision Transformer",
}

export const HOT_COUNT = 25

export function nodeRadius(count: number): number {
  return 8 + Math.sqrt(count) * 3.2
}

// Rough label width at the dashboard's font sizes (11px inside, 12px below).
export function labelWidth(id: string, inside: boolean): number {
  return id.length * (inside ? 6.1 : 6.7)
}

// Labels sit inside circles of r >= 20. Inside a dark (non-hot) circle the
// label is drawn in the page colour, so it only goes inside when it fits;
// otherwise it would vanish where it overflows onto the background.
export function labelInside(node: { id: string; count: number; r: number }): boolean {
  if (node.r < 20) return false
  return node.count >= HOT_COUNT || labelWidth(node.id, true) <= node.r * 2 - 6
}

// Splits a raw Topic string into trimmed keywords, dropping placeholders,
// empties and over-long phrases. No synonym mapping here.
export function splitTopic(topic: string): string[] {
  return topic
    .split(/[,;/]/)
    .map((k) => k.trim())
    .filter((k) => k.length > 0 && k !== "—" && k.length <= MAX_KEYWORD_LENGTH)
    .filter((k) => !STOP_KEYWORDS.has(k.toLowerCase()))
}

// Builds a resolver that maps raw keywords to canonical labels: synonym table
// first, otherwise the most frequent casing seen in the corpus (ties broken
// alphabetically so the choice is deterministic).
export function createKeywordCanonicalizer(topics: string[]): (raw: string) => string {
  const casings = new Map<string, Map<string, number>>()
  for (const topic of topics) {
    for (const raw of splitTopic(topic)) {
      const key = raw.toLowerCase()
      if (KEYWORD_SYNONYMS[key]) continue
      const variants = casings.get(key) ?? new Map<string, number>()
      variants.set(raw, (variants.get(raw) ?? 0) + 1)
      casings.set(key, variants)
    }
  }
  const preferred = new Map<string, string>()
  for (const [key, variants] of casings) {
    const best = [...variants.entries()].sort(
      (a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0),
    )[0]
    preferred.set(key, best[0])
  }
  return (raw: string) => {
    const key = raw.trim().toLowerCase()
    return KEYWORD_SYNONYMS[key] ?? preferred.get(key) ?? raw.trim()
  }
}

// Canonical, de-duplicated keywords of one Topic string.
export function topicKeywords(topic: string, canonical: (raw: string) => string): string[] {
  return [...new Set(splitTopic(topic).map(canonical))]
}

function compareStrings(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

function round1(v: number): number {
  return Math.round(v * 10) / 10
}

interface LayoutNode {
  x: number
  y: number
  r: number
  // Half of the space the node needs horizontally (circle or label).
  half: number
  inside: boolean
}

function labelHalfWidth(id: string, inside: boolean, r: number): number {
  return Math.max(r, labelWidth(id, inside) / 2 + 4)
}

// Deterministic force layout: nodes seeded on a golden-angle spiral (largest
// first, at the centre), then repulsion + weighted edge springs + collision +
// weak gravity, with linear cooling. Positions are clamped inside the viewBox,
// leaving room under small nodes for their labels.
function layout(
  nodes: { id: string; count: number }[],
  edges: KeywordEdge[],
  iterations: number,
): LayoutNode[] {
  const cx = GRAPH_WIDTH / 2
  const cy = GRAPH_HEIGHT / 2
  const golden = Math.PI * (3 - Math.sqrt(5))
  const pos: LayoutNode[] = nodes.map((n, i) => {
    const rad = 34 * Math.sqrt(i + 0.5)
    const r = nodeRadius(n.count)
    const inside = labelInside({ id: n.id, count: n.count, r })
    return {
      x: cx + rad * Math.cos(i * golden) * 1.35,
      y: cy + rad * Math.sin(i * golden),
      r,
      half: labelHalfWidth(n.id, inside, r),
      inside,
    }
  })
  const maxW = Math.max(1, ...edges.map((e) => e.w))
  const k = Math.sqrt((GRAPH_WIDTH * GRAPH_HEIGHT) / Math.max(1, nodes.length)) * 0.62
  const pad = 6

  const clamp = (p: LayoutNode) => {
    const below = p.inside ? 0 : 16
    p.x = Math.min(GRAPH_WIDTH - p.half - pad, Math.max(p.half + pad, p.x))
    p.y = Math.min(GRAPH_HEIGHT - p.r - pad - below, Math.max(p.r + pad, p.y))
  }

  for (let it = 0; it < iterations; it++) {
    const temp = 18 * (1 - it / iterations) + 0.4
    const dx = new Array<number>(pos.length).fill(0)
    const dy = new Array<number>(pos.length).fill(0)

    for (let i = 0; i < pos.length; i++) {
      for (let j = i + 1; j < pos.length; j++) {
        let vx = pos[i].x - pos[j].x
        let vy = pos[i].y - pos[j].y
        let d = Math.hypot(vx, vy)
        if (d < 0.01) {
          // Coincident points: separate along a fixed, index-derived direction.
          vx = Math.cos(i + j)
          vy = Math.sin(i + j)
          d = 0.01
        }
        let f = (k * k) / d
        // Collision on an ellipse-ish footprint: labels are wide, circles round.
        const minGap = footprint(pos[i], vx, d) + footprint(pos[j], vx, d) + 8
        if (d < minGap) f += (minGap - d) * 8
        const ux = vx / d
        const uy = vy / d
        dx[i] += ux * f
        dy[i] += uy * f
        dx[j] -= ux * f
        dy[j] -= uy * f
      }
    }

    for (const e of edges) {
      const a = pos[e.s]
      const b = pos[e.t]
      const vx = a.x - b.x
      const vy = a.y - b.y
      const d = Math.max(0.01, Math.hypot(vx, vy))
      const strength = 0.4 + (e.w / maxW) * 1.2
      const f = ((d * d) / k) * strength
      const ux = vx / d
      const uy = vy / d
      dx[e.s] -= ux * f
      dy[e.s] -= uy * f
      dx[e.t] += ux * f
      dy[e.t] += uy * f
    }

    for (let i = 0; i < pos.length; i++) {
      // Gravity keeps disconnected clusters on screen.
      dx[i] += (cx - pos[i].x) * 0.35
      dy[i] += (cy - pos[i].y) * 0.6
      const len = Math.hypot(dx[i], dy[i])
      if (len > 0) {
        const step = Math.min(len, temp)
        pos[i].x += (dx[i] / len) * step
        pos[i].y += (dy[i] / len) * step
      }
      clamp(pos[i])
    }
  }

  // Overlap removal: push intersecting footprints apart directly, a few
  // dozen sweeps, so the final picture has no stacked circles or labels.
  for (let sweep = 0; sweep < 80; sweep++) {
    let moved = false
    for (let i = 0; i < pos.length; i++) {
      for (let j = i + 1; j < pos.length; j++) {
        let vx = pos[i].x - pos[j].x
        let vy = pos[i].y - pos[j].y
        let d = Math.hypot(vx, vy)
        if (d < 0.01) {
          vx = Math.cos(i + j)
          vy = Math.sin(i + j)
          d = 0.01
        }
        const minGap = footprint(pos[i], vx, d) + footprint(pos[j], vx, d) + 4
        if (d >= minGap) continue
        const push = (minGap - d) / 2
        pos[i].x += (vx / d) * push
        pos[i].y += (vy / d) * push
        pos[j].x -= (vx / d) * push
        pos[j].y -= (vy / d) * push
        clamp(pos[i])
        clamp(pos[j])
        moved = true
      }
    }
    if (!moved) break
  }
  return pos
}

// Distance from a node's centre to the edge of its footprint along a direction:
// the circle vertically, widening towards the label's half-width horizontally.
// Small nodes also reserve the label line under the circle.
function footprint(p: LayoutNode, vx: number, d: number): number {
  const horiz = Math.abs(vx) / d
  return p.r + (p.half - p.r) * horiz + (p.inside ? 0 : 10)
}

export function buildKeywordGraph(
  records: { topic: string }[],
  opts: KeywordGraphOptions = {},
): KeywordGraph {
  const top = opts.top ?? 34
  const minEdge = opts.minEdge ?? 2
  const iterations = opts.iterations ?? 600

  const canonical = createKeywordCanonicalizer(records.map((r) => r.topic))
  const perPaper = records.map((r) => topicKeywords(r.topic, canonical))

  const counts = new Map<string, number>()
  for (const kws of perPaper) {
    for (const kw of kws) counts.set(kw, (counts.get(kw) ?? 0) + 1)
  }
  const ranked = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || compareStrings(a[0], b[0]))
    .slice(0, top)
  const index = new Map(ranked.map(([id], i) => [id, i]))

  const pairs = new Map<string, number>()
  for (const kws of perPaper) {
    const ids = kws
      .map((kw) => index.get(kw))
      .filter((i): i is number => i !== undefined)
      .sort((a, b) => a - b)
    for (let a = 0; a < ids.length; a++) {
      for (let b = a + 1; b < ids.length; b++) {
        const key = `${ids[a]}-${ids[b]}`
        pairs.set(key, (pairs.get(key) ?? 0) + 1)
      }
    }
  }
  const all: KeywordEdge[] = [...pairs.entries()]
    .map(([key, w]) => {
      const [s, t] = key.split("-").map(Number)
      return { s, t, w }
    })
    .sort((a, b) => b.w - a.w || a.s - b.s || a.t - b.t)

  const kept = new Set<string>()
  const edges: KeywordEdge[] = []
  const keep = (e: KeywordEdge) => {
    const key = `${e.s}-${e.t}`
    if (kept.has(key)) return
    kept.add(key)
    edges.push(e)
  }
  for (const e of all) if (e.w >= minEdge) keep(e)
  // Every node keeps at least its strongest co-occurrence, even below minEdge,
  // so no keyword floats alone when it shares any paper with another keyword.
  for (let i = 0; i < ranked.length; i++) {
    const strongest = all.find((e) => e.s === i || e.t === i)
    if (strongest) keep(strongest)
  }
  edges.sort((a, b) => a.s - b.s || a.t - b.t)

  const positions = layout(
    ranked.map(([id, count]) => ({ id, count })),
    edges,
    iterations,
  )
  const nodes: KeywordNode[] = ranked.map(([id, count], i) => ({
    id,
    count,
    x: round1(positions[i].x),
    y: round1(positions[i].y),
    r: round1(nodeRadius(count)),
  }))
  return { nodes, edges }
}
