import type { FullSlug } from "../../util/path"
import { Awards as AwardsComponent } from "../../components"
import { loadPortfolio } from "../../util/portfolio"
import { createLandingEmitter } from "./landingEmitter"

export const AwardsPage = createLandingEmitter({
  name: "AwardsPage",
  slug: "awards" as FullSlug,
  body: AwardsComponent,
  load: () => {
    const portfolioData = loadPortfolio()
    return {
      frontmatter: { title: `${portfolioData.profile.name} — Awards`, tags: [] },
      data: { portfolioData },
    }
  },
})
