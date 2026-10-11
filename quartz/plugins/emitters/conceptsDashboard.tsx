import type { FullSlug } from "../../util/path"
import { ConceptsDashboard as ConceptsDashboardComponent } from "../../components"
import { aggregate, extractConceptRecord, selectRecent } from "../../util/concepts"
import type { ConceptDashboardData } from "../../util/concepts"
import { createLandingEmitter } from "./landingEmitter"

export const ConceptsDashboard = createLandingEmitter({
  name: "ConceptsDashboard",
  slug: "concepts" as FullSlug,
  body: ConceptsDashboardComponent,
  load: (_ctx, allFiles) => {
    const records = allFiles
      .filter((d) => d.frontmatter?.["type"] === "concept" && d.slug)
      .map((d) => extractConceptRecord(d.frontmatter as Record<string, unknown>, d.slug as string))

    const conceptsData: ConceptDashboardData = {
      records,
      aggregate: aggregate(records),
      recent: selectRecent(records),
    }
    return { frontmatter: { title: "Concepts", tags: [] }, data: { conceptsData } }
  },
})
