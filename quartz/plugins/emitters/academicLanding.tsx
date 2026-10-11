import type { FullSlug } from "../../util/path"
import { Portfolio as PortfolioComponent } from "../../components"
import { loadPortfolio } from "../../util/portfolio"
import { createLandingEmitter } from "./landingEmitter"

export const AcademicLanding = createLandingEmitter({
  name: "AcademicLanding",
  slug: "index" as FullSlug,
  body: PortfolioComponent,
  load: () => {
    const portfolioData = loadPortfolio()
    return {
      frontmatter: { title: portfolioData.profile.name, tags: [] },
      data: { portfolioData },
    }
  },
})
