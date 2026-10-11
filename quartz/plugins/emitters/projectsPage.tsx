import type { FullSlug } from "../../util/path"
import { Projects as ProjectsComponent } from "../../components"
import { loadPortfolio } from "../../util/portfolio"
import { createLandingEmitter } from "./landingEmitter"

export const ProjectsPage = createLandingEmitter({
  name: "ProjectsPage",
  slug: "projects" as FullSlug,
  body: ProjectsComponent,
  load: () => {
    const portfolioData = loadPortfolio()
    return {
      frontmatter: { title: `${portfolioData.profile.name} — Projects`, tags: [] },
      data: { portfolioData },
    }
  },
})
