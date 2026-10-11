import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { classNames } from "../util/lang"
import { findBodyTitle } from "../util/noteMeta"

interface ArticleTitleOptions {
  /**
   * Paper notes open with a single `# 한국어 제목` while the file name (frontmatter title) is
   * the English title. When enabled, that body h1 becomes the page title, the file title is
   * shown underneath as `.note-en`, and note.scss hides the duplicate h1 in the article.
   */
  promoteBodyHeading: boolean
}

const defaultOptions: ArticleTitleOptions = {
  promoteBodyHeading: false,
}

const normalize = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "")

export default ((opts?: Partial<ArticleTitleOptions>) => {
  const options: ArticleTitleOptions = { ...defaultOptions, ...opts }

  const ArticleTitle: QuartzComponent = ({
    fileData,
    tree,
    displayClass,
  }: QuartzComponentProps) => {
    const title = fileData.frontmatter?.title
    const lead = options.promoteBodyHeading ? findBodyTitle(tree) : null
    const main = lead?.text ?? title
    if (!main) {
      return null
    }
    const sub = lead && title && normalize(title) !== normalize(lead.text) ? title : undefined
    return (
      <>
        <h1
          class={classNames(displayClass, "article-title", "note-title")}
          data-body-title={lead ? "" : undefined}
        >
          {main}
        </h1>
        {sub && <p class="note-en">{sub}</p>}
      </>
    )
  }

  ArticleTitle.css = `
.article-title {
  margin: 2rem 0 0 0;
}
.note-title {
  font-family: var(--kr);
  text-wrap: pretty;
  word-break: keep-all;
  overflow-wrap: anywhere;
}
`

  return ArticleTitle
}) satisfies QuartzComponentConstructor
