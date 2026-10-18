import type { FullSlug } from "../../util/path"
import { PapersDashboard as PapersDashboardComponent } from "../../components"
import { aggregate, extractPaperRecord, selectSpotlight } from "../../util/papers"
import type { DashboardData } from "../../util/papers"
import { loadWikiPapers, requirePaperAssessment } from "../../util/wikiPapers"
import { createLandingEmitter } from "./landingEmitter"

export const PapersDashboard = createLandingEmitter({
  name: "PapersDashboard",
  slug: "papers" as FullSlug,
  body: PapersDashboardComponent,
  load: (ctx, allFiles) => {
    const engine = loadWikiPapers(ctx.argv.directory)
    const records = allFiles
      .filter((d) => d.frontmatter?.["type"] === "paper" && d.slug)
      .map((d) =>
        extractPaperRecord(
          d.frontmatter as Record<string, unknown>,
          d.slug as string,
          requirePaperAssessment(engine, d.slug as string),
        ),
      )

    const papersData: DashboardData = {
      records,
      quality: engine.quality,
      aggregate: aggregate(records),
      spotlight: selectSpotlight(records),
    }
    return { frontmatter: { title: "Research Papers", tags: [] }, data: { papersData } }
  },
})
