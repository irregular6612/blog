import type { Element, Node, Root } from "hast"
import { visit } from "unist-util-visit"
import { normalizeStatus } from "./papers"

// Pure helpers behind the note page header (NoteMeta, NoteLinks, ArticleTitle).
// Kept free of JSX/SCSS imports so they can be unit tested directly.

export type Frontmatter = Record<string, unknown>

export interface MetaRow {
  key: string
  label: string
  value: string
  href?: string
}

export interface NoteMetaData {
  isPaper: boolean
  rows: MetaRow[]
  topics: string[]
  comment: string
}

// Emoji (incl. keycaps, variation selectors, ZWJ) are dropped from enum-like values.
const EMOJI = /[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{20E3}]/gu

export function stripEmoji(value: string): string {
  return value.replace(EMOJI, "").replace(/\s+/g, " ").trim()
}

function isEmpty(raw: unknown): boolean {
  if (raw == null) return true
  if (typeof raw === "string") return raw.trim() === ""
  if (Array.isArray(raw)) return raw.every(isEmpty)
  return false
}

function toList(raw: unknown): string[] {
  const values = Array.isArray(raw) ? raw : [raw]
  return values
    .filter((v) => !isEmpty(v))
    .map((v) => (v instanceof Date ? formatDate(v) : String(v).trim()))
    .filter(Boolean)
}

function unique(values: string[]): string[] {
  return [...new Set(values)]
}

/** "📄 Summary" | ["📕 Unread", "📄 Summary"] → "Summary" | "Unread / Summary" */
export function formatReadDepth(raw: unknown): string {
  return unique(toList(raw).map(stripEmoji).filter(Boolean)).join(" / ")
}

const STATUS_KO: Record<string, string> = {
  "In progress": "읽는 중",
  Done: "완료",
  "Not Started": "시작 전",
}

/** "▶️ In progress" → "읽는 중", "✅ Done" → "완료", "☑️ Not Started" → "시작 전" */
export function formatReadingStatus(raw: unknown): string {
  if (isEmpty(raw)) return ""
  return STATUS_KO[normalizeStatus(raw)] ?? ""
}

