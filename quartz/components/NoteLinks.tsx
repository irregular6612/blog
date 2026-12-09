import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { classNames } from "../util/lang"
import { type FullSlug, resolveRelative } from "../util/path"
import type { QuartzPluginData } from "../plugins/vfile"
import { noteType, parseWikilinks, type Wikilink } from "../util/noteMeta"

// Rail "연결" block: the Bases/Canvas the note is filed under and its type.
// Backlinks follow as their own component. Styles live in quartz/styles/note.scss.

function findTarget(allFiles: QuartzPluginData[], link: Wikilink): QuartzPluginData | undefined {
  const wanted = link.target.normalize("NFC").toLowerCase()
  return allFiles.find((f) => {
    const path = (f.relativePath ?? f.filePath ?? "").normalize("NFC").toLowerCase()
    return path === wanted || path.endsWith("/" + wanted)
  })
}

const NoteLinks: QuartzComponent = ({ fileData, allFiles, displayClass }: QuartzComponentProps) => {
  const fm: Record<string, unknown> = fileData.frontmatter ?? {}
  const slug = fileData.slug as FullSlug
  const groups: { label: string; links: Wikilink[] }[] = [
    { label: "Base", links: parseWikilinks(fm["linked-bases"]) },
    { label: "Canvas", links: parseWikilinks(fm["linked-canvas"]) },
  ].filter((g) => g.links.length > 0)
  const type = noteType(fm)
  if (groups.length === 0 && !type) return null

  return (
    <div class={classNames(displayClass, "note-links")}>
      <div class="lab2">연결</div>
      <dl>
        {groups.map((g) => (
          <>
            <dt>{g.label}</dt>
            <dd>
              {g.links.map((link, i) => {
                const target = findTarget(allFiles, link)
                return (
                  <>
                    {i > 0 && ", "}
                    {target?.slug ? (
                      <a href={resolveRelative(slug, target.slug)} class="internal">
                        {link.label}
                      </a>
                    ) : (
                      link.label
                    )}
                  </>
                )
              })}
            </dd>
          </>
        ))}
        {type && (
          <>
            <dt>type</dt>
            <dd>{type}</dd>
          </>
        )}
      </dl>
    </div>
  )
}

export default (() => NoteLinks) satisfies QuartzComponentConstructor
