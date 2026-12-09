import type { Root } from "hast"
import { ContentBody } from "@quartz-community/content-page"
import type { QuartzComponent } from "./types"
import { findBodyTitle } from "../util/noteMeta"
import { foldNoteSections } from "../util/noteSections"
import { concatenateResources } from "../util/resources"
import script from "./scripts/noteSections.inline"

export function withNoteSections(Body: QuartzComponent): QuartzComponent {
  const FoldedBody: QuartzComponent = (props) => {
    const title = findBodyTitle(props.tree, props.fileData.frontmatter?.title)
    return <Body {...props} tree={foldNoteSections(props.tree as Root, title?.id)} />
  }
  FoldedBody.css = Body.css
  FoldedBody.beforeDOMLoaded = Body.beforeDOMLoaded
  FoldedBody.afterDOMLoaded = concatenateResources(Body.afterDOMLoaded, script)
  return FoldedBody
}

export default withNoteSections(ContentBody() as unknown as QuartzComponent)
