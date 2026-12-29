import type { ComponentChildren } from "preact"
import { ContactIcon } from "./Portfolio"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import { resolveRelative, FullSlug } from "../../util/path"
import { localizedPair } from "../../util/portfolio"
import type { Localized } from "../../util/portfolio"
import { splitInlineCode } from "../../util/tips"
import type { PromptSection, SkillPack } from "../../util/tips"
import { T } from "../LangText"
import slidesScript from "../scripts/promptSlides.inline"

function Rich({ text }: { text: string }) {
  return <>{splitInlineCode(text).map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))}</>
}

// A Localized string as prose. A plain string (one language only) is shown in
// both modes; an { en, ko } pair follows the language toggle.
function L({ v }: { v: Localized<string> }) {
  if (typeof v === "string") return <Rich text={v} />
  return (
    <>
      <span class="i18n-en">
        <Rich text={v.en} />
      </span>
      <span class="i18n-ko">
        <Rich text={v.ko} />
      </span>
    </>
  )
}

function Hero({
  title,
  role,
  lede,
  children,
}: {
  title: { en: string; ko: string }
  role: { en: string; ko: string }
  lede: Localized<string>
  children?: ComponentChildren
}) {
  return (
    <section class="pf-hero cv-hero">
      <div class="pf-hero-main">
        <h1 class="pf-name">
          <T {...title} />
        </h1>
        {children}
        <p class="pf-role">
          <T {...role} />
        </p>
        <p class="tips-lede">
          <L v={lede} />
        </p>
      </div>
    </section>
  )
}

const TipsHub: QuartzComponent = ({ fileData }: QuartzComponentProps) => {
  const data = fileData.tipsData
  if (!data) return <p>No tips data.</p>
  const slug = fileData.slug!
  const pages = [
    {
      target: "tools/wiki/index" as FullSlug,
      title: { en: "Wiki", ko: "위키" },
      lede: {
        en: "Browse my paper notes, concepts, and the links between them.",
        ko: "읽은 논문과 개념 노트, 그 사이의 연결을 살펴봅니다.",
      },
    },
    {
      target: "tools/ai-workspace" as FullSlug,
      title: { en: "AI Workspace", ko: "AI 작업실" },
      lede: {
        en: "How I connect Hermes, GBrain, and my paper wiki to pick up where I left off.",
        ko: "Hermes와 GBrain, 논문 위키를 연결해 어제 하던 일을 이어 가는 방법.",
      },
    },
    {
      target: "tools/skills" as FullSlug,
      title: { en: "Skills", ko: "스킬" },
      lede: data.skills.lede,
    },
    {
      target: "tools/prompts" as FullSlug,
      title: { en: "Prompts", ko: "프롬프트" },
      lede: data.prompts.lede,
    },
  ]

  return (
    <div class="portfolio-root tips-root">
      <Hero
        title={{ en: "Tools", ko: "도구" }}
        role={{
          en: "Setup and prompts from my own sessions",
          ko: "내 대화 기록에서 고른 환경과 프롬프트",
        }}
        lede={data.lede}
      />
      <section class="pf-section tips-cards">
        {pages.map((p) => (
          <a class="tips-card" href={resolveRelative(slug, p.target)} key={p.target}>
            <span class="tips-card-title">
              <T {...p.title} /> →
            </span>
            <span class="tips-card-text">
              <L v={p.lede} />
            </span>
          </a>
        ))}
      </section>
    </div>
  )
}

function PackCard({ pack }: { pack: SkillPack }) {
  const rows: { label: { en: string; ko: string }; value?: Localized<string> }[] = [
    { label: { en: "When", ko: "언제" }, value: pack.when },
    { label: { en: "For what", ko: "용도" }, value: pack.use },
    { label: { en: "Tip", ko: "팁" }, value: pack.tip },
    { label: { en: "Caveat", ko: "주의" }, value: pack.caution },
  ]
  return (
    <article class="tips-pack" id={pack.id}>
      <div class="tips-pack-head">
        <h3>{pack.name}</h3>
        <a href={pack.url} target="_blank" rel="noopener noreferrer">
          {pack.by}
        </a>
      </div>
      <dl>
        {rows.map(
          (r) =>
            r.value && (
              <div class="tips-row" key={r.label.en}>
                <dt>
                  <T {...r.label} />
                </dt>
                <dd>
                  <L v={r.value} />
                </dd>
              </div>
            ),
        )}
      </dl>
      {pack.diagram && (
        <pre>
          <L v={pack.diagram} />
        </pre>
      )}
      <div class="tips-chips">
        {pack.skills.map((s) => (
          <code key={s}>{s}</code>
        ))}
      </div>
    </article>
  )
}

