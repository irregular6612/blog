import { Backlinks } from "@quartz-community/backlinks"
import { Breadcrumbs } from "@quartz-community/breadcrumbs"
import { ContentMeta } from "@quartz-community/content-meta"
import { Graph } from "@quartz-community/graph"
import { Search } from "@quartz-community/search"
import { TagList } from "@quartz-community/tag-list"
import type { QuartzComponent } from "./quartz/components/types"
import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import TopNav from "./quartz/components/TopNav"
import ArticleTitle from "./quartz/components/ArticleTitle"
import { withNoteSections } from "./quartz/components/NoteBody"
import NoteCrumbs from "./quartz/components/NoteCrumbs"
import NoteLinks from "./quartz/components/NoteLinks"
import NoteMeta from "./quartz/components/NoteMeta"
import ReadingProgress from "./quartz/components/ReadingProgress"
import SocialShare from "./quartz/components/SocialShare"
import TableOfContents from "./quartz/components/TableOfContents"
import {
  conceptsPage,
  papersPage,
  portfolioPage,
  profilePages,
  tipsPages,
  wikiPage,
} from "./quartz/plugins/pageTypes/blog"
import { notePage } from "./quartz/plugins/pageTypes/note"

const config = await loadQuartzConfig()
config.plugins.filters.push({
  name: "PortfolioHome",
  shouldPublish(_ctx, [, file]) {
    return (
      file.data.slug !== "index" &&
      (file.data.referencedBy === undefined || file.data.referencedBy.length > 0)
    )
  },
})
config.plugins.pageTypes?.push(
  portfolioPage,
  papersPage,
  wikiPage,
  conceptsPage,
  ...profilePages,
  ...tipsPages,
  notePage,
)

for (const pageType of config.plugins.pageTypes ?? []) {
  if (pageType.layout === "folder" || pageType.layout === "tag") {
    const body = pageType.body
    pageType.body = () => withNoteSections(body(undefined))
  }
}

const topNav = TopNav()
const crumbs = NoteCrumbs({
  breadcrumbs: Breadcrumbs({ showCurrentPage: false }) as unknown as QuartzComponent,
  meta: ContentMeta() as unknown as QuartzComponent,
})
const search = Search() as unknown as QuartzComponent
const toc = TableOfContents({ hideTitleHeading: true })
const title = ArticleTitle({ promoteBodyHeading: true })
const listing = { beforeBody: [topNav, crumbs, title], left: [], right: [search, toc] }

export default config
export const layout = await loadQuartzLayout({
  defaults: {
    beforeBody: [topNav, crumbs, ArticleTitle()],
    header: [],
    left: [],
    right: [search],
    afterBody: [],
    footer: [],
  },
  byPageType: {
    blog: { beforeBody: [topNav], header: [], afterBody: [], footer: [], left: [], right: [] },
    folder: listing,
    tag: listing,
    canvas: { left: [topNav, search] },
    "404": { frame: "default", beforeBody: [topNav, crumbs], right: [] },
    note: {
      header: [ReadingProgress()],
      beforeBody: [topNav, crumbs, title, NoteMeta()],
      afterBody: [TagList() as unknown as QuartzComponent, SocialShare()],
      right: [
        Graph({
          localGraph: { showTags: false, focusOnHover: true, linkDistance: 38 },
          globalGraph: { showTags: false },
        }) as unknown as QuartzComponent,
        search,
        toc,
        NoteLinks(),
        Backlinks() as unknown as QuartzComponent,
      ],
    },
  },
})
