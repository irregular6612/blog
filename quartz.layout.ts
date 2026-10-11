import { PageLayout, SharedLayout, FullPageLayout } from "./quartz/cfg"
import * as Component from "./quartz/components"

// components shared across all pages
export const sharedPageComponents: SharedLayout = {
  head: Component.Head(),
  header: [Component.ReadingProgress()],
  afterBody: [Component.KeyboardShortcuts()],
  footer: Component.Footer({
    links: {
      GitHub: "https://github.com/irregular6612",
    },
  }),
}

// components for pages that display a single page (e.g. a single note)
// Note layout (mockup #pg-note): TopNav, then a main column (crumbs line, title, NoteMeta card)
// and a right rail (search, TOC, connections, backlinks). NoteCrumbs carries the `.note-root`
// marker that quartz/styles/note.scss uses to swap the Quartz grid for the note frame.
export const defaultContentPageLayout: PageLayout = {
  beforeBody: [
    Component.TopNav(),
    Component.NoteCrumbs({
      breadcrumbs: Component.Breadcrumbs({ showCurrentPage: false }),
      meta: Component.ContentMeta(),
    }),
    Component.ArticleTitle({ promoteBodyHeading: true }),
    Component.ConditionalRender({
      component: Component.NoteMeta(),
      condition: (page) => page.fileData.slug !== "index",
    }),
  ],
  afterBody: [
    Component.ConditionalRender({
      component: Component.RecentNotes({
        title: "📝 최근 게시글",
        limit: 5,
        showTags: true,
        filter: (f) => f.slug !== "index",
      }),
      condition: (page) => page.fileData.slug === "index",
    }),
    Component.ConditionalRender({
      component: Component.TagList(),
      condition: (page) => page.fileData.slug !== "index",
    }),
    Component.ConditionalRender({
      component: Component.SocialShare(),
      condition: (page) => page.fileData.slug !== "index",
    }),
  ],
  left: [],
  right: [
    Component.Search(),
    Component.TableOfContents({ hideTitleHeading: true }),
    Component.ConditionalRender({
      component: Component.NoteLinks(),
      condition: (page) => page.fileData.slug !== "index",
    }),
    Component.Backlinks(),
  ],
}

// components for pages that display lists of pages  (e.g. tags or folders)
export const defaultListPageLayout: PageLayout = {
  beforeBody: [Component.Breadcrumbs(), Component.ArticleTitle(), Component.ContentMeta()],
  left: [
    Component.PageTitle(),
    Component.MobileOnly(Component.Spacer()),
    Component.Flex({
      components: [
        {
          Component: Component.Search(),
          grow: true,
        },
        { Component: Component.Darkmode() },
      ],
    }),
    Component.Explorer(),
  ],
  right: [],
}

// Sidebar-less layout for portfolio surfaces (landing, CV, papers dashboard).
// Emitters spread sharedPageComponents first, then landingLayout — so header: []
// here drops the shared ReadingProgress bar; empty left/right drop wiki sidebars.
export const landingLayout: Partial<FullPageLayout> = {
  header: [],
  beforeBody: [Component.TopNav()],
  afterBody: [],
  left: [],
  right: [],
  // Portfolio surfaces drop the footer entirely (no Quartz credit / Blog link).
  footer: Component.Footer({ links: {} }),
}
