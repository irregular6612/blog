import { buildBrainGraph } from "../../util/brainMap"
import type { BrainGraph } from "../../util/brainMap"
import type { PageGenerator, QuartzPageTypePluginInstance } from "../types"
import Portfolio from "../../components/pages/Portfolio"
import PapersDashboard from "../../components/pages/PapersDashboard"
import CV from "../../components/pages/CV"
import Activity from "../../components/pages/Activity"
import Post from "../../components/pages/Post"
import AIWorkspace from "../../components/pages/AIWorkspace"
import Projects from "../../components/pages/Projects"
import Talks from "../../components/pages/Talks"
import Awards from "../../components/pages/Awards"
import ConceptsDashboard from "../../components/pages/ConceptsDashboard"
import { TipsHubPage, TipsSkillsPage, TipsPromptsPage } from "../../components/pages/Tips"
import WikiDashboard from "../../components/pages/WikiDashboard"
import {
  aggregate as aggregateConcepts,
  extractConceptRecord,
  selectRecent,
} from "../../util/concepts"
import { loadTips } from "../../util/tips"
import { loadPortfolio, localizedPair } from "../../util/portfolio"
import { aggregate, extractPaperRecord, selectSpotlight } from "../../util/papers"
import { layoutKeywordGraph } from "../../util/keywordGraph"
import { buildWikiDashboardData, loadWikiSummary, type WikiNoteRow } from "../../util/wiki"
import { loadWikiPapers, requirePaperAssessment } from "../../util/wikiPapers"

