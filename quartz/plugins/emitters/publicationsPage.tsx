import type { FullSlug } from "../../util/path"
import { Publications as PublicationsComponent } from "../../components"
import { loadPortfolio } from "../../util/portfolio"
import { createLandingEmitter } from "./landingEmitter"

export const PublicationsPage = createLandingEmitter({
  name: "PublicationsPage",
  slug: "publications" as FullSlug,
  body: PublicationsComponent,
  load: () => {
    const portfolioData = loadPortfolio()
    return {
      frontmatter: { title: `${portfolioData.profile.name} — Publications`, tags: [] },
      data: { portfolioData },
    }
  },
})
