import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { classNames } from "../util/lang"
import { buildNoteMeta } from "../util/noteMeta"

// Replaces the old Properties sidebar: a metadata card under the title, Topic chips and
// the frontmatter Comment as a lead. Styles live in quartz/styles/note.scss.
const NoteMeta: QuartzComponent = ({ fileData, displayClass }: QuartzComponentProps) => {
  const { isPaper, rows, topics, comment } = buildNoteMeta(fileData.frontmatter ?? {})
  if (rows.length === 0 && topics.length === 0 && !comment) return null

  return (
    <div class={classNames(displayClass, "note-meta")}>
      {rows.length > 0 && (
        <dl class={isPaper ? "meta" : "meta meta-2"}>
          {rows.map((row) => (
            <div key={row.key} data-key={row.key}>
              <dt>{row.label}</dt>
              <dd title={row.value}>
                {row.href ? (
                  <a href={row.href} class="external" target="_blank" rel="noopener noreferrer">
                    {row.value}
                  </a>
                ) : (
                  row.value
                )}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {topics.length > 0 && (
        <div class="chips">
          {topics.map((topic) => (
            <span class="chip" key={topic}>
              {topic}
            </span>
          ))}
        </div>
      )}
      {comment && <p class="comment">{comment}</p>}
    </div>
  )
}

export default (() => NoteMeta) satisfies QuartzComponentConstructor
