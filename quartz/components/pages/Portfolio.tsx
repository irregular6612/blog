import { GraphMigrationNotice } from "../GraphMigrationNotice"
import { BrainInterestMap } from "../BrainMap"
import brainStyle from "../styles/brainMap.scss"
import brainScript from "../scripts/brainMap.inline"
import { resolveRelative } from "../../util/path"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import { pathToRoot, joinSegments, FullSlug } from "../../util/path"
import {
  publishedProjects,
  localizedPair,
  labBadgeClass,
  ledeLines,
  markPhrase,
  newsDate,
} from "../../util/portfolio"
import type { Project } from "../../util/portfolio"
import { T } from "../LangText"
import { Fragment } from "preact"
import type { JSX } from "preact"

function monogram(name: string): string {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase()
}

// Inline SVG icon per contact kind (15px, inherits color via currentColor).
export function ContactIcon({ kind }: { kind: string }) {
  switch (kind) {
    case "email":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
        >
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3 7 9 6 9-6" />
        </svg>
      )
    case "github":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 .5C5.7.5.5 5.7.5 12c0 5.1 3.3 9.4 7.9 10.9.6.1.8-.2.8-.5v-1.8c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.7 1.3 3.4 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.8 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.3 1.2a11.4 11.4 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.5-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.3c0 .3.2.6.8.5 4.6-1.5 7.9-5.8 7.9-10.9C23.5 5.7 18.3.5 12 .5z" />
        </svg>
      )
    case "orcid":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM9.1 7.4a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm.9 9.6H8.1V9.3H10v7.7zm6.3 0h-3.4V9.3h3.2c2.3 0 3.6 1.6 3.6 3.8 0 2.4-1.6 3.9-3.4 3.9zm-.2-6.1h-1.3v4.5h1.3c1.4 0 2.3-.9 2.3-2.3 0-1.5-.8-2.2-2.3-2.2z" />
        </svg>
      )
    case "scholar":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
        >
          <path d="M12 4 2 9l10 5 10-5-10-5z" />
          <path d="M6 11.5V16c0 1.1 2.7 2.8 6 2.8s6-1.7 6-2.8v-4.5" />
        </svg>
      )
    default:
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
        >
          <path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" />
          <path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" />
        </svg>
      )
  }
}

// Root-relative static paths (e.g. "static/papers/x.pdf") are resolved against
// the page so they survive the GitHub Pages "/blog" baseUrl; absolute URLs pass
// through untouched.
function resolveAsset(slug: FullSlug, v: string): string {
  return /^https?:\/\//.test(v) ? v : joinSegments(pathToRoot(slug), v)
}

// Text with the first occurrence of `mark` wrapped in `wrap` (or plain text
// when the phrase is absent).
function Marked({
  text,
  mark,
  wrap,
}: {
  text: string
  mark?: string
  wrap: (s: string) => JSX.Element
}) {
  const m = mark ? markPhrase(text, mark) : null
  if (!m) return <>{text}</>
  return (
    <>
      {m.before}
      {wrap(m.mark)}
      {m.after}
    </>
  )
}

function Lines({ lines }: { lines: string[] }) {
  return (
    <>
      {lines.map((l, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          {l}
        </Fragment>
      ))}
    </>
  )
}