const TipsSkills: QuartzComponent = ({ fileData }: QuartzComponentProps) => {
  const data = fileData.tipsData
  if (!data) return <p>No tips data.</p>
  const { lede, packs, combo } = data.skills

  return (
    <div class="portfolio-root tips-root">
      <Hero
        title={{ en: "Skills", ko: "스킬" }}
        role={{
          en: "Three skill bundles and when I use each",
          ko: "스킬 묶음 세 가지를 언제 무엇에 쓰는가",
        }}
        lede={lede}
      >
        {combo.link && (
          <a class="skills-repo" href={combo.link.url} target="_blank" rel="noopener noreferrer">
            <ContactIcon kind="github" /> {combo.link.label}
          </a>
        )}
      </Hero>

      <section class="pf-section">
        <div class="tips-table-wrap">
          <table class="tips-table">
            <thead>
              <tr>
                <th>
                  <T en="Bundle" ko="묶음" />
                </th>
                <th>
                  <T en="When" ko="언제" />
                </th>
                <th>
                  <T en="My part" ko="내 개입" />
                </th>
                <th>
                  <T en="What is left" ko="남는 것" />
                </th>
              </tr>
            </thead>
            <tbody>
              {packs.map((p) => (
                <tr key={p.id}>
                  <th scope="row">
                    <a href={`#${p.id}`}>{p.name}</a>
                  </th>
                  <td>
                    <L v={p.slot} />
                  </td>
                  <td>
                    <L v={p.human} />
                  </td>
                  <td>
                    <L v={p.leaves} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section class="pf-section tips-packs">
        {packs.map((p) => (
          <PackCard pack={p} key={p.id} />
        ))}
      </section>

      <section class="pf-section">
        <h2 class="tips-h2">
          <L v={combo.title} />
        </h2>
        {combo.body.map((para, i) => (
          <p class="tips-p" key={i}>
            <L v={para} />
          </p>
        ))}
      </section>
    </div>
  )
}

function PromptBlock({ section, slug }: { section: PromptSection; slug: FullSlug }) {
  const mediaUrl = (src: string) =>
    src.startsWith("https://") ? src : resolveRelative(slug, src as FullSlug)
  if (section.locked) {
    return (
      <section class="pf-section tips-locked" id={section.id}>
        <h2 class="tips-h2">
          <span aria-hidden="true">🔒 </span>
          <L v={section.title} />
        </h2>
        <p class="tips-p">
          <T en="Locked · Revising this section." ko="잠금 · 내용을 개선하고 있습니다." />
        </p>
      </section>
    )
  }
  return (
    <section class="pf-section" id={section.id}>
      <h2 class="tips-h2">
        <L v={section.title} />
        {section.status && (
          <span class="tips-status">
            <L v={section.status} />
          </span>
        )}
      </h2>
      <p class="tips-p tips-point">
        <L v={section.lede} />
      </p>
      {section.workflow && (
        <ol class="tips-workflow">
          {section.workflow.map((step, i) => (
            <li key={i}>
              <L v={step} />
            </li>
          ))}
        </ol>
      )}
      <ul class="tips-list">
        {section.tips.map((tip, i) => (
          <li key={i}>
            <L v={tip} />
            {tip.detail && (
              <ul>
                <li>
                  <L v={tip.detail} />
                </li>
              </ul>
            )}
          </li>
        ))}
      </ul>
      {section.links && (
        <ul class="tips-links">
          {section.links.map((link) => (
            <li key={link.url}>
              <a href={link.url} target="_blank" rel="noopener noreferrer">
                <L v={link.label} />
              </a>
            </li>
          ))}
        </ul>
      )}
      {section.prompts.map((p, i) => {
        if (p.locked) {
          return (
            <div class="tips-step tips-locked" key={i}>
              <h3 class="tips-h3">
                <span aria-hidden="true">🔒 </span>
                <L v={p.label} />
              </h3>
              <p class="tips-p">
                <T en="Locked · Refining the sample." ko="잠금 · 샘플을 다듬고 있습니다." />
              </p>
            </div>
          )
        }
        const text = p.text ? localizedPair(p.text) : undefined
        const bilingual = typeof p.text !== "string"
        return (
          <div class="tips-step" key={i}>
            <h3 class="tips-h3">
              <L v={p.label} />
            </h3>
            {p.description && (
              <p class="tips-p">
                <L v={p.description} />
              </p>
            )}
            {text && (
              <figure class="tips-prompt">
                <figcaption>
                  <T en="Prompt" ko="프롬프트" />
                </figcaption>
                {bilingual && (
                  <pre class="i18n-en">
                    <code>{text.en}</code>
                  </pre>
                )}
                <pre class={bilingual ? "i18n-ko" : undefined}>
                  <code>{text.ko}</code>
                </pre>
              </figure>
            )}
            {p.slides && (
              <figure class="tips-sample tips-slides">
                <div class="tips-slide-track">
                  {p.slides.map((slide) => (
                    <a
                      key={slide.src}
                      href={mediaUrl(slide.src)}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-router-ignore
                    >
                      <img
                        src={mediaUrl(slide.src)}
                        alt={slide.alt}
                        width="1600"
                        height="900"
                        loading="lazy"
                        decoding="async"
                      />
                    </a>
                  ))}
                </div>
                <figcaption>
                  <button type="button">
                    ← <T en="Previous" ko="이전" />
                  </button>
                  <span aria-live="polite" aria-atomic="true">
                    <span class="tips-slide-number">1</span> / {p.slides.length}
                  </span>
                  <button type="button">
                    <T en="Next" ko="다음" /> →
                  </button>
                </figcaption>
              </figure>
            )}
            {p.images && (
              <div class={`tips-samples${p.images.length > 1 ? " tips-samples-pair" : ""}`}>
                {p.images.map((sample) => (
                  <figure class="tips-sample" key={sample.src}>
                    <a
                      href={resolveRelative(slug, sample.src as FullSlug)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <img
                        src={resolveRelative(slug, sample.src as FullSlug)}
                        alt={sample.alt}
                        width={sample.width}
                        height={sample.height}
                        loading="lazy"
                        decoding="async"
                      />
                    </a>
                    <figcaption>
                      <L v={sample.caption} />{" "}
                      <T en="Open image to enlarge." ko="이미지를 누르면 크게 볼 수 있습니다." />
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}
            {p.videos?.map((video) => (
              <figure class="tips-sample tips-video" key={video.src}>
                <video
                  controls
                  playsInline
                  preload="none"
                  poster={mediaUrl(video.poster)}
                  aria-label={localizedPair(video.caption).ko}
                >
                  <source src={mediaUrl(video.src)} type="video/mp4" />
                  <a href={mediaUrl(video.src)}>
                    <T en="Open video" ko="영상 열기" />
                  </a>
                </video>
                <figcaption>
                  <L v={video.caption} />
                </figcaption>
              </figure>
            ))}
          </div>
        )
      })}
    </section>
  )
}

const TipsPrompts: QuartzComponent = ({ fileData }: QuartzComponentProps) => {
  const data = fileData.tipsData
  if (!data) return <p>No tips data.</p>
  const { lede, sections: allSections } = data.prompts
  const sections = [...allSections.filter((s) => !s.locked), ...allSections.filter((s) => s.locked)]

  return (
    <div class="portfolio-root tips-root">
      <Hero
        title={{ en: "Prompts", ko: "프롬프트" }}
        role={{
          en: "Instructions I keep repeating, by task",
          ko: "작업마다 되풀이하는 지시",
        }}
        lede={lede}
      />
      <div class="tips-layout">
        <nav class="toc tips-toc" aria-labelledby="tips-toc-title">
          <div id="tips-toc-title" class="toc-label">
            <T en="On this page" ko="목차" />
          </div>
          <div class="toc-content">
            {sections.map((s) => (
              <a href={`#${s.id}`} data-for={s.id} key={s.id}>
                {s.locked && <span aria-hidden="true">🔒 </span>}
                <L v={s.title} />
              </a>
            ))}
          </div>
        </nav>
        <div>
          {sections.map((s) => (
            <PromptBlock section={s} slug={fileData.slug!} key={s.id} />
          ))}
        </div>
      </div>
    </div>
  )
}

TipsPrompts.afterDOMLoaded = slidesScript

// Component CSS is bundled globally, so the rules for all three pages live on
// the hub. Hero and section frames reuse the shared .pf-* rules (Portfolio.tsx).
TipsHub.css = `
.tips-root { word-break: keep-all; overflow-wrap: anywhere; }
.tips-root .tips-lede { font-size: 1.05rem; line-height: 1.75; color: var(--fg); margin: 0.9rem 0 0; }
.skills-repo { display: inline-flex; align-items: center; gap: .4rem; padding: .4rem .8rem; margin: .4rem 0; border: 1px solid var(--line); border-radius: 999px; background: var(--card); color: var(--pen); }
.skills-repo svg { width: 1.2rem; height: 1.2rem; }
.tips-root .tips-h2 { font-size: 1.3rem; margin: 0 0 0.6rem; scroll-margin-top: 80px; }
.tips-root section[id], .tips-root article[id] { scroll-margin-top: 80px; }
.tips-root .tips-p { font-size: 1rem; line-height: 1.75; margin: 0 0 0.7rem; }
.tips-root .tips-point { font-weight: 600; color: var(--ink); }
.tips-root code { font-size: 0.86em; }
.tips-root .tips-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 0.9rem; }
.tips-root .tips-card { display: flex; flex-direction: column; gap: 0.5rem; padding: 1.1rem 1.2rem; border: 1px solid var(--line); border-radius: var(--r); background: var(--card); text-decoration: none; font-weight: 400; }
.tips-root .tips-card:hover { border-color: var(--pen); }
.tips-root .tips-card-title { font-family: var(--display); font-weight: 700; font-size: 1.2rem; color: var(--ink); }
.tips-root .tips-card-text { font-size: 0.94rem; line-height: 1.65; color: var(--fg); }
.tips-root .tips-table-wrap { overflow-x: auto; }
.tips-root .tips-table { width: 100%; min-width: 34rem; border-collapse: collapse; font-size: 0.94rem; margin: 0; }
.tips-root .tips-table th, .tips-root .tips-table td { text-align: left; padding: 0.55rem 0.8rem 0.55rem 0; border-bottom: 1px solid var(--line2); vertical-align: top; }
.tips-root .tips-table thead th { font-size: 0.78rem; font-weight: 600; color: var(--mute); border-bottom-color: var(--line); }
.tips-root .tips-table tbody th { font-weight: 600; white-space: nowrap; }
.tips-root .tips-packs { display: flex; flex-direction: column; gap: 0.9rem; }
.tips-root .tips-pack { padding: 1.1rem 1.2rem; border: 1px solid var(--line); border-radius: var(--r); background: var(--card); }
.tips-root .tips-pack-head { display: flex; align-items: baseline; flex-wrap: wrap; gap: 0.3rem 0.8rem; margin-bottom: 0.7rem; }
.tips-root .tips-pack-head h3 { font-size: 1.2rem; margin: 0; }
.tips-root .tips-pack-head a { font-size: 0.86rem; font-weight: 400; color: var(--mute); }
.tips-root .tips-pack-head a:hover { color: var(--pen); }
.tips-root .tips-pack dl { margin: 0; display: flex; flex-direction: column; gap: 0.55rem; }
.tips-root .tips-row { display: grid; grid-template-columns: 4.2rem 1fr; gap: 0.2rem 0.9rem; }
.tips-root .tips-row dt { font-size: 0.8rem; font-weight: 600; color: var(--mute); padding-top: 0.2rem; }
.tips-root .tips-row dd { margin: 0; font-size: 0.97rem; line-height: 1.7; }
.tips-root .tips-chips { display: flex; flex-wrap: wrap; gap: 0.35rem; margin-top: 0.9rem; }
.tips-root .tips-toc { margin-top: 1rem; }
.tips-root .tips-toc .toc-content { display: flex; flex-wrap: wrap; gap: 0.4rem; }
.tips-root .tips-toc a { text-decoration: none; color: var(--fg); font-weight: 400; }
.tips-root .tips-toc a:hover { color: var(--pen); border-color: var(--pen); }
@media (min-width: 901px) {
  .tips-layout { display: grid; grid-template-columns: 14rem minmax(0, 1fr); gap: 2rem; }
  .tips-root .tips-toc { position: sticky; top: calc(64px + 1.5rem + env(safe-area-inset-top, 0px)); align-self: start; margin-top: 2.6rem; max-height: calc(100dvh - 64px - 3rem); overflow-y: auto; }
  .tips-root .tips-toc .toc-content { flex-flow: column; gap: 0; border-left: 1px solid var(--line); }
  .tips-root .tips-toc a { margin-left: -1px; padding: .45rem .8rem; border-left: 2px solid transparent; font-size: .89rem; line-height: 1.45; }
  .tips-root .tips-toc a.on { border-color: var(--accent); color: var(--ink); font-weight: 600; }
}
@media (max-width: 900px) {
  .tips-root .tips-toc .toc-label { display: none; }
  .tips-root .tips-toc a { font-size: .82rem; font-weight: 500; padding: .22rem .7rem; border-radius: 999px; border: 1px solid var(--line); background: var(--card); }
}
.tips-root .tips-list { margin: 0 0 1.1rem; padding-left: 1.2rem; }
.tips-root .tips-list ul { margin: 0; padding-left: 1.2rem; }
.tips-root .tips-list li { font-size: 0.98rem; line-height: 1.7; margin: 0.2rem 0; }
.tips-root .tips-locked { border-left: 3px solid var(--line); padding-left: 1rem; }
.tips-root .tips-locked .tips-p { color: var(--mute); margin-bottom: 0; }
.tips-root .tips-workflow { padding: 1rem 1rem 1rem 2.3rem; margin: 0.8rem 0 1.2rem; background: var(--card); border: 1px solid var(--line); border-radius: var(--r); }
.tips-root .tips-workflow li { padding: 0.3rem 0; line-height: 1.6; font-weight: 600; }
.tips-root .tips-links { padding-left: 1.2rem; margin: 0 0 1.5rem; line-height: 1.8; }
.tips-root .tips-step { margin-top: 1.8rem; }
.tips-root .tips-h3 { font-size: 1.12rem; margin: 0 0 0.6rem; }
.tips-root .tips-status { display: inline-block; margin-left: 0.7rem; padding: 0.15rem 0.55rem; border-radius: 999px; background: var(--tint); color: var(--fg); font-size: 0.8rem; vertical-align: middle; }
.tips-root .tips-video { margin: 1rem 0 1.8rem; }
.tips-root .tips-video video { display: block; width: 100%; height: auto; aspect-ratio: auto 16 / 9; border-radius: var(--r); background: #111; }
.tips-root .tips-samples { display: grid; gap: 1rem; margin: 1rem 0 1.8rem; }
.tips-root .tips-samples-pair { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.tips-root .tips-sample { min-width: 0; margin: 0; }
.tips-root .tips-sample a { display: block; background: #fff; border: 1px solid var(--line); border-radius: var(--r); overflow: hidden; }
.tips-root .tips-sample img { display: block; width: 100%; height: auto; margin: 0; }
.tips-root .tips-samples-pair img { max-height: 320px; object-fit: contain; }
.tips-root .tips-sample figcaption { margin-top: 0.5rem; font-size: 0.88rem; line-height: 1.6; color: var(--mute); }
.tips-root .tips-slides { margin: 1rem auto 1.8rem; max-width: max(16rem, calc((100svh - 10rem) * 2.5)); scroll-margin-top: 5rem; }
.tips-slide-track { position: relative; display: flex; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; overscroll-behavior-x: contain; }
.tips-slide-track a { flex: 0 0 70%; box-sizing: border-box; scroll-snap-align: center; scroll-snap-stop: always; cursor: pointer; opacity: .58; transform: scale(.93); }
.tips-slide-track a[aria-current] { cursor: zoom-in; opacity: 1; transform: none; }
.tips-slide-track a:hover { opacity: 1; }
.tips-slide-track a:focus-visible { outline-offset: -3px; }
.tips-slides figcaption { display: flex; justify-content: center; align-items: center; gap: 1rem; font-variant-numeric: tabular-nums; }
.tips-slides button { padding: 0.5rem 1rem; min-height: 44px; font: inherit; color: var(--ink); background: var(--card); border: 1px solid var(--line); border-radius: 999px; cursor: pointer; }
.tips-slides button:hover { border-color: var(--pen); }
@media (prefers-reduced-motion: no-preference) {
  .tips-slide-track a { transition: transform .25s ease, opacity .25s ease; }
}
.tips-root .tips-prompt { margin: 0 0 0.9rem; }
.tips-root .tips-prompt figcaption { font-size: 0.84rem; font-weight: 600; color: var(--mute); margin-bottom: 0.3rem; }
.tips-root .tips-prompt pre { margin: 0; padding: 0.3rem 2.6rem 0.3rem 0.9rem; background: var(--card); border-color: var(--line); border-radius: 10px; white-space: pre-wrap; overflow-wrap: anywhere; }
.tips-root .tips-prompt pre > code { display: block; white-space: inherit; font-size: 0.88rem; line-height: 1.7; color: var(--fg); }
@media (max-width: 560px) {
  .tips-slide-track { margin-inline: -1rem; }
  .tips-root .tips-row { grid-template-columns: 1fr; }
  .tips-root .tips-samples-pair { grid-template-columns: 1fr; }
}
`

export const TipsHubPage = (() => TipsHub) satisfies QuartzComponentConstructor
export const TipsSkillsPage = (() => TipsSkills) satisfies QuartzComponentConstructor
export const TipsPromptsPage = (() => TipsPrompts) satisfies QuartzComponentConstructor
