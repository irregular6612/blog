import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import legacyStyle from "./styles/legacyToc.scss"
import modernStyle from "./styles/toc.scss"
import { classNames } from "../util/lang"

// @ts-ignore
import script from "./scripts/toc.inline"
import { i18n } from "../i18n"
import { findBodyTitle, withoutTitleEntry } from "../util/noteMeta"

interface Options {
  layout: "modern" | "legacy"
  /**
   * Drop the body h1 that ArticleTitle({ promoteBodyHeading: true }) shows as the page title,
   * so the rail TOC starts at the note's own sections.
   */
  hideTitleHeading: boolean
}

const defaultOptions: Options = {
  layout: "modern",
  hideTitleHeading: false,
}

export default ((opts?: Partial<Options>) => {
  const layout = opts?.layout ?? defaultOptions.layout
  const hideTitleHeading = opts?.hideTitleHeading ?? defaultOptions.hideTitleHeading

  // Mockup rail TOC: a muted label, then a hairline list whose active item gets an
  // --accent bar (toc.inline.ts toggles `.on` while scrolling).
  const TableOfContents: QuartzComponent = ({
    fileData,
    displayClass,
    cfg,
    tree,
  }: QuartzComponentProps) => {
    if (!fileData.toc) {
      return null
    }
    const titleSlug = hideTitleHeading ? findBodyTitle(tree)?.id : undefined
    const entries = withoutTitleEntry(fileData.toc, titleSlug)
    if (entries.length === 0) {
      return null
    }

    return (
      <nav
        class={classNames(displayClass, "toc")}
        aria-label={i18n(cfg.locale).components.tableOfContents.title}
      >
        <div class="lab2 toc-label">{i18n(cfg.locale).components.tableOfContents.title}</div>
        <ol class="toc-content">
          {entries.map((tocEntry) => (
            <li
              key={tocEntry.slug}
              class={`depth-${tocEntry.depth}${tocEntry.depth > 0 ? " sub" : ""}`}
            >
              <a href={`#${tocEntry.slug}`} data-for={tocEntry.slug}>
                {tocEntry.text}
              </a>
            </li>
          ))}
        </ol>
      </nav>
    )
  }

  TableOfContents.css = modernStyle
  TableOfContents.afterDOMLoaded = script

  const LegacyTableOfContents: QuartzComponent = ({ fileData, cfg }: QuartzComponentProps) => {
    if (!fileData.toc) {
      return null
    }
    return (
      <details class="toc" open={!fileData.collapseToc}>
        <summary>
          <h3>{i18n(cfg.locale).components.tableOfContents.title}</h3>
        </summary>
        <ul>
          {fileData.toc.map((tocEntry) => (
            <li key={tocEntry.slug} class={`depth-${tocEntry.depth}`}>
              <a href={`#${tocEntry.slug}`} data-for={tocEntry.slug}>
                {tocEntry.text}
              </a>
            </li>
          ))}
        </ul>
      </details>
    )
  }
  LegacyTableOfContents.css = legacyStyle

  return layout === "modern" ? TableOfContents : LegacyTableOfContents
}) satisfies QuartzComponentConstructor
