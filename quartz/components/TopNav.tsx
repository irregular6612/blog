import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { resolveRelative, FullSlug } from "../util/path"
import { concatenateResources } from "../util/resources"
import { Darkmode } from "@quartz-community/darkmode"
import LangToggle from "./LangToggle"
import { T } from "./LangText"

const DarkmodeInner = Darkmode() as unknown as QuartzComponent
const LangToggleInner = LangToggle()

interface NavLink {
  label: string
  labelKo: string
  target: FullSlug
  anchor?: string
  // Folder targets must keep a trailing slash so relative links on the
  // destination page (e.g. PageTitle's "..") resolve against the folder dir
  // rather than the user root — without it, SPA navigation lands on /AI and
  // the home link 404s. resolveRelative does not add the slash; transformLink
  // does for content links, so we mirror that here.
  folder?: boolean
  // When present, the link becomes a hover/focus dropdown parent.
  children?: NavLink[]
}

// "Wiki" points at the aggregate health/coverage dashboard and reveals the
// content dashboards on hover.
const LINKS: NavLink[] = [
  { label: "Home", labelKo: "홈", target: "index" as FullSlug },
  { label: "CV", labelKo: "이력서", target: "cv" as FullSlug },
  { label: "Publications", labelKo: "논문", target: "publications" as FullSlug },
  { label: "Projects", labelKo: "프로젝트", target: "projects" as FullSlug },
  { label: "Talks", labelKo: "발표", target: "talks" as FullSlug },
  { label: "Awards", labelKo: "수상", target: "awards" as FullSlug },
  {
    label: "Wiki",
    labelKo: "위키",
    target: "wiki" as FullSlug,
    children: [
      { label: "Overview", labelKo: "현황", target: "wiki" as FullSlug },
      { label: "Papers", labelKo: "논문", target: "papers" as FullSlug },
      { label: "Concepts", labelKo: "개념", target: "concepts" as FullSlug },
    ],
  },
  {
    label: "Tips",
    labelKo: "팁",
    target: "tips/index" as FullSlug,
    children: [
      { label: "Overview", labelKo: "개요", target: "tips/index" as FullSlug },
      { label: "AI Workspace", labelKo: "AI 작업실", target: "static/ai-setup.html" as FullSlug },
      { label: "Skills", labelKo: "스킬", target: "tips/skills" as FullSlug },
      { label: "Prompts", labelKo: "프롬프트", target: "tips/prompts" as FullSlug },
    ],
  },
]

// A link is "on" when the current page is its target (or one of its children's).
const isActive = (l: NavLink, slug: FullSlug): boolean =>
  l.target === slug || (l.children ?? []).some((c) => c.target === slug)

const TopNav: QuartzComponent = (props: QuartzComponentProps) => {
  const slug = props.fileData.slug!
  const home = resolveRelative(slug, "index" as FullSlug)
  const hrefOf = (l: NavLink) =>
    resolveRelative(slug, l.target) + (l.folder ? "/" : "") + (l.anchor ?? "")
  const linkClass = (l: NavLink, extra = "") =>
    ["topnav-link", extra, isActive(l, slug) ? "on" : ""].filter(Boolean).join(" ")
  return (
    <nav class="topnav">
      <div class="topnav-inner">
        <a class="topnav-brand" href={home}>
          Juhyeon Park
        </a>
        <div class="topnav-links">
          {LINKS.map((l) =>
            l.children ? (
              <div class="topnav-item" key={l.label}>
                <a class={linkClass(l, "topnav-parent")} href={hrefOf(l)}>
                  <T en={l.label} ko={l.labelKo} /> <span class="topnav-caret">▾</span>
                </a>
                <div class="topnav-dropdown">
                  {l.children.map((c) => (
                    <a
                      class={c.target === slug ? "topnav-dropdown-link on" : "topnav-dropdown-link"}
                      key={c.label}
                      href={hrefOf(c)}
                      data-router-ignore={c.target.endsWith(".html") ? "" : undefined}
                      aria-current={c.target === slug ? "page" : undefined}
                    >
                      <T en={c.label} ko={c.labelKo} />
                    </a>
                  ))}
                </div>
              </div>
            ) : (
              <a
                class={linkClass(l)}
                key={l.label}
                href={hrefOf(l)}
                aria-current={l.target === slug ? "page" : undefined}
              >
                <T en={l.label} ko={l.labelKo} />
              </a>
            ),
          )}
          <LangToggleInner {...props} />
          <DarkmodeInner {...props} />
        </div>
      </div>
    </nav>
  )
}