function Pub({ pr, slug, me }: { pr: Project; slug: FullSlug; me: string }) {
  const summary = pr.summary ? localizedPair(pr.summary) : undefined
  const hasBoth = Boolean(pr.abstractKo && pr.abstractEn)
  return (
    <div class="pub">
      <span class="y">{pr.year ?? ""}</span>
      <div>
        <div class="t">
          {pr.name}
          <span class={`lab ${labBadgeClass(pr.lab)}`}>{pr.lab}</span>
        </div>
        {pr.authors && (
          <div class="au">
            <Marked text={pr.authors} mark={me} wrap={(s) => <b>{s}</b>} />
          </div>
        )}
        {pr.venue && <div class="ve">{pr.venue}</div>}
        {summary ? (
          <div class="ve">
            <T {...summary} />
          </div>
        ) : (
          pr.desc && <div class="ve">{pr.desc}</div>
        )}
        <div class="acts">
          {(pr.abstractKo || pr.abstractEn) && (
            <details class="abs">
              <summary class="chip">
                <T en="Abstract" ko="초록" />
              </summary>
              <div class="abs-body">
                {pr.abstractEn && <p class={hasBoth ? "i18n-en" : undefined}>{pr.abstractEn}</p>}
                {pr.abstractKo && <p class={hasBoth ? "i18n-ko" : undefined}>{pr.abstractKo}</p>}
              </div>
            </details>
          )}
          {pr.link && (
            <a
              class="chip"
              href={resolveAsset(slug, pr.link)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <T en="Project page" ko="프로젝트 페이지" />
            </a>
          )}
          {pr.venueLink && (
            <a class="chip" href={pr.venueLink} target="_blank" rel="noopener noreferrer">
              <T en="Conference page" ko="학회 페이지" />
            </a>
          )}
          {pr.pdf ? (
            <a
              class="chip"
              href={resolveAsset(slug, pr.pdf)}
              target="_blank"
              rel="noopener noreferrer"
            >
              PDF
            </a>
          ) : (
            <span class="chip dis" aria-disabled="true">
              <T en="PDF soon" ko="PDF 준비 중" />
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

const Portfolio: QuartzComponent = ({ fileData }: QuartzComponentProps) => {
  const data = fileData.portfolioData
  if (!data) return <p>No portfolio data.</p>
  const { profile, news } = data
  const slug = fileData.slug!
  const aff = profile.affiliation
  const pubs = publishedProjects(data.projects)
  const projectsHref = resolveRelative(slug, "projects" as FullSlug)
  // The photo lives in quartz/static (served at <root>/static/...). Resolve it
  // against the page root so it survives the GitHub Pages "/blog" baseUrl; pass
  // absolute URLs through untouched.
  const photoSrc =
    profile.photo && !/^https?:\/\//.test(profile.photo)
      ? joinSegments(pathToRoot(slug), profile.photo)
      : profile.photo

  const bio = localizedPair(profile.bio)
  const question = profile.question ? localizedPair(profile.question) : undefined
  const qMark = profile.questionMark ? localizedPair(profile.questionMark) : undefined
  const lede = {
    en: ledeLines(bio.en, question?.en),
    ko: ledeLines(bio.ko, question?.ko),
  }
  const underline = (s: string) => <span class="u">{s}</span>
  const link = (x: { name: string; url?: string }) =>
    x.url ? <a href={x.url}>{x.name}</a> : <>{x.name}</>

  return (
    <div class="portfolio-root">
      <div class="home">
        <aside class="me">
          {photoSrc ? (
            <img src={photoSrc} alt={profile.name} />
          ) : (
            <div class="ph" aria-hidden="true">
              {monogram(profile.name)}
            </div>
          )}
          <h1>{profile.name}</h1>
          <p class="role">
            <T {...localizedPair(profile.role)} />
          </p>
          <p class="aff">
            {aff.lab && link(aff.lab)}
            {aff.lab && aff.institution && ", "}
            {aff.institution && link(aff.institution)}
            {aff.pi && (
              <>
                {(aff.lab || aff.institution) && <br />}
                PI {link(aff.pi)}
              </>
            )}
          </p>
          {profile.contacts.length > 0 && (
            <ul class="contacts">
              {profile.contacts.map((c) => (
                <li key={c.label}>
                  {c.soon || !c.href ? (
                    <span class="soon">
                      <ContactIcon kind={c.kind} />
                      <span>
                        {c.label}, <T en="soon" ko="준비 중" />
                      </span>
                    </span>
                  ) : (
                    <a
                      href={c.href}
                      target={c.href.startsWith("http") ? "_blank" : undefined}
                      rel="noopener noreferrer"
                    >
                      <ContactIcon kind={c.kind} />
                      {c.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </aside>

        <div class="home-content">
          <p class="lede">
            <span class="i18n-en">
              <Lines lines={lede.en} />
            </span>
            <span class="i18n-ko">
              <Lines lines={lede.ko} />
            </span>
          </p>
          {question && (
            <h2 class="statement">
              <span class="i18n-en">
                <Marked text={question.en} mark={qMark?.en} wrap={underline} />
              </span>
              <span class="i18n-ko">
                <Marked text={question.ko} mark={qMark?.ko} wrap={underline} />
              </span>
            </h2>
          )}
          {profile.about && (
            <p class="about">
              <T {...localizedPair(profile.about)} />
            </p>
          )}
          {profile.interests.length > 0 && (
            <div class="interests">
              {profile.interests.map((i) => (
                <span class="chip" key={i}>
                  {i}
                </span>
              ))}
            </div>
          )}

          <section class="hsec brain" aria-labelledby="brain-title">
            <div class="head">
              <h2 id="brain-title">
                <T ko="관심 지도" en="Brain" />
              </h2>
              <a class="lnk" href={resolveRelative(slug, "tools/wiki/index" as FullSlug)}>
                <T en="Explore the wiki" ko="위키 둘러보기" />
              </a>
            </div>
            <GraphMigrationNotice />
            <BrainInterestMap graph={fileData.brainGraph} slug={slug} />
          </section>

          {news.length > 0 && (
            <section class="hsec">
              <h2>
                <T en="News" ko="소식" />
              </h2>
              <div class="news">
                {news.map((n, idx) => {
                  const html = localizedPair(n.html)
                  return (
                    <Fragment key={idx}>
                      <span class="y">
                        <T {...newsDate(n.date)} />
                      </span>
                      <span>
                        <span class="i18n-en" dangerouslySetInnerHTML={{ __html: html.en }} />
                        <span class="i18n-ko" dangerouslySetInnerHTML={{ __html: html.ko }} />
                      </span>
                    </Fragment>
                  )
                })}
              </div>
            </section>
          )}

          <section id="projects" class="hsec">
            <div class="head">
              <h2>
                <T en="Selected projects" ko="주요 프로젝트" />
              </h2>
              <a class="lnk" href={projectsHref}>
                <T en="All projects" ko="전체 프로젝트 보기" />
              </a>
            </div>
            {pubs.length > 0 ? (
              pubs.map((pr, idx) => <Pub pr={pr} slug={slug} me={profile.name} key={idx} />)
            ) : (
              <p class="empty">
                <T en="Projects will appear here soon." ko="프로젝트가 곧 여기에 올라옵니다." />
              </p>
            )}
          </section>
        </div>
      </div>
      <div class="foot">
        <T
          en={`${profile.name}, GIST. Notes on this site are written in Obsidian and published with Quartz.`}
          ko={`${profile.name}, GIST. 이 사이트의 노트는 Obsidian에서 쓰고 Quartz로 게시합니다.`}
        />
      </div>
    </div>
  )
}

const homeCss = `
.portfolio-root { display: flex; flex-direction: column; box-sizing: border-box; width: 100%; max-width: 1120px; margin: 0 auto; padding-inline: 1.5rem; }
.portfolio-root .home { display: grid; grid-template-columns: 17rem 1fr; gap: 4rem; padding-block: 3rem 2rem; align-items: start; }
.portfolio-root .home > .home-content { min-width: 0; }
.portfolio-root .me { position: sticky; top: calc(64px + 2rem + env(safe-area-inset-top, 0px)); }
.portfolio-root .me img { width: 100%; max-width: 17rem; aspect-ratio: 4 / 5; object-fit: cover; object-position: 50% 15%; border-radius: var(--r); display: block; margin: 0; }
.portfolio-root .me .ph { width: 100%; max-width: 17rem; aspect-ratio: 4 / 5; border-radius: var(--r); background: var(--ink); color: var(--bg); display: flex; align-items: center; justify-content: center; font-family: var(--display); font-weight: 700; font-size: 3.4rem; }
.portfolio-root .me h1 { font-size: 1.75rem; margin: 1.1rem 0 0; }
.portfolio-root .me .role { font-weight: 600; color: var(--ink); margin: 0.3rem 0 0; font-size: 0.95rem; line-height: 1.5; }
.portfolio-root .me .aff { font-size: 0.88rem; color: var(--mute); margin: 0.15rem 0 1rem; line-height: 1.6; }
.portfolio-root .me .aff a { color: var(--mute); font-weight: 400; text-decoration: none; border-bottom: 1px solid var(--line); }
.portfolio-root .me .aff a:hover { color: var(--pen); }
.portfolio-root .contacts { list-style: none; margin: 0; padding: 0.9rem 0 0; border-top: 1px solid var(--line); display: flex; flex-direction: column; gap: 0.45rem; }
.portfolio-root .contacts li { margin: 0; line-height: 1.5; }
.portfolio-root .contacts a, .portfolio-root .contacts .soon { display: flex; align-items: center; gap: 0.6rem; font-size: 0.88rem; font-weight: 400; color: var(--fg); text-decoration: none; overflow-wrap: anywhere; }
.portfolio-root .contacts a:hover { color: var(--pen); }
.portfolio-root .contacts svg { width: 15px; height: 15px; color: var(--mute); flex: 0 0 auto; }
.portfolio-root .contacts .soon { color: var(--mute); }
.portfolio-root .lede { font-size: 1.15rem; line-height: 1.6; color: var(--fg); margin: 0.2rem 0 0.7rem; }
.portfolio-root .statement { font-weight: 700; font-size: clamp(2rem, 3.6vw, 2.8rem); line-height: 1.25; letter-spacing: -0.03em; color: var(--ink); margin: 0 0 1.4rem; font-family: var(--kr); white-space: nowrap; }
.portfolio-root .statement .u { background: linear-gradient(transparent 70%, var(--accent) 70%, var(--accent) 94%, transparent 94%); }
.portfolio-root .about { font-size: 1.05rem; line-height: 1.75; max-width: 60ch; margin: 0 0 1.2rem; }
.portfolio-root .interests { display: flex; flex-wrap: wrap; gap: 0.4rem; margin: 0 0 2.6rem; }
.portfolio-root .hsec { padding-top: 1.8rem; margin-top: 1.8rem; border-top: 1px solid var(--line); }
.portfolio-root .hsec h2 { font-size: 1.25rem; margin: 0 0 1rem; }
.portfolio-root .hsec .head { display: flex; align-items: baseline; justify-content: space-between; gap: 1rem; margin-bottom: 1rem; }
.portfolio-root .hsec .head h2 { margin: 0; }
.portfolio-root .hsec .head .lnk { white-space: nowrap; }
.portfolio-root .news { display: grid; grid-template-columns: max-content 1fr; gap: 0.5rem 1.2rem; font-size: 0.98rem; line-height: 1.6; }
.portfolio-root .news .y, .portfolio-root .pub .y { font-family: var(--display); font-weight: 600; color: var(--mute); font-variant-numeric: tabular-nums; }
.portfolio-root .pub { display: grid; grid-template-columns: 4rem 1fr; gap: 0.5rem 1.2rem; padding: 1rem 0; border-top: 1px solid var(--line2); }
.portfolio-root .hsec .head + .pub { border-top: 0; padding-top: 0; }
.portfolio-root .pub .y { padding-top: 0.15rem; }
.portfolio-root .pub .t { font-weight: 600; color: var(--ink); font-size: 1.05rem; line-height: 1.4; }
.portfolio-root .pub .au { font-size: 0.9rem; color: var(--fg); margin-top: 0.15rem; }
.portfolio-root .pub .au b { font-weight: 600; color: var(--ink); }
.portfolio-root .pub .ve { font-size: 0.86rem; color: var(--mute); margin-top: 0.1rem; }
.portfolio-root .pub .acts { display: flex; gap: 0.45rem; margin-top: 0.6rem; flex-wrap: wrap; align-items: flex-start; }
.portfolio-root .pub .acts .chip { cursor: pointer; text-decoration: none; }
.portfolio-root .pub .acts a.chip:hover { color: var(--pen); border-color: var(--pen); }
.portfolio-root .pub .acts .chip.dis { color: var(--mute); border-style: dashed; cursor: default; }
.portfolio-root .pub .abs { flex: 0 0 auto; }
.portfolio-root .pub .abs[open] { flex: 1 1 100%; }
.portfolio-root .pub .abs > summary { list-style: none; width: fit-content; }
.portfolio-root .pub .abs > summary::-webkit-details-marker { display: none; }
.portfolio-root .pub .abs > summary::marker { content: ""; }
.portfolio-root .pub .abs[open] > summary { background: var(--ink); color: var(--bg); border-color: var(--ink); }
.portfolio-root .pub .abs-body p { margin: 0.6rem 0 0; font-size: 0.92rem; line-height: 1.65; max-width: 68ch; }
.portfolio-root .lab { font-size: 0.72rem; font-weight: 600; padding: 0.1rem 0.5rem; border-radius: 999px; background: var(--tint); color: var(--ink); margin-left: 0.4rem; vertical-align: 0.1em; white-space: nowrap; }
.portfolio-root .empty { font-size: 0.95rem; color: var(--mute); margin: 0; }
.portfolio-root .foot { padding-block: 1.4rem 4.5rem; border-top: 1px solid var(--line); font-size: 0.84rem; color: var(--mute); margin-top: 3rem; }
@media (max-width: 960px) {
  .portfolio-root .home { grid-template-columns: 1fr; gap: 2rem; }
  .portfolio-root .me { position: static; display: grid; grid-template-columns: 9rem 1fr; gap: 0 1.4rem; align-items: start; }
  .portfolio-root .me img, .portfolio-root .me .ph { grid-row: span 4; }
  .portfolio-root .me .ph { font-size: 2.4rem; }
  .portfolio-root .contacts { grid-column: 2; }
}
@media (max-width: 560px) {
  .portfolio-root { padding-inline: 1rem; }
  .portfolio-root .statement { white-space: normal; }
  .portfolio-root .me { grid-template-columns: 1fr; }
  .portfolio-root .me img, .portfolio-root .me .ph { max-width: 10rem; grid-row: auto; }
  .portfolio-root .contacts { grid-column: auto; }
  .portfolio-root .pub { grid-template-columns: 3.2rem 1fr; }
}
`

// Shared .pf-* rules still used by the other portfolio pages (CV, Projects,
// Publications, Talks, Awards). Component CSS is bundled globally, so they
// live here alongside the landing rules.
const sharedPfCss = `
.pf-hero { display: flex; gap: 1.8rem; align-items: flex-start; margin: 1rem 0 0.5rem; }
.pf-hero-main { flex: 1; min-width: 0; }
.pf-name { font-family: var(--display); font-weight: 500; font-size: 2.4rem; color: var(--ink); margin: 0 0 0.2rem; }
.pf-role { font-size: 1.1rem; color: var(--pen); font-weight: 600; margin: 0 0 0.15rem; }
.pf-section { padding-top: 1.3rem; margin-top: 1.3rem; border-top: 1px solid var(--line); }
.pf-label { font-family: var(--kr); font-size: 0.76rem; letter-spacing: 0.13em; text-transform: uppercase; color: var(--mute); font-weight: 600; margin: 0 0 0.7rem; }
.pf-news { display: flex; flex-direction: column; }
.pf-news-row { display: flex; gap: 0.9rem; font-size: 1rem; padding: 0.38rem 0; line-height: 1.55; }
.pf-news-date { color: var(--mute); white-space: nowrap; flex: 0 0 5rem; font-variant-numeric: tabular-nums; }
.pf-news-text a { color: var(--pen); }
.pf-projects { display: flex; flex-direction: column; gap: 0.6rem; }
.pf-project { display: flex; flex-direction: column; gap: 0.32rem; padding: 0.8rem 1rem; border: 1px solid var(--line); border-radius: 9px; }
.pf-project-head { display: flex; align-items: baseline; gap: 0.7rem; }
.pf-project-name { font-weight: 600; color: var(--ink); font-size: 1.06rem; line-height: 1.45; }
.pf-project-authors { font-size: 0.9rem; color: var(--fg); margin: 0; }
.pf-project-venue { font-size: 0.86rem; color: var(--pen); font-style: italic; margin: 0; }
.pf-project-desc { font-size: 0.92rem; color: var(--mute); margin: 0; }
.pf-project-actions { display: flex; flex-wrap: wrap; gap: 0.45rem; align-items: flex-start; margin-top: 0.2rem; }
.pf-btn { font-size: 0.82rem; padding: 0.28rem 0.75rem; border-radius: 7px; border: 1px solid var(--line); background: var(--tint); color: var(--pen); text-decoration: none; cursor: pointer; display: inline-block; }
.pf-btn:hover { border-color: var(--pen); }
.pf-btn-disabled { opacity: 0.55; cursor: not-allowed; color: var(--mute); background: transparent; }
.pf-btn-disabled:hover { border-color: var(--line); }
.pf-abstract { flex: 0 0 auto; }
.pf-abstract[open] { flex: 1 1 100%; }
.pf-abstract summary { list-style: none; }
.pf-abstract summary::-webkit-details-marker { display: none; }
.pf-abstract summary::marker { content: ""; }
.pf-abstract[open] > summary { background: var(--pen); color: var(--bg); border-color: var(--pen); }
.pf-abstract-body { margin-top: 0.55rem; }
.pf-abstract-lang { display: inline-block; font-size: 0.7rem; letter-spacing: 0.11em; text-transform: uppercase; color: var(--mute); font-weight: 600; margin-bottom: 0.2rem; }
.pf-abstract-block p { margin: 0; font-size: 0.95rem; line-height: 1.6; }
.pf-badge { margin-left: auto; font-size: 0.74rem; padding: 0.2rem 0.6rem; border-radius: 999px; font-weight: 600; white-space: nowrap; }
.pf-badge.lab-lcbl { background: #eaf3ee; color: #2e6b4d; border: 1px solid #d6e8de; }
.pf-badge.lab-ds { background: var(--tint); color: var(--pen); border: 1px solid var(--line); }
.pf-badge.lab-other { background: var(--line); color: var(--fg); }
.pf-empty { font-size: 0.95rem; color: var(--mute); font-style: italic; }
@media all and (max-width: 600px) {
  .pf-hero { flex-direction: column; gap: 1rem; }
}
`

Portfolio.css = homeCss + sharedPfCss + brainStyle
Portfolio.afterDOMLoaded = brainScript

export default (() => Portfolio) satisfies QuartzComponentConstructor
