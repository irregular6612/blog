import { T } from "../LangText"
import { GraphMigrationNotice } from "../GraphMigrationNotice"
import type { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import { resolveRelative } from "../../util/path"
import type { FullSlug } from "../../util/path"
import type { WikiDashboardData, WikiNoteRow } from "../../util/wiki"
import { categoryLabel } from "../../util/wiki"
import { KeywordGraphCard } from "../KeywordGraphCard"
import style from "../styles/wikiDashboard.scss"
import graphStyle from "../styles/keywordGraph.scss"
import script from "../scripts/wikiDashboard.inline"

const PAGE_SIZE = 10
const NOTE_TYPES = [
  { key: "all", label: "전체" },
  { key: "paper", label: "논문" },
  { key: "concept", label: "개념" },
  { key: "lecture", label: "강의" },
]

function n(value: number): string {
  return value.toLocaleString("en-US")
}

function pct(value: number, max: number): string {
  if (max <= 0) return "0%"
  return `${Math.round((value / max) * 1000) / 10}%`
}

function shortAuthor(author: string): string {
  const parts = author.split(",").map((p) => p.trim())
  return parts.length > 2 ? `${parts[0]} et al.` : author
}

interface MetricRow {
  label: string
  value: number
  max: number
}

function MetricRows({ rows }: { rows: MetricRow[] }) {
  return (
    <div class="mrows">
      {rows.map((row) => (
        <div class="mrow">
          <span>{row.label}</span>
          <div class="b">
            <i style={`width:${pct(row.value, row.max)}`}></i>
          </div>
          <span class="n">{n(row.value)}</span>
        </div>
      ))}
    </div>
  )
}

function Row({ row, href, hidden }: { row: WikiNoteRow; href: string; hidden: boolean }) {
  return (
    <tr
      data-type={row.type}
      data-title={row.title}
      data-author={row.author}
      data-year={row.year ?? ""}
      data-cat={row.category}
      data-venue={row.venue}
      data-topics={row.topics.join("|")}
      hidden={hidden}
    >
      <td class="t">
        <a href={href}>{row.title}</a>
        {row.venue && <small>{row.venue}</small>}
      </td>
      <td class="au">{shortAuthor(row.author)}</td>
      <td class="y">{row.year ?? ""}</td>
      <td>
        <span class="pill">
          {row.type === "paper"
            ? categoryLabel(row.category)
            : (NOTE_TYPES.find((type) => type.key === row.type)?.label ?? row.category)}
        </span>
      </td>
    </tr>
  )
}

const SEARCH_ICON = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    aria-hidden="true"
  >
    <circle cx="11" cy="11" r="7"></circle>
    <path d="m20 20-3.5-3.5"></path>
  </svg>
)

