import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import { resolveRelative, FullSlug } from "../../util/path"
import { localizedPair } from "../../util/portfolio"
import type { Localized } from "../../util/portfolio"
import { splitInlineCode } from "../../util/tips"
import type { PromptSection, SkillPack } from "../../util/tips"
import { T } from "../LangText"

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
}: {
  title: { en: string; ko: string }
  role: { en: string; ko: string }
  lede: Localized<string>
}) {
  return (
    <section class="pf-hero cv-hero">
      <div class="pf-hero-main">
        <h1 class="pf-name">
          <T {...title} />
        </h1>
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
      target: "tips/skills" as FullSlug,
      title: { en: "Skills", ko: "스킬" },
      lede: data.skills.lede,
    },
    {
      target: "tips/prompts" as FullSlug,
      title: { en: "Prompts", ko: "프롬프트" },
      lede: data.prompts.lede,
    },
  ]

  return (
    <div class="portfolio-root tips-root">
      <Hero
        title={{ en: "Tips", ko: "팁" }}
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
      />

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
        {combo.link && (
          <p class="tips-p">
            <a href={combo.link.url} target="_blank" rel="noopener noreferrer">
              {combo.link.label}
            </a>
          </p>
        )}
      </section>
    </div>
  )
}

function PromptBlock({ section }: { section: PromptSection }) {
  return (
    <section class="pf-section" id={section.id}>
      <h2 class="tips-h2">
        <L v={section.title} />
      </h2>
      <p class="tips-p tips-point">
        <L v={section.lede} />
      </p>
      <ul class="tips-list">
        {section.tips.map((tip, i) => (
          <li key={i}>
            <L v={tip} />
          </li>
        ))}
      </ul>
      {section.prompts.map((p, i) => {
        const text = localizedPair(p.text)
        const bilingual = typeof p.text !== "string"
        return (
          <figure class="tips-prompt" key={i}>
            <figcaption>
              <L v={p.label} />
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
        )
      })}
    </section>
  )
}

const TipsPrompts: QuartzComponent = ({ fileData }: QuartzComponentProps) => {
  const data = fileData.tipsData
  if (!data) return <p>No tips data.</p>
  const { lede, sections } = data.prompts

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
      <nav class="tips-toc" aria-label="Sections">
        {sections.map((s) => (
          <a class="chip" href={`#${s.id}`} key={s.id}>
            <L v={s.title} />
          </a>
        ))}
      </nav>
      {sections.map((s) => (
        <PromptBlock section={s} key={s.id} />
      ))}
    </div>
  )
}

// Component CSS is bundled globally, so the rules for all three pages live on
// the hub. Hero and section frames reuse the shared .pf-* rules (Portfolio.tsx).
TipsHub.css = `
.tips-root { word-break: keep-all; overflow-wrap: anywhere; }
.tips-root .tips-lede { font-size: 1.05rem; line-height: 1.75; color: var(--fg); max-width: 68ch; margin: 0.9rem 0 0; }
.tips-root .tips-h2 { font-size: 1.3rem; margin: 0 0 0.6rem; scroll-margin-top: 80px; }
.tips-root section[id], .tips-root article[id] { scroll-margin-top: 80px; }
.tips-root .tips-p { font-size: 1rem; line-height: 1.75; max-width: 68ch; margin: 0 0 0.7rem; }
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
.tips-root .tips-row dd { margin: 0; font-size: 0.97rem; line-height: 1.7; max-width: 68ch; }
.tips-root .tips-chips { display: flex; flex-wrap: wrap; gap: 0.35rem; margin-top: 0.9rem; }
.tips-root .tips-toc { display: flex; flex-wrap: wrap; gap: 0.4rem; margin-top: 1rem; }
.tips-root .tips-toc .chip { text-decoration: none; }
.tips-root .tips-toc .chip:hover { color: var(--pen); border-color: var(--pen); }
.tips-root .tips-list { margin: 0 0 1.1rem; padding-left: 1.2rem; max-width: 68ch; }
.tips-root .tips-list li { font-size: 0.98rem; line-height: 1.7; margin: 0.2rem 0; }
.tips-root .tips-prompt { margin: 0 0 0.9rem; }
.tips-root .tips-prompt figcaption { font-size: 0.84rem; font-weight: 600; color: var(--mute); margin-bottom: 0.3rem; }
.tips-root .tips-prompt pre { margin: 0; padding: 0.3rem 2.6rem 0.3rem 0.9rem; background: var(--card); border-color: var(--line); border-radius: 10px; white-space: pre-wrap; overflow-wrap: anywhere; }
.tips-root .tips-prompt pre > code { display: block; white-space: inherit; font-size: 0.88rem; line-height: 1.7; color: var(--fg); }
@media (max-width: 560px) {
  .tips-root .tips-row { grid-template-columns: 1fr; }
}
`

export const TipsHubPage = (() => TipsHub) satisfies QuartzComponentConstructor
export const TipsSkillsPage = (() => TipsSkills) satisfies QuartzComponentConstructor
export const TipsPromptsPage = (() => TipsPrompts) satisfies QuartzComponentConstructor