TopNav.css = concatenateResources(
  `
/* Let the nav escape .page-header/.popover-hint so position: sticky spans the
   whole page instead of its one-row wrapper (this also drops the 6rem
   page-header top margin), and let .center show the full-bleed bar. */
.page-header:has(> .popover-hint > .topnav),
.page-header > .popover-hint:has(> .topnav) { display: contents; }
.center:has(> .page-header .topnav) { overflow-x: visible !important; }

.topnav {
  height: 64px; position: sticky; top: env(safe-area-inset-top, 0px); z-index: 5;
  width: 100vw; margin-left: calc(50% - 50vw); margin-bottom: 1.5rem; box-sizing: border-box;
  background: color-mix(in srgb, var(--bg) 88%, transparent);
  -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--line);
}
.topnav-inner {
  max-width: 1120px; height: 100%; margin: 0 auto; padding-inline: 1.5rem; box-sizing: border-box;
  display: flex; align-items: center; gap: 1.4rem;
}
.topnav-brand { font-family: var(--display); font-weight: 700; font-size: 1.1rem; color: var(--ink); margin-right: auto; text-decoration: none; letter-spacing: -0.01em; white-space: nowrap; }
.topnav-brand:hover { color: var(--ink); }
.topnav-links { display: flex; align-items: center; gap: 1.3rem; }
.topnav-link { font-size: 0.9rem; font-weight: 500; color: var(--mute); text-decoration: none; white-space: nowrap; }
.topnav-link.on { color: var(--ink); }
.topnav-link:hover { color: var(--pen); }
.topnav .darkmode {
  --darkmode-icon: 16px;
  appearance: none; border: 1px solid var(--line); background: var(--card); color: var(--ink);
  width: 34px; height: 34px; border-radius: 999px; cursor: pointer;
  display: inline-flex; align-items: center; justify-content: center;
}
.topnav .darkmode svg { fill: var(--ink); }
/* Wiki dropdown */
.topnav-item { position: relative; display: flex; align-items: center; }
.topnav-parent { display: inline-flex; align-items: center; gap: 0.22rem; }
.topnav-caret { font-size: 0.58rem; opacity: 0.65; }
.topnav-dropdown {
  position: absolute; top: 100%; right: -0.6rem; left: auto; z-index: 10;
  display: flex; flex-direction: column; min-width: 9rem; gap: 0.1rem;
  margin-top: 0.6rem; padding: 0.35rem;
  background: var(--card); border: 1px solid var(--line); border-radius: var(--r);
  box-shadow: var(--shadow);
  opacity: 0; visibility: hidden; transform: translateY(4px);
  transition: opacity 0.12s ease, transform 0.12s ease;
}
/* invisible bridge so the hover doesn't drop in the gap above the menu */
.topnav-dropdown::before { content: ""; position: absolute; top: -0.7rem; left: 0; right: 0; height: 0.7rem; }
.topnav-item:hover .topnav-dropdown,
.topnav-item:focus-within .topnav-dropdown { opacity: 1; visibility: visible; transform: translateY(0); }
.topnav-dropdown-link { font-size: 0.86rem; font-weight: 500; color: var(--fg); text-decoration: none; padding: 0.38rem 0.6rem; border-radius: 8px; white-space: nowrap; }
.topnav-dropdown-link.on { color: var(--ink); font-weight: 600; }
.topnav-dropdown-link:hover { color: var(--ink); background: var(--tint); }
/* Narrow screens: the brand doubles as Home, then minor links drop out
   (mockup hides the first links at 560px and keeps Wiki + theme). */
@media all and (max-width: 800px) {
  .topnav-inner { gap: 1rem; }
  .topnav-links { gap: 0.9rem; }
  .topnav-links > .topnav-link:first-child { display: none; }
}
@media all and (max-width: 720px) {
  .topnav-links > .topnav-link:nth-child(-n + 4) { display: none; }
}
@media all and (max-width: 560px) {
  .topnav-inner { padding-inline: 1rem; }
  .topnav-links > .topnav-link { display: none; }
}
/* Phones narrower than ~400px: two dropdowns + language switch + theme no
   longer fit beside the brand, so the switch drops its KO/EN captions. */
@media all and (max-width: 400px) {
  .topnav-inner, .topnav-links { gap: 0.7rem; }
  .topnav .langtoggle-label { display: none; }
}

/* Full-width: collapse the Quartz grid to one column on portfolio surfaces */
#quartz-body:has(.portfolio-root) {
  grid-template-columns: auto !important;
  grid-template-areas:
    "grid-header"
    "grid-center"
    "grid-footer" !important;
}
#quartz-body:has(.portfolio-root) .center {
  max-width: 1080px; width: 100%; margin: 0 auto;
}
/* renderPage always emits empty .left/.right sidebar wrappers — hide them here */
#quartz-body:has(.portfolio-root) .sidebar { display: none !important; }
`,
  DarkmodeInner.css,
  LangToggleInner.css,
)
TopNav.beforeDOMLoaded = concatenateResources(
  DarkmodeInner.beforeDOMLoaded,
  LangToggleInner.beforeDOMLoaded,
)
TopNav.afterDOMLoaded = DarkmodeInner.afterDOMLoaded

export default (() => TopNav) satisfies QuartzComponentConstructor