const WikiDashboard: QuartzComponent = ({ fileData }: QuartzComponentProps) => {
  const data = fileData.wikiData as WikiDashboardData | undefined
  if (!data) return <p>Wiki summary is not available.</p>
  const href = (slug: string) => resolveRelative(fileData.slug!, slug as FullSlug)
  const { summary } = data
  const total = summary.notes.total
  const byType = summary.notes.byType
  const paperNotes = byType.paper ?? 0
  const domainMax = Math.max(0, ...data.domains.top.map((d) => d.count))
  const hidden = Math.max(0, data.rows.length - PAGE_SIZE)

  return (
    <div id="wiki-dashboard" class="wiki-dash portfolio-root" data-page-size={PAGE_SIZE}>
      <header class="dash-head">
        <div>
          <h1>Research Wiki</h1>
          <p>서로 연결된 연구 노트 {n(total)}개를 탐색합니다.</p>
          <nav aria-label="Wiki">
            <a class="lnk" href={href("tools/wiki/papers")}>
              <T en="Papers" ko="논문" />
            </a>
            {" · "}
            <a class="lnk" href={href("tools/wiki/concepts")}>
              <T en="Concepts" ko="개념" />
            </a>
          </nav>
        </div>
      </header>

      <div class="metrics">
        <div class="card metric">
          <div class="k">
            <span>노트</span>
            <a class="lnk" href="#wk-explorer">
              보기
            </a>
          </div>
          <div class="v">{n(total)}</div>
          <MetricRows
            rows={[
              { label: "논문", value: paperNotes, max: total },
              { label: "개념", value: byType.concept ?? 0, max: total },
              { label: "강의", value: byType.lecture ?? 0, max: total },
            ]}
          />
        </div>
        <div class="card chart">
          <div class="k">
            분야
            <span>
              {data.domains.domainCount}개 중 상위 {data.domains.top.length}
            </span>
          </div>
          <div class="hbars num">
            {data.domains.top.map((d) => (
              <div class="hbar">
                <span class="l">{d.key}</span>
                <div class="b">
                  <i style={`width:${pct(d.count, domainMax)}`}></i>
                </div>
                <span class="n">{n(d.count)}</span>
              </div>
            ))}
            {data.domains.otherDomains > 0 && (
              <div class="hbar other">
                <span class="l">그 외 {data.domains.otherDomains}개 분야</span>
                <div class="b">
                  <i style={`width:${pct(data.domains.otherCount, domainMax)}`}></i>
                </div>
                <span class="n">{n(data.domains.otherCount)}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <GraphMigrationNotice />
      <KeywordGraphCard graph={data.graph} />

      <section class="wk-explorer" id="wk-explorer">
        <h2>논문 노트 탐색</h2>
        <p class="sub">노트는 한 번에 {PAGE_SIZE}개씩 표시됩니다.</p>
        <div class="seg" role="group" aria-label="노트 유형">
          {NOTE_TYPES.map(({ key, label }) => (
            <button type="button" data-seg={key} aria-pressed={key === "all"}>
              {label}
              <span class="c">
                {n(
                  key === "all"
                    ? data.rows.length
                    : data.rows.filter((row) => row.type === key).length,
                )}
              </span>
            </button>
          ))}
        </div>
        <div class="toolbar">
          <label class="wk-search">
            {SEARCH_ICON}
            <input
              id="wk-q"
              type="search"
              placeholder="제목, 저자, 학회로 검색"
              autocomplete="off"
              aria-label="노트 검색"
            />
          </label>
          <select class="sel" id="wk-sort" aria-label="정렬">
            <option value="year">발표 연도순</option>
            <option value="title">제목순</option>
          </select>
          <span class="count">
            <b id="wk-cnt">{n(data.rows.length)}</b> / {n(data.rows.length)}개
          </span>
        </div>
        {data.categories.length > 0 && (
          <div class="facets">
            <div class="facet">
              <span class="fl">논문 카테고리</span>
              {data.categories.map((c) => (
                <button type="button" class="fchip" data-v={c.key} aria-pressed="false">
                  {c.label}
                  <span class="c">{n(c.count)}</span>
                </button>
              ))}
              <button class="clear" id="wk-clear" type="button" hidden>
                필터 지우기
              </button>
            </div>
          </div>
        )}
        <div class="tbl">
          <table id="wk-papers">
            <thead>
              <tr>
                <th data-k="title">제목</th>
                <th data-k="author">저자</th>
                <th data-k="year" aria-sort="descending">
                  발표 연도
                </th>
                <th data-k="cat">유형 / 카테고리</th>
              </tr>
            </thead>
            <tbody id="wk-rows">
              {data.rows.map((row, i) => (
                <Row row={row} href={href(row.slug)} hidden={i >= PAGE_SIZE} />
              ))}
            </tbody>
          </table>
          <div class="empty" id="wk-empty" hidden={data.rows.length > 0} role="status">
            <span data-empty="filter">조건에 맞는 공개 노트가 없습니다.</span>
            <span data-empty="type" hidden>
              공개된 노트가 없습니다.
            </span>
          </div>
        </div>
        <div class="more">
          <button type="button" class="btn ghost" id="wk-more" hidden={hidden === 0}>
            더 보기<span class="c">{n(hidden)}개 남음</span>
          </button>
        </div>
      </section>
    </div>
  )
}

WikiDashboard.css = style + graphStyle
WikiDashboard.afterDOMLoaded = script

export default (() => WikiDashboard) satisfies QuartzComponentConstructor
