import type { FullSlug } from "../../util/path"
import type { QuartzComponent } from "../../components/types"
import { TipsHubPage, TipsSkillsPage, TipsPromptsPage } from "../../components"
import { loadPortfolio } from "../../util/portfolio"
import { loadTips } from "../../util/tips"
import { createLandingEmitter } from "./landingEmitter"

// The three Tips pages share one data file (data/tips.yaml) and differ only in
// slug, body component and title.
function tipsEmitter(name: string, slug: string, body: () => QuartzComponent, label: string) {
  return createLandingEmitter({
    name,
    slug: slug as FullSlug,
    body,
    load: () => ({
      frontmatter: { title: `${loadPortfolio().profile.name} — ${label}`, tags: [] },
      data: { tipsData: loadTips() },
    }),
  })
}

export const TipsPage = tipsEmitter("TipsPage", "tips", TipsHubPage, "Tips")
export const TipsSkills = tipsEmitter("TipsSkills", "tips/skills", TipsSkillsPage, "Skills")
export const TipsPrompts = tipsEmitter("TipsPrompts", "tips/prompts", TipsPromptsPage, "Prompts")