/** Date or "2026-04-02T..." / "2026.4.2" → "2026-04-02"; anything else is returned trimmed. */
export function formatDate(raw: unknown): string {
  if (raw instanceof Date) {
    return Number.isNaN(raw.getTime()) ? "" : raw.toISOString().slice(0, 10)
  }
  if (Array.isArray(raw)) return raw.length > 0 ? formatDate(raw[0]) : ""
  if (raw == null) return ""
  const text = String(raw).trim()
  const m = text.match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})/)
  if (!m) return text
  return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`
}

/** "https://www.nickbostrom.com/superintelligentwill.pdf?x=1" → "nickbostrom.com/superintelligentwill.pdf" */
export function shortenUrl(raw: unknown): string {
  const text = toList(raw)[0] ?? ""
  if (!text) return ""
  let url: URL
  try {
    url = new URL(text)
  } catch {
    return text
  }
  const host = url.hostname.replace(/^www\./, "")
  let path = url.pathname.replace(/\/+$/, "")
  try {
    path = decodeURI(path)
  } catch {
    // keep the encoded path
  }
  return host + path
}

/** "Minds and Machines, Vol. 22, Iss. 2" + 2012 → "Minds and Machines 22(2), 2012" */
export function formatVenue(venueRaw: unknown, yearRaw: unknown): string {
  let venue = toList(venueRaw).join(", ")
  venue = venue
    .replace(/,?\s*Vol(?:ume)?\.?\s*(\d+)\s*,?\s*(?:Iss(?:ue)?|No)\.?\s*(\d+)/i, " $1($2)")
    .replace(/,?\s*Vol(?:ume)?\.?\s*(\d+)/i, " $1")
    .trim()
  const year = toList(yearRaw)[0] ?? ""
  if (!year) return venue
  if (!venue) return year
  return venue.includes(year) ? venue : `${venue}, ${year}`
}

/** "A, B; C" → ["A", "B", "C"] (deduplicated, order kept) */
export function splitTopics(raw: unknown): string[] {
  return unique(
    toList(raw)
      .flatMap((v) => v.split(/[,;]/))
      .map((v) => v.trim())
      .filter(Boolean),
  )
}

export interface Wikilink {
  target: string
  label: string
}

/** "[[AGI.base]]" → { target: "AGI.base", label: "AGI.base" }; "[[a/b|B]]" → label "B" */
export function parseWikilinks(raw: unknown): Wikilink[] {
  return toList(raw).flatMap((v) => {
    const matches = [...v.matchAll(/\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/g)]
    if (matches.length === 0) return [{ target: v, label: v }]
    return matches.map((m) => {
      const target = m[1].trim()
      const label = (m[2] ?? target.split("/").pop() ?? target).trim()
      return { target, label }
    })
  })
}

/** Generic display string for an arbitrary frontmatter value. */
export function formatValue(raw: unknown): string {
  if (raw instanceof Date) return formatDate(raw)
  if (typeof raw === "boolean") return raw ? "예" : "아니오"
  if (raw != null && typeof raw === "object" && !Array.isArray(raw)) return JSON.stringify(raw)
  return toList(raw)
    .map((v) =>
      v.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, t: string, a?: string) => a ?? t),
    )
    .join(", ")
}

function pick(fm: Frontmatter, ...keys: string[]): unknown {
  for (const key of keys) {
    if (!isEmpty(fm[key])) return fm[key]
  }
  return undefined
}

// Keys rendered elsewhere (title, rail, chips, lead) or internal to Quartz/Obsidian.
const HIDDEN_KEYS = new Set(
  [
    "title",
    "draft",
    "tags",
    "tag",
    "linked-bases",
    "linked-canvas",
    "type",
    "aliases",
    "alias",
    "cssclasses",
    "cssclass",
    "permalink",
    "enableToc",
    "comments",
    "lang",
    "publish",
    "description",
    "socialDescription",
    "socialImage",
    "date",
    "created",
    "modified",
    "updated",
    "published",
    "lastmod",
    "Topic",
    "Comment",
    "Reading-Status",
    "Read-Depth",
  ].map((k) => k.toLowerCase()),
)

const AUTHOR_KEYS = ["Author", "authors", "author"]
const VENUE_KEYS = ["Journal/Conference", "venue"]
const YEAR_KEYS = ["Published Year", "year"]
const CATEGORY_KEYS = ["Category"]
const REVIEW_KEYS = ["Review-Date"]
const URL_KEYS = ["URL", "url"]

export function buildNoteMeta(fm: Frontmatter): NoteMetaData {
  const isPaper = String(fm.type ?? "").trim() === "paper"
  const rows: MetaRow[] = []
  const consumed = new Set<string>()
  const use = (keys: string[]) => keys.forEach((k) => consumed.add(k.toLowerCase()))

  const author = formatValue(pick(fm, ...AUTHOR_KEYS))
  use(AUTHOR_KEYS)
  if (author) rows.push({ key: "author", label: "저자", value: author })

  const source = formatVenue(pick(fm, ...VENUE_KEYS), pick(fm, ...YEAR_KEYS))
  use(VENUE_KEYS)
  use(YEAR_KEYS)
  if (source) rows.push({ key: "source", label: "출처", value: source })

  const category = formatValue(pick(fm, ...CATEGORY_KEYS))
  use(CATEGORY_KEYS)
  if (category) rows.push({ key: "category", label: "분류", value: category })

  const depth = [formatReadDepth(fm["Read-Depth"]), formatReadingStatus(fm["Reading-Status"])]
    .filter(Boolean)
    .join(", ")
  if (depth) rows.push({ key: "depth", label: "읽은 깊이", value: depth })

  const review = formatDate(pick(fm, ...REVIEW_KEYS))
  use(REVIEW_KEYS)
  if (review) rows.push({ key: "review", label: "리뷰", value: review })

  const urlRaw = pick(fm, ...URL_KEYS)
  use(URL_KEYS)
  const href = toList(urlRaw)[0]
  if (href) {
    const isLink = /^https?:\/\//i.test(href)
    rows.push({
      key: "url",
      label: "원문",
      value: shortenUrl(href),
      href: isLink ? href : undefined,
    })
  }

  for (const [key, raw] of Object.entries(fm)) {
    const lower = key.toLowerCase()
    if (HIDDEN_KEYS.has(lower) || consumed.has(lower) || isEmpty(raw)) continue
    const value = formatValue(raw)
    if (value) rows.push({ key, label: key, value })
  }

  const comment = toList(fm.Comment).join(" ")
  return { isPaper, rows, topics: splitTopics(fm.Topic), comment }
}

/** Text of a value for the rail "type" row. */
export function noteType(fm: Frontmatter): string {
  return formatValue(fm.type)
}

function isElement(node: unknown): node is Element {
  return (
    typeof node === "object" && node !== null && (node as { type?: unknown }).type === "element"
  )
}

export interface BodyTitle {
  id: string
  text: string
}

export function sameNoteTitle(a: string, b: string): boolean {
  const normalize = (title: string) => title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "")
  return normalize(a) === normalize(b)
}

/** Promote a lone leading H1, or a lone H1 that repeats the title after introductory text. */
export function findBodyTitle(tree: Node | undefined, title?: string): BodyTitle | null {
  if (!tree || (tree as { type?: unknown }).type !== "root") return null
  // Quartz v5's Obsidian renderer may put headings inside a block wrapper.
  const children = (tree as Root).children.filter(isElement).map((element) => {
    if (element.tagName === "h1") return element
    const classes = element.properties.className
    if (!Array.isArray(classes) || !classes.includes("el-h1")) return element
    return (
      element.children.find(
        (child): child is Element => child.type === "element" && child.tagName === "h1",
      ) ?? element
    )
  })
  const headings = children.filter((element) => element.tagName === "h1")
  if (headings.length !== 1) return null
  const heading = headings[0]
  const parts: string[] = []
  visit(heading, "text", (node) => {
    parts.push(node.value)
  })
  const text = parts.join("").trim()
  if (!text || (heading !== children[0] && (!title || !sameNoteTitle(text, title)))) return null
  const id = typeof heading.properties.id === "string" ? heading.properties.id : ""
  return { id, text }
}

export interface TocLike {
  depth: number
  slug: string
}

/** Drop the promoted title heading from the TOC and re-base depths so the top level is 0. */
export function withoutTitleEntry<T extends TocLike>(
  entries: T[],
  titleSlug: string | undefined,
): T[] {
  const kept = titleSlug ? entries.filter((e) => e.slug !== titleSlug) : entries
  if (kept.length === 0) return kept
  const min = Math.min(...kept.map((e) => e.depth))
  return min === 0 ? kept : kept.map((e) => ({ ...e, depth: e.depth - min }))
}

export interface TocBranch {
  entry: TocLike & { text: string }
  children: TocBranch[]
}

export function nestTocEntries(entries: TocBranch["entry"][]): TocBranch[] {
  const roots: TocBranch[] = []
  const parents: TocBranch[] = []
  for (const entry of entries) {
    while (parents.length && parents[parents.length - 1].entry.depth >= entry.depth) parents.pop()
    const branch = { entry, children: [] }
    const siblings = parents[parents.length - 1]?.children ?? roots
    siblings.push(branch)
    parents.push(branch)
  }
  return roots
}
