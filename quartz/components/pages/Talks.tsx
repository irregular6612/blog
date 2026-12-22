import { T } from "../LangText"
import { joinSegments, pathToRoot } from "../../util/path"
import { localizedPair } from "../../util/portfolio"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"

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
                  {t.googleSlides && (
                    <>
                      {" · "}
                      <a href={t.googleSlides} target="_blank" rel="noopener noreferrer">
                        <T en="Google Slides" ko="Google 슬라이드" />
                      </a>
                    </>
                  )}
                  {t.slides && (
                    <>
                      {" · "}
                      <a
                        href={joinSegments(pathToRoot(fileData.slug!), t.slides)}
                        hrefLang="ko"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <T en="Korean slides (PDF)" ko="한국어 발표 자료 (PDF)" />
                        {t.preview && (
                          <img
                            class="talk-preview"
                            src={joinSegments(pathToRoot(fileData.slug!), t.preview)}
                            width={1280}
                            height={720}
                            alt=""
                          />
                        )}
                      </a>
                    </>
                  )}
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

Talks.css = `
.talks .pf-news-text { min-width: 0; }
.talk-preview {
  display: block;
  width: min(100%, 32rem);
  height: auto;
  margin: 0.75rem 0;
  border: 1px solid var(--line);
  border-radius: 9px;
  box-sizing: border-box;
}
.talks a:hover .talk-preview { border-color: var(--pen); }
@media (max-width: 600px) {
  .talks .pf-news-row { flex-direction: column; gap: 0.25rem; }
  .talks .pf-news-date { flex: none; }
}
`

export default (() => Talks) satisfies QuartzComponentConstructor
