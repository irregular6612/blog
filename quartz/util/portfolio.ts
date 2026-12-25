import fs from "fs"
import path from "path"
import { load } from "js-yaml"

// A translatable string. A plain string means "identical in both languages";
// an { en, ko } object carries the two variants. Both are always rendered into
// the HTML — the active one is shown via the `saved-lang` attribute + CSS.
export type Localized<T> = T | { en: T; ko: T }

export function localizedPair(v: Localized<string>): { en: string; ko: string } {
  return typeof v === "string" ? { en: v, ko: v } : v
}

export interface Contact {
  kind: string
  label: string
  href: string
  soon?: boolean
}

export interface Affiliation {
  lab?: { name: string; url?: string }
  pi?: { name: string; url?: string }
  institution?: { name: string; url?: string; country?: string }
}

export interface Profile {
  name: string
  role: Localized<string>
  affiliation: Affiliation
  bio: Localized<string>
  about?: Localized<string>
  photo?: string
  interests: string[]
  contacts: Contact[]
  // The research question shown as the landing statement, and the part of it
  // that gets the marker underline (must be a substring of `question`).
  question?: Localized<string>
  questionMark?: Localized<string>
}

export interface NewsItem {
  // "YYYY-MM" (shown as "Jan 2026" / "2026.01") or a bare year.
  date: string | number
  html: Localized<string>
}

export interface PublicationLinks {
  pdf?: string
  code?: string
  doi?: string
}

export interface Publication {
  year: number
  // Optional human-friendly date (e.g. "Aug 2026"). Falls back to `year` for
  // display; `year` is always used for sorting.
  date?: string
  title: string
  authors: string
  venue: string
  links?: PublicationLinks
  selected?: boolean
}

export interface Project {
  name: string
  lab: string
  desc?: string
  url?: string
  authors?: string
  venue?: string
  year?: number
  // External project/site link → "Link" button (absolute URL or root-relative
  // path like "static/…"). Absent → no Link button.
  link?: string
  // Venue (conference/journal) page → "Conference page" button. Absolute URL.
  venueLink?: string
  // PDF link → "PDF" button (absolute URL or root-relative static path).
  // Absent → the PDF button renders disabled (placeholder).
  pdf?: string
  abstractKo?: string
  abstractEn?: string
  // One-line description shown under the authors on the landing.
  summary?: Localized<string>
  // When true, the project is also surfaced on the Publications page/teaser.
  published?: boolean
}

export interface Talk {
  title: Localized<string>
  event?: Localized<string>
  venue?: Localized<string>
  date?: string
  poster?: string
  googleSlides?: string
  slides?: string
  preview?: string
}

export interface Award {
  title: string
  org?: string
  year?: string | number
}

export interface CVEntry {
  period: string
  role?: string
  degree?: string
  field?: string
  org: string
  url?: string
}

export interface CVData {
  pdf?: string
  education: CVEntry[]
  experience: CVEntry[]
}

export interface PortfolioData {
  profile: Profile
  news: NewsItem[]
  publications: Publication[]
  projects: Project[]
  talks: Talk[]
  awards: Award[]
  cv: CVData
}

const EMPTY_CV: CVData = { education: [], experience: [] }

export function readYaml<T>(dir: string, file: string, fallback: T): T {
  const fp = path.join(dir, file)
  if (!fs.existsSync(fp)) return fallback
  const parsed = load(fs.readFileSync(fp, "utf-8"))
  return (parsed ?? fallback) as T
}

export function loadPortfolio(dataDir: string = path.join(process.cwd(), "data")): PortfolioData {
  const profile = readYaml<Profile | null>(dataDir, "profile.yaml", null)
  if (!profile) {
    throw new Error(`Portfolio profile not found at ${path.join(dataDir, "profile.yaml")}`)
  }
  return {
    profile,
    news: readYaml<NewsItem[]>(dataDir, "news.yaml", []),
    publications: readYaml<Publication[]>(dataDir, "publications.yaml", []),
    projects: readYaml<Project[]>(dataDir, "projects.yaml", []),
    talks: readYaml<Talk[]>(dataDir, "talks.yaml", []),
    awards: readYaml<Award[]>(dataDir, "awards.yaml", []),
    cv: readYaml<CVData>(dataDir, "cv.yaml", EMPTY_CV),
  }
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

// News date per language: "YYYY-MM" becomes "Jan 2026" in English and
// "2026.01" in Korean; anything else (a bare year) is shown as is.
export function newsDate(date: string | number): { en: string; ko: string } {
  const m = /^(\d{4})-(\d{2})$/.exec(String(date))
  const month = m ? MONTHS[Number(m[2]) - 1] : undefined
  if (!m || !month) return { en: String(date), ko: String(date) }
  return { en: `${month} ${m[1]}`, ko: `${m[1]}.${m[2]}` }
}

export function selectedPublications(pubs: Publication[]): Publication[] {
  const sel = pubs.filter((p) => p.selected)
  const chosen = sel.length > 0 ? sel : pubs
  return chosen.slice().sort((a, b) => b.year - a.year)
}

// Group projects by year, newest year first. Items keep their original order
// within each year. Projects without a year fall into a 0 bucket shown last.
export function projectsByYear(projects: Project[]): { year: number; items: Project[] }[] {
  const groups = new Map<number, Project[]>()
  for (const p of projects) {
    const y = p.year ?? 0
    const arr = groups.get(y) ?? []
    arr.push(p)
    groups.set(y, arr)
  }
  return [...groups.entries()].sort((a, b) => b[0] - a[0]).map(([year, items]) => ({ year, items }))
}

// Projects flagged published, newest year first — these are surfaced on the
// Publications page and the landing's publications teaser.
export function publishedProjects(projects: Project[]): Project[] {
  return projects.filter((p) => p.published).sort((a, b) => (b.year ?? 0) - (a.year ?? 0))
}

export function labBadgeClass(lab: string): "lab-lcbl" | "lab-ds" | "lab-other" {
  const key = lab.trim().toLowerCase()
  if (key === "lcbl") return "lab-lcbl"
  if (key === "ds lab" || key === "dslab") return "lab-ds"
  return "lab-other"
}

// Split prose into sentences at sentence-ending punctuation (optionally
// followed by closing quotes/brackets) that is followed by whitespace. The
// punctuation stays with its sentence; empty pieces are dropped.
export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?\u3002\uff01\uff1f]["'\u201d\u2019)\]]*)\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
}

export interface MarkedText {
  before: string
  mark: string
  after: string
}

// Locate the first occurrence of `phrase` in `text` and split around it, so
// the caller can wrap the match (marker underline, bold author name, ...).
export function markPhrase(text: string, phrase: string): MarkedText | null {
  if (!phrase) return null
  const i = text.indexOf(phrase)
  if (i < 0) return null
  return { before: text.slice(0, i), mark: phrase, after: text.slice(i + phrase.length) }
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

// Lede lines for the landing: the bio split into sentences, with the research
// question (optionally quoted) removed, since the statement below repeats it.
export function ledeLines(bio: string, question?: string): string[] {
  let text = bio.replace(/\s+/g, " ")
  if (question) {
    const quote = "[\"'\u201c\u201d\u2018\u2019]?"
    text = text.replace(new RegExp(quote + escapeRegExp(question) + quote, "g"), "")
  }
  return splitSentences(text)
}

declare module "vfile" {
  interface DataMap {
    portfolioData?: PortfolioData
  }
}
