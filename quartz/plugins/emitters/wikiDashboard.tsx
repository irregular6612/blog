import type { FullSlug } from "../../util/path"
import WikiDashboardComponent from "../../components/pages/WikiDashboard"
import { extractPaperRecord } from "../../util/papers"
import { buildWikiDashboardData, loadWikiSummary } from "../../util/wiki"
import type { WikiPaperInput } from "../../util/wiki"
import { loadWikiPapers, requirePaperAssessment } from "../../util/wikiPapers"
import { createLandingEmitter } from "./landingEmitter"

function firstString(raw: unknown): string {
  const v = Array.isArray(raw) ? raw[0] : raw
  return v == null ? "" : String(v).trim()
}

export const WikiDashboard = createLandingEmitter({
  name: "WikiDashboard",
  slug: "wiki" as FullSlug,
  body: WikiDashboardComponent,
  load: (ctx, allFiles) => {
    const engine = loadWikiPapers(ctx.argv.directory)
    const records: WikiPaperInput[] = allFiles
      .filter((d) => d.frontmatter?.["type"] === "paper" && d.slug)
      .map((d) => {
        const fm = d.frontmatter as Record<string, unknown>
        return {
          ...extractPaperRecord(
            fm,
            d.slug as string,
            requirePaperAssessment(engine, d.slug as string),
          ),
          venue: firstString(fm["Journal/Conference"]),
        }
      })
    const summary = loadWikiSummary(ctx.argv.directory)
    return {
      frontmatter: {
        title: "Research Wiki",
        description: "Policy, structure, coverage, and aggregate health of the research Wiki.",
        tags: [],
      },
      data: { wikiData: buildWikiDashboardData(summary, records, new Date(), engine) },
    }
  },
})
