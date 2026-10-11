import type { QuartzEmitterPlugin } from "../types"
import type { QuartzComponent, QuartzComponentProps } from "../../components/types"
import HeaderConstructor from "../../components/Header"
import BodyConstructor from "../../components/Body"
import { pageResources, renderPage } from "../../components/renderPage"
import type { FullPageLayout } from "../../cfg"
import { pathToRoot } from "../../util/path"
import type { FullSlug } from "../../util/path"
import type { BuildCtx } from "../../util/ctx"
import { landingLayout, sharedPageComponents } from "../../../quartz.layout"
import { write } from "./helpers"
import { defaultProcessedContent } from "../vfile"
import type { QuartzPluginData } from "../vfile"

export interface LandingPageData {
  frontmatter: QuartzPluginData["frontmatter"]
  data: Partial<QuartzPluginData>
}

export interface LandingEmitterSpec {
  name: string
  slug: FullSlug
  body: () => QuartzComponent
  load: (ctx: BuildCtx, allFiles: QuartzPluginData[]) => LandingPageData
}

// Builds a single-page emitter that renders `body` with the landing layout
// (TopNav, no sidebars) at `slug`. `load` runs once per emit and supplies the
// page frontmatter plus the extra vfile data the body component reads.
export function createLandingEmitter(
  spec: LandingEmitterSpec,
): QuartzEmitterPlugin<Partial<FullPageLayout>> {
  const { name, slug, body, load } = spec
  return (userOpts) => {
    const opts = {
      ...sharedPageComponents,
      ...landingLayout,
      pageBody: body(),
      ...userOpts,
    } as FullPageLayout

    const {
      head: Head,
      header,
      beforeBody,
      pageBody,
      afterBody,
      left,
      right,
      footer: Footer,
    } = opts
    const Header = HeaderConstructor()
    const Body = BodyConstructor()

    return {
      name,
      getQuartzComponents() {
        return [
          Head,
          Header,
          Body,
          ...header,
          ...beforeBody,
          pageBody,
          ...afterBody,
          ...left,
          ...right,
          Footer,
        ]
      },
      async *emit(ctx, content, resources) {
        const allFiles = content.map((c) => c[1].data)
        const cfg = ctx.cfg.configuration
        const { frontmatter, data } = load(ctx, allFiles)

        const [tree, vfile] = defaultProcessedContent({ slug, frontmatter })
        Object.assign(vfile.data, data)

        const externalResources = pageResources(pathToRoot(slug), resources)
        const componentData: QuartzComponentProps = {
          ctx,
          fileData: vfile.data,
          externalResources,
          cfg,
          children: [],
          tree,
          allFiles,
        }

        const renderedContent = renderPage(cfg, slug, componentData, opts, externalResources)
        yield write({ ctx, content: renderedContent, slug, ext: ".html" })
      },
    }
  }
}
