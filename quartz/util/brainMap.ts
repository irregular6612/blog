import type { QuartzPluginData } from "../plugins/vfile"
import type { KeywordEdge } from "./keywordGraph"
import { simplifySlug, type FullSlug } from "./path"

const domains = [
  {
    id: "ai",
    ko: "인공지능",
    en: "AI",
    roots: ["ai", "reinforcement learning"],
    concepts: 72,
    papers: 16,
    keywords: 14,
  },
  {
    id: "psychology",
    ko: "심리·인지",
    en: "Psychology & cognition",
    roots: ["psychology", "neuroscience"],
    concepts: 26,
    papers: 12,
    keywords: 10,
  },
  {
    id: "mathematics",
    ko: "수학",
    en: "Mathematics",
    roots: ["mathematics"],
    concepts: 36,
    papers: 4,
    keywords: 5,
  },
  {
    id: "information-theory",
    ko: "정보이론",
    en: "Information theory",
    roots: ["information-theory"],
    concepts: 27,
    papers: 4,
    keywords: 5,
  },
  {
    id: "statistics",
    ko: "통계",
    en: "Statistics",
    roots: ["statistics"],
    concepts: 36,
    papers: 4,
    keywords: 5,
  },
]

type Note = { slug: FullSlug; title: string }
type MapNote = Note & { type: "paper" | "concept"; group: string; topics: Map<string, string> }
type Node = {
  id: string
  label: string
  group: string
  kind: "concept" | "keyword" | "mixed" | "paper"
  notes: Note[]
}

type BrainEdge = KeywordEdge & { direct: boolean }

export interface BrainGraph {
  groups: { id: string; ko: string; en: string }[]
  nodes: Node[]
  edges: BrainEdge[]
}

const topicKey = (label: string) => label.normalize("NFC").trim().toLowerCase()
const compareText = (a: Note, b: Note) =>
  a.title.localeCompare(b.title) || a.slug.localeCompare(b.slug)

