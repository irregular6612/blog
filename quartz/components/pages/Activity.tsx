import type { QuartzComponent } from "../types"
import { resolveRelative, type FullSlug } from "../../util/path"
import { T } from "../LangText"

const Activity: QuartzComponent = ({ fileData }) => (
  <div class="portfolio-root tips-root">
    <h1 class="pf-name">
      <T en="Activity" ko="활동" />
    </h1>
    <section class="pf-section tips-cards">
      {[
        { en: "Talks", ko: "발표", slug: "activity/talks" },
        { en: "Post", ko: "글", slug: "activity/post" },
        { en: "Awards", ko: "수상", slug: "activity/awards" },
      ].map(({ en, ko, slug }) => (
        <a
          class="tips-card tips-card-title"
          href={resolveRelative(fileData.slug!, slug as FullSlug)}
        >
          <T en={en} ko={ko} /> →
        </a>
      ))}
    </section>
  </div>
)
export default () => Activity
