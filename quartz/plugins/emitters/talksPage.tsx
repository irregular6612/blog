import type { FullSlug } from "../../util/path"
import { Talks as TalksComponent } from "../../components"
import { loadPortfolio } from "../../util/portfolio"
import { createLandingEmitter } from "./landingEmitter"

export const TalksPage = createLandingEmitter({
  name: "TalksPage",
  slug: "talks" as FullSlug,
  body: TalksComponent,
  load: () => {
    const portfolioData = loadPortfolio()
    return {
      frontmatter: { title: `${portfolioData.profile.name} — Talks`, tags: [] },
      data: { portfolioData },
    }
  },
})