export function buildBrainGraph(
  files: QuartzPluginData[],
  paperTopics: ReadonlyMap<string, string[]>,
): BrainGraph {
  const published = files.filter((file) => file.slug && !file.unlisted)
  const notes = published.flatMap<MapNote>((file) => {
    const { slug, relativePath, frontmatter } = file
    const title = frontmatter?.title
    const type = frontmatter?.type
    const root = relativePath?.split("/")[0]?.toLowerCase() ?? ""
    const domain = domains.find(({ roots }) => roots.includes(root))
    if (!slug || !title || !domain || (type !== "paper" && type !== "concept")) return []
    const topics = new Map<string, string>()
    for (const label of paperTopics.get(slug) ?? []) {
      const key = topicKey(label)
      if (key && !topics.has(key)) topics.set(key, label)
    }
    return [{ slug, title, type, group: domain.id, topics }]
  })

  // Hermes counts each resolved wikilink once per pair, regardless of its direction.
  const bySlug = new Map(notes.map((note) => [simplifySlug(note.slug), note]))
  const adjacency = new Map(notes.map((note) => [note.slug, new Set<FullSlug>()]))
  for (const file of published) {
    const source = file.slug && bySlug.get(simplifySlug(file.slug))
    if (!source) continue
    for (const targetSlug of file.links ?? []) {
      const target = bySlug.get(targetSlug)
      if (!target || source === target) continue
      adjacency.get(source.slug)?.add(target.slug)
      adjacency.get(target.slug)?.add(source.slug)
    }
  }
  const degree = (note: Note) => adjacency.get(note.slug)?.size ?? 0
  const compareDegree = (a: Note, b: Note) => degree(b) - degree(a) || compareText(a, b)

  const groups: BrainGraph["groups"] = []
  const nodes: Node[] = []
  const noteIndices = new Map<FullSlug, number>()
  const paperKeywords = new Map<FullSlug, number[]>()

  function addNote(note: MapNote, kind: "paper" | "concept") {
    noteIndices.set(note.slug, nodes.length)
    nodes.push({
      id: note.slug,
      label: note.title,
      group: note.group,
      kind,
      notes: [{ slug: note.slug, title: note.title }],
    })
  }

  for (const domain of domains) {
    const members = notes.filter((note) => note.group === domain.id)
    if (!members.length) continue
    groups.push({ id: domain.id, ko: domain.ko, en: domain.en })
    const concepts = members.filter(({ type }) => type === "concept").sort(compareDegree)
    const papers = members.filter(({ type }) => type === "paper").sort(compareDegree)
    const selected = concepts.slice(0, domain.concepts)
    for (const note of selected) addNote(note, "concept")
    const conceptNames = new Map(selected.map((note) => [topicKey(note.title), note.slug]))

    const topics = new Map<string, { label: string; members: MapNote[] }>()
    for (const paper of papers) {
      for (const [key, label] of paper.topics) {
        const topic = topics.get(key) ?? { label, members: [] }
        topic.members.push(paper)
        topics.set(key, topic)
      }
    }

    const ranked = [...topics].sort(
      ([a, x], [b, y]) => y.members.length - x.members.length || a.localeCompare(b),
    )
    const displayedTopics = ranked
      .filter(([, topic]) => topic.members.length >= 2 || papers.length <= domain.papers)
      .slice(0, domain.keywords)

    // Give each leading paper topic a representative note, then fill slots by wikilink degree.
    const featured = new Set(displayedTopics.map(([, topic]) => topic.members[0]))
    const candidates = new Set([...featured, ...papers.filter((paper) => degree(paper) > 0)])
    for (const paper of [...candidates].slice(0, domain.papers)) addNote(paper, "paper")

    for (const [key, topic] of displayedTopics) {
      const slug = conceptNames.get(key)
      let index = slug === undefined ? undefined : noteIndices.get(slug)
      if (index === undefined) {
        index = nodes.length
        nodes.push({
          id: `keyword:${domain.id}:${key}`,
          label: topic.label,
          group: domain.id,
          kind: "keyword",
          notes: topic.members.map(({ slug, title }) => ({ slug, title })),
        })
      } else {
        nodes[index].kind = "mixed"
        nodes[index].notes.push(...topic.members.map(({ slug, title }) => ({ slug, title })))
      }
      for (const { slug: paper } of topic.members) {
        const indices = paperKeywords.get(paper) ?? []
        indices.push(index)
        paperKeywords.set(paper, indices)
      }
    }
  }

  const edges = new Map<string, BrainEdge>()
  function connect(a: number, b: number, direct: boolean, seen?: Set<string>) {
    if (a === b) return
    const s = Math.min(a, b)
    const t = Math.max(a, b)
    const key = `${s}:${t}`
    if (seen?.has(key)) return
    seen?.add(key)
    const edge = edges.get(key) ?? { s, t, w: 0, direct: false }
    edge.w++
    edge.direct ||= direct
    edges.set(key, edge)
  }

  for (const [slug, neighbors] of adjacency) {
    const source = noteIndices.get(slug)
    if (source === undefined) continue
    for (const neighbor of neighbors) {
      const target = noteIndices.get(neighbor)
      if (target !== undefined && source < target) connect(source, target, true)
    }
  }
  for (const [slug, keywords] of paperKeywords) {
    const seen = new Set<string>()
    const paper = noteIndices.get(slug)
    const neighbors = [...(adjacency.get(slug) ?? [])].flatMap((neighbor) => {
      const index = noteIndices.get(neighbor)
      return index === undefined || nodes[index].kind === "paper" ? [] : [index]
    })
    for (const keyword of keywords) {
      if (paper !== undefined) connect(paper, keyword, false, seen)
      for (const neighbor of [...keywords, ...neighbors]) connect(keyword, neighbor, false, seen)
    }
  }

  return { groups, nodes, edges: [...edges.values()] }
}
