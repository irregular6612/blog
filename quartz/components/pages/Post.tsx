import type { QuartzComponent } from "../types"
import { resolveRelative } from "../../util/path"
import { T } from "../LangText"

const Post: QuartzComponent = ({ allFiles, fileData }) => {
  const posts = allFiles
    .filter((file) => file.slug && !file.unlisted && file.frontmatter?.type === "post")
    .sort((a, b) => (b.dates?.published.getTime() ?? 0) - (a.dates?.published.getTime() ?? 0))
  return (
    <div class="portfolio-root">
      <h1 class="pf-name">
        <T en="Post" ko="글" />
      </h1>
      {posts.length ? (
        <ul>
          {posts.map((post) => (
            <li key={post.slug}>
              <a href={resolveRelative(fileData.slug!, post.slug!)}>{post.frontmatter!.title}</a>
            </li>
          ))}
        </ul>
      ) : (
        <p>
          <T en="No posts yet." ko="아직 게시한 글이 없습니다." />
        </p>
      )}
    </div>
  )
}
export default () => Post
