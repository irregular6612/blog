import { T } from "../LangText"
import { joinSegments, pathToRoot } from "../../util/path"
import { localizedPair } from "../../util/portfolio"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"

const Talks: QuartzComponent = ({ fileData }: QuartzComponentProps) => {
  const data = fileData.portfolioData
  if (!data) return <p>No portfolio data.</p>
  const { talks } = data

  return (
    <div class="portfolio-root">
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
          <div class="pf-news">
            {talks.map((t, idx) => (
              <div class="pf-news-row" key={idx}>
                <span class="pf-news-date">{t.date ?? ""}</span>
                <span class="pf-news-text">
                  <T {...localizedPair(t.title)} />
                  {t.event && (
                    <>
                      {", "}
                      <T {...localizedPair(t.event)} />
                    </>
                  )}
                  {t.poster && (
                    <>
                      {" "}
                      ·{" "}
                      <a
                        href={joinSegments(pathToRoot(fileData.slug!), t.poster)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <T en="Poster (PDF)" ko="발표 포스터 (PDF)" />
                      </a>
                    </>
                  )}
                  {Object.entries(t.slides ?? {}).map(([lang, path]) => (
                    <span key={lang}>
                      {" · "}
                      <a
                        href={joinSegments(pathToRoot(fileData.slug!), path)}
                        hrefLang={lang}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {lang === "ko" ? (
                          <T en="Korean slides (PDF)" ko="한국어 발표 자료 (PDF)" />
                        ) : (
                          <T en="English slides (PDF)" ko="영어 발표 자료 (PDF)" />
                        )}
                      </a>
                    </span>
                  ))}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p class="pf-empty">No talks yet.</p>
        )}
      </section>
    </div>
  )
}

export default (() => Talks) satisfies QuartzComponentConstructor
