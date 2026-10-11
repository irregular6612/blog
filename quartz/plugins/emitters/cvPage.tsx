import type { FullSlug } from "../../util/path"
import { CV as CVComponent } from "../../components"
import { loadPortfolio } from "../../util/portfolio"
import { createLandingEmitter } from "./landingEmitter"

export const CVPage = createLandingEmitter({
  name: "CVPage",
  slug: "cv" as FullSlug,
  body: CVComponent,
  load: () => {
    const portfolioData = loadPortfolio()
    return {
      frontmatter: { title: `${portfolioData.profile.name} — CV`, tags: [] },
      data: { portfolioData },
    }
  },
})
