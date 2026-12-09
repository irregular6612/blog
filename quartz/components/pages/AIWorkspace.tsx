import { readFileSync } from "node:fs"
import type { QuartzComponent } from "../types"
import style from "../styles/aiWorkspace.scss"

const article = readFileSync("data/ai-workspace.html", "utf8")
const AIWorkspace: QuartzComponent = () => (
  <div
    class="portfolio-root ai-workspace"
    lang="ko"
    dangerouslySetInnerHTML={{ __html: article }}
  />
)
AIWorkspace.css = style
export default () => AIWorkspace
