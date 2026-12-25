import { T } from "../LangText"
import { joinSegments, pathToRoot, RelativeURL } from "../../util/path"
import { localizedPair } from "../../util/portfolio"
import type { Talk } from "../../util/portfolio"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"

function TalkItem({ talk: t, root }: { talk: Talk; root: RelativeURL }) {
  const pdf = t.poster ?? t.slides
  const links = [
    t.poster && { href: joinSegments(root, t.poster), en: "Poster (PDF)", ko: "발표 포스터 (PDF)" },
    t.googleSlides && { href: t.googleSlides, en: "Google Slides", ko: "Google 슬라이드" },
    t.slides && {
      href: joinSegments(root, t.slides),
      en: "Korean slides (PDF)",
      ko: "한국어 발표 자료 (PDF)",
    },
  ].filter((link) => !!link)
  const fields = [
    { en: "Event", ko: "행사", value: t.event && <T {...localizedPair(t.event)} /> },
    { en: "Venue", ko: "장소", value: t.venue && <T {...localizedPair(t.venue)} /> },
    { en: "Date", ko: "날짜", value: t.date },
    {
      en: "Type",
      ko: "형식",
      value: t.poster ? <T en="Poster" ko="포스터" /> : <T en="Talk" ko="구두 발표" />,
    },
    {
      en: "Materials",
      ko: "자료",
      value: links.length > 0 && (
        <span class="talk-links">
          {links.map((link) => (
            <a href={link.href} target="_blank" rel="noopener noreferrer" key={link.href}>
              <T en={link.en} ko={link.ko} />
            </a>
          ))}
        </span>
      ),
    },
  ]

  return (
    <article class="talk">
      {pdf && t.preview && (
        <a
          class="talk-preview"
          href={joinSegments(root, pdf)}
          target="_blank"
          rel="noopener noreferrer"
        >
          <img
            src={joinSegments(root, t.preview)}
            width={t.poster ? 1200 : 1280}
            height={t.poster ? 1697 : 720}
            alt={`${localizedPair(t.title).en} (PDF)`}
          />
        </a>
      )}
      <div class="talk-info">
        <h2>
          <T {...localizedPair(t.title)} />
        </h2>
        <dl>
          {fields.map(
            (f) =>
              f.value && (
                <div class="talk-field" key={f.en}>
                  <dt>
                    <T en={f.en} ko={f.ko} />
                  </dt>
                  <dd>{f.value}</dd>
                </div>
              ),
          )}
        </dl>
      </div>
    </article>
  )
}

const Talks: QuartzComponent = ({ fileData }: QuartzComponentProps) => {
  const data = fileData.portfolioData
  if (!data) return <p>No portfolio data.</p>
  const { talks } = data

  return (
    <div class="portfolio-root talks">
      <section class="pf-hero cv-hero">
        <div class="pf-hero-main">
          <h1 class="pf-name">
            <T en="Talks" ko="발표" />
          </h1>
          <p class="pf-role">
            <T en="Talks and poster presentations" ko="구두 발표와 포스터 발표" />
          </p>
        </div>
      </section>

      <section class="pf-section">
        {talks.length > 0 ? (
          <div class="talk-list">
            {talks.map((t, idx) => (
              <TalkItem talk={t} root={pathToRoot(fileData.slug!)} key={idx} />
            ))}
          </div>
        ) : (
          <p class="pf-empty">No talks yet.</p>
        )}
      </section>
    </div>
  )
}

Talks.css = `
.talks { word-break: keep-all; overflow-wrap: anywhere; }
.talk { display: grid; grid-template-columns: minmax(0, 24rem) minmax(0, 1fr); gap: 1.8rem; align-items: start; padding: 1.8rem 0; border-bottom: 1px solid var(--line); }
.talk:first-child { padding-top: 0.4rem; }
.talk:last-child { border-bottom: 0; }
.talk-preview img { display: block; width: 100%; height: auto; margin: 0; border: 1px solid var(--line); border-radius: 9px; box-sizing: border-box; }
.talk-preview:hover img { border-color: var(--pen); }
.talk-info { grid-column: -2 / -1; }
.talk h2 { font-size: 1.2rem; line-height: 1.5; margin: 0 0 1rem; }
.talk dl { margin: 0; display: flex; flex-direction: column; gap: 0.5rem; }
.talk-field { display: grid; grid-template-columns: 5rem minmax(0, 1fr); gap: 0.9rem; line-height: 1.6; }
.talk-field dt { font-size: 0.88rem; font-weight: 600; color: var(--mute); }
.talk-field dd { margin: 0; }
.talk-links { display: flex; flex-direction: column; }
.talk-links a { color: var(--pen); }
@media (max-width: 700px) {
  .talk { grid-template-columns: minmax(0, 1fr); gap: 1.1rem; }
}
`

export default (() => Talks) satisfies QuartzComponentConstructor