// The Wiki engine keys assessments by the v4 file slug, preserving case and punctuation.
function engineSlug(relativePath: string): string {
  return relativePath
    .replace(/\.md$/, "")
    .replace(/\s/g, "-")
    .replace(/&/g, "-and-")
    .replace(/%/g, "-percent")
    .replace(/[?#]/g, "")
    .replace(/_index$/, "index")
}

function loadPaperRecords({ ctx, content }: Parameters<PageGenerator>[0]) {
  const engine = loadWikiPapers(ctx.argv.directory)
  const records = content.flatMap(([, { data }]) => {
    if (data.frontmatter?.type !== "paper" || !data.slug || !data.relativePath) return []
    const legacySlug = engineSlug(data.relativePath)
    const assessment = requirePaperAssessment(engine, legacySlug)
    return [
      {
        ...extractPaperRecord(data.frontmatter, legacySlug, assessment),
        slug: data.slug,
        venue: String(data.frontmatter["Journal/Conference"] ?? ""),
      },
    ]
  })
  return { engine, records }
}

export const portfolioPage: QuartzPageTypePluginInstance = {
  name: "Portfolio",
  match: () => false,
  layout: "blog",
  frame: "full-width",
  body: Portfolio,
  generate(args) {
    const { records } = loadPaperRecords(args)
    const brainGraph = buildBrainGraph(
      args.content.map(([, file]) => file.data),
      new Map(records.map((record) => [record.slug, record.topics])),
    )
    const portfolioData = loadPortfolio()
    const title = portfolioData.profile.name
    return [
      {
        slug: "index",
        title,
        data: {
          portfolioData,
          brainGraph,
          frontmatter: {
            title,
            tags: [],
            description: localizedPair(portfolioData.profile.bio).ko,
            socialDescription:
              "인간다운 AI를 연구하는 GIST DS Lab 학부 연구생 박주현입니다. 연구와 논문 요약, 서로 연결된 개념 노트를 공개합니다.",
          },
        },
      },
    ]
  },
}

export const papersPage: QuartzPageTypePluginInstance = {
  name: "PapersDashboard",
  match: () => false,
  layout: "blog",
  frame: "full-width",
  body: PapersDashboard,
  generate(args) {
    const { engine, records } = loadPaperRecords(args)
    return [
      {
        slug: "tools/wiki/papers",
        title: "Research Papers",
        data: {
          frontmatter: {
            title: "Research Papers",
            tags: [],
            description: "AI와 인지과학을 중심으로 읽은 논문을 주제별로 모았습니다.",
          },
          papersData: {
            records,
            quality: engine.quality,
            aggregate: aggregate(records),
            spotlight: selectSpotlight(records),
            graph: layoutKeywordGraph(engine.graph),
          },
        },
      },
    ]
  },
}

export const wikiPage: QuartzPageTypePluginInstance = {
  name: "WikiDashboard",
  match: () => false,
  layout: "blog",
  frame: "full-width",
  body: WikiDashboard,
  generate(args) {
    const { engine, records } = loadPaperRecords(args)
    const summary = loadWikiSummary(args.ctx.argv.directory)
    const otherNotes = args.content.flatMap(([, { data }]): WikiNoteRow[] => {
      const fm = data.frontmatter
      if (!fm || typeof fm.type !== "string" || fm.type === "paper" || !data.slug) return []
      const topics = Array.isArray(fm.Topic) ? fm.Topic : [fm.Topic]
      return [
        {
          type: fm.type,
          slug: data.slug,
          title: fm.title,
          author: "",
          year: null,
          venue: "",
          category: fm.type,
          topics: topics.filter((topic): topic is string => typeof topic === "string"),
        },
      ]
    })
    return [
      {
        slug: "tools/wiki/index",
        title: "Research Wiki",
        data: {
          frontmatter: {
            title: "Research Wiki",
            tags: [],
            description:
              "박주현의 공개 연구 위키에서 논문 요약과 개념 노트, 둘 사이의 연결을 살펴봅니다.",
          },
          wikiData: buildWikiDashboardData(summary, records, otherNotes, engine),
        },
      },
    ]
  },
}

export const profilePages: QuartzPageTypePluginInstance[] = [
  { slug: "cv", label: "CV", description: "박주현의 학력과 연구 경험.", body: CV },
  {
    slug: "activity/index",
    label: "Activity",
    description: "박주현의 발표와 수상.",
    body: Activity,
  },
  { slug: "activity/post", label: "Post", description: "박주현의 글.", body: Post },
  {
    slug: "projects",
    label: "Projects",
    description: "박주현의 연구 프로젝트와 결과물.",
    body: Projects,
  },
  {
    slug: "activity/talks",
    label: "Talks",
    description: "박주현의 발표와 세미나 목록.",
    body: Talks,
  },
  {
    slug: "activity/awards",
    label: "Awards",
    description: "박주현의 수상과 장학 이력.",
    body: Awards,
  },
].map(({ slug, label, description, body }) => ({
  name: label,
  match: () => false,
  layout: "blog",
  frame: "full-width",
  body,
  generate() {
    const portfolioData = loadPortfolio()
    const title = `${portfolioData.profile.name} — ${label}`
    return [{ slug, title, data: { frontmatter: { title, tags: [], description }, portfolioData } }]
  },
}))

export const conceptsPage: QuartzPageTypePluginInstance = {
  name: "Concepts",
  match: () => false,
  layout: "blog",
  frame: "full-width",
  body: ConceptsDashboard,
  generate({ content }) {
    const records = content.flatMap(([, { data }]) => {
      if (data.frontmatter?.type !== "concept" || !data.slug || data.unlisted) return []
      const record = extractConceptRecord(data.frontmatter, data.slug)
      record.domain = data.relativePath?.includes("/") ? data.relativePath.split("/")[0] : "기타"
      return [record]
    })
    const title = "Concepts"
    return [
      {
        slug: "tools/wiki/concepts",
        title,
        data: {
          frontmatter: {
            title,
            tags: [],
            description: "박주현의 공개 개념 노트를 분야별로 탐색합니다.",
          },
          conceptsData: {
            records,
            aggregate: aggregateConcepts(records),
            recent: selectRecent(records),
          },
        },
      },
    ]
  },
}

export const tipsPages: QuartzPageTypePluginInstance[] = [
  {
    slug: "tools/index",
    label: "Tools",
    description: "박주현이 실제로 쓰는 AI 작업 환경, 스킬, 프롬프트.",
    body: TipsHubPage,
  },
  {
    slug: "tools/ai-workspace",
    label: "AI Workspace",
    description: "나의 AI 작업실",
    body: AIWorkspace,
  },
  {
    slug: "tools/skills",
    label: "Skills",
    description: "박주현이 AI 작업에 사용하는 스킬과 사용 사례.",
    body: TipsSkillsPage,
  },
  {
    slug: "tools/prompts",
    label: "Prompts",
    description: "논문 그림, 프로젝트 페이지, 영상 제작에 사용한 프롬프트와 작업 예시.",
    body: TipsPromptsPage,
  },
].map(({ slug, label, description, body }) => ({
  name: label,
  match: () => false,
  layout: "blog",
  frame: "full-width",
  body,
  generate() {
    const title = `${loadPortfolio().profile.name} — ${label}`
    return [
      {
        slug,
        title,
        data: { frontmatter: { title, tags: [], description }, tipsData: loadTips() },
      },
    ]
  },
}))

declare module "vfile" {
  interface DataMap {
    brainGraph?: BrainGraph
  }
}
