import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { classNames } from "../util/lang"
import { concatenateResources } from "../util/resources"

interface NoteCrumbsOptions {
  breadcrumbs: QuartzComponent
  meta: QuartzComponent
}

// The crumbs line above the note title: breadcrumbs on the left, date and reading time at the
// right end. It also carries the `note-root` marker that switches #quartz-body to the note
// layout in quartz/styles/note.scss (`note-wide` for canvas/base pages that need the width).
export default ((opts: NoteCrumbsOptions) => {
  const { breadcrumbs: Crumbs, meta: Meta } = opts

  const NoteCrumbs: QuartzComponent = (props: QuartzComponentProps) => {
    const path = props.fileData.filePath ?? ""
    const wide = path.endsWith(".canvas") || path.endsWith(".base")
    const isIndex = props.fileData.slug === "index"
    return (
      <div
        class={classNames(
          props.displayClass,
          "note-root",
          "note-crumbs",
          ...(wide ? ["note-wide"] : []),
        )}
      >
        {!isIndex && <Crumbs {...props} />}
        {!isIndex && <Meta {...props} />}
      </div>
    )
  }

  NoteCrumbs.css = concatenateResources(Crumbs.css, Meta.css)
  NoteCrumbs.beforeDOMLoaded = concatenateResources(Crumbs.beforeDOMLoaded, Meta.beforeDOMLoaded)
  NoteCrumbs.afterDOMLoaded = concatenateResources(Crumbs.afterDOMLoaded, Meta.afterDOMLoaded)
  return NoteCrumbs
}) satisfies QuartzComponentConstructor<NoteCrumbsOptions>
