// Presentation-only deterministic layout for the Python engine keyword graph.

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

export interface KeywordGraphInput {
  nodes: { id: string; count: number }[]
  edges: KeywordEdge[]
}

export const GRAPH_WIDTH = 760
export const GRAPH_HEIGHT = 520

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

export function layoutKeywordGraph(graph: KeywordGraphInput, iterations = 600): KeywordGraph {
  const positions = layout(graph.nodes, graph.edges, iterations)
  const nodes: KeywordNode[] = graph.nodes.map(({ id, count }, i) => ({
    id,
    count,
    x: round1(positions[i].x),
    y: round1(positions[i].y),
    r: round1(nodeRadius(count)),
  }))
  return { nodes, edges: graph.edges }
}
