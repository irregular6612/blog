import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import breadcrumbsStyle from "./styles/breadcrumbs.scss"
import { FullSlug, SimpleSlug, resolveRelative, simplifySlug } from "../util/path"
import { classNames } from "../util/lang"
import { trieFromAllFiles } from "../util/ctx"

type CrumbData = {
  displayName: string
  path: string
}

interface BreadcrumbOptions {
  /**
   * Symbol between crumbs
   */
  spacerSymbol: string
  /**
   * Name of first crumb
   */
  rootName: string
  /**
   * Whether to look up frontmatter title for folders (could cause performance problems with big vaults)
   */
  resolveFrontmatterTitle: boolean
  /**
   * Whether to display the current page in the breadcrumbs.
   */
  showCurrentPage: boolean
  /**
   * The Obsidian vault is mounted at content/<vaultFolder>. When a page lives under it, the
   * root crumb and the vault folder crumb collapse into one crumb named vaultName that links
   * to vaultTarget (e.g. "Wiki / AI / Papers" instead of "Home / public / AI / Papers").
   */
  vaultFolder?: string
  vaultName: string
  vaultTarget: FullSlug
}

const defaultOptions: BreadcrumbOptions = {
  spacerSymbol: "/",
  rootName: "Home",
  resolveFrontmatterTitle: true,
  showCurrentPage: true,
  vaultFolder: "public",
  vaultName: "Wiki",
  vaultTarget: "wiki" as FullSlug,
}

function formatCrumb(displayName: string, baseSlug: FullSlug, currentSlug: SimpleSlug): CrumbData {
  return {
    displayName: displayName.replaceAll("-", " "),
    path: resolveRelative(baseSlug, currentSlug),
  }
}

export default ((opts?: Partial<BreadcrumbOptions>) => {
  const options: BreadcrumbOptions = { ...defaultOptions, ...opts }
  const Breadcrumbs: QuartzComponent = ({
    fileData,
    allFiles,
    displayClass,
    ctx,
  }: QuartzComponentProps) => {
    const trie = (ctx.trie ??= trieFromAllFiles(allFiles))
    const slugParts = fileData.slug!.split("/")
    const pathNodes = trie.ancestryChain(slugParts)

    if (!pathNodes) {
      return null
    }

    const crumbs: CrumbData[] = pathNodes.map((node, idx) => {
      const crumb = formatCrumb(node.displayName, fileData.slug!, simplifySlug(node.slug))
      if (idx === 0) {
        crumb.displayName = options.rootName
      }

      // For last node (current page), set empty path
      if (idx === pathNodes.length - 1) {
        crumb.path = ""
      }

      return crumb
    })

    const inVault =
      options.vaultFolder !== undefined &&
      pathNodes.length > 2 &&
      pathNodes[1].isFolder &&
      pathNodes[1].slugSegment === options.vaultFolder
    if (inVault) {
      crumbs.splice(0, 2, {
        displayName: options.vaultName,
        path: resolveRelative(fileData.slug!, options.vaultTarget),
      })
    }

    if (!options.showCurrentPage) {
      crumbs.pop()
    }

    if (crumbs.length === 0) {
      return null
    }

    return (
      <nav class={classNames(displayClass, "breadcrumb-container")} aria-label="breadcrumbs">
        {crumbs.map((crumb, index) => (
          <div class="breadcrumb-element">
            {crumb.path ? (
              <a href={crumb.path}>{crumb.displayName}</a>
            ) : (
              <span>{crumb.displayName}</span>
            )}
            {index !== crumbs.length - 1 && (
              <span class="breadcrumb-spacer" aria-hidden="true">
                {options.spacerSymbol}
              </span>
            )}
          </div>
        ))}
      </nav>
    )
  }
  Breadcrumbs.css = breadcrumbsStyle

  return Breadcrumbs
}) satisfies QuartzComponentConstructor
