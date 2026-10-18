import type { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import { resolveRelative } from "../../util/path"
import type { FullSlug } from "../../util/path"
import type { HealthBucket, WikiDashboardData, WikiPaperRow } from "../../util/wiki"
import { DEPTH_LABELS, STATUS_LABELS, categoryLabel } from "../../util/wiki"
import { GRAPH_HEIGHT, GRAPH_WIDTH, HOT_COUNT, labelInside } from "../../util/keywordGraph"
import { BODY_FORMAT_LABELS, type BodyFormat } from "../../util/paperBody"
import type { KeywordGraph } from "../../util/keywordGraph"
import style from "../styles/wikiDashboard.scss"
// @ts-ignore — Quartz bundles inline scripts as strings at build time
import script from "../scripts/wikiDashboard.inline"

export const INITIAL_ROWS = 50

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
  tone?: "y" | "r"
}

function MetricRows({ rows }: { rows: MetricRow[] }) {
  return (
    <div class="mrows">
      {rows.map((row) => (
        <div class="mrow">
          <span>{row.label}</span>
          <div class="b">
            <i class={row.tone} style={`width:${pct(row.value, row.max)}`}></i>
          </div>
          <span class="n">{n(row.value)}</span>
        </div>
      ))}
    </div>
  )
}

function Graph({ graph }: { graph: KeywordGraph }) {
  const top = graph.nodes
    .slice(0, 6)
    .map((node) => `${node.id} ${node.count}`)
    .join(", ")
  return (
    <svg
      id="wk-graph"
      viewBox={`0 0 ${GRAPH_WIDTH} ${GRAPH_HEIGHT}`}
      role="img"
      aria-label={`논문 키워드 공출현 그래프. 가장 큰 키워드는 ${top}`}
    >
      {graph.edges.map((edge) => {
        const a = graph.nodes[edge.s]
        const b = graph.nodes[edge.t]
        return (
          <line
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke-width={Math.min(1 + edge.w * 0.6, 6)}
            data-s={edge.s}
            data-t={edge.t}
          ></line>
        )
      })}
      {graph.nodes.map((node, i) => {
        const inside = labelInside(node)
        return (
          <g
            class={node.count >= HOT_COUNT ? "node hot" : "node"}
            transform={`translate(${node.x},${node.y})`}
            data-i={i}
            data-id={node.id}
            tabindex={0}
            role="button"
            aria-label={`${node.id}, 논문 ${node.count}편`}
          >
            <circle r={node.r}></circle>
            {inside ? (
              <text class="in" text-anchor="middle" y={4}>
                {node.id}
              </text>
            ) : (
              <text text-anchor="middle" y={Math.round((node.r + 13) * 10) / 10}>
                {node.id}
              </text>
            )}
            <title>{`${node.id}, 논문 ${node.count}편`}</title>
          </g>
        )
      })}
    </svg>
  )
}

function Depth({ depth }: { depth: WikiPaperRow["depth"] }) {
  const label = depth === 0 ? "Unread" : depth === 3 ? "Full" : DEPTH_LABELS[depth]
  return (
    <span class="depth">
      <i class={depth >= 1 ? "on" : undefined}></i>
      <i class={depth >= 2 ? "on" : undefined}></i>
      <i class={depth >= 3 ? "on" : undefined}></i>
      <span>{label}</span>
    </span>
  )
}

function Row({ row, href, hidden }: { row: WikiPaperRow; href: string; hidden: boolean }) {
  const statusClass = row.status === "todo" ? "pill" : `pill ${row.status}`
  return (
    <tr
      data-type="paper"
      data-title={row.title}
      data-author={row.author}
      data-year={row.year ?? ""}
      data-cat={row.category}
      data-dp={row.depth}
      data-st={row.status}
      data-review={row.review ?? ""}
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
        <span class="pill">{categoryLabel(row.category)}</span>
      </td>
      <td>
        <Depth depth={row.depth} />
      </td>
      <td>
        <span class={statusClass}>{STATUS_LABELS[row.status]}</span>
      </td>
      <td class="r">{row.review ? row.review.slice(5) : ""}</td>
    </tr>
  )
}

function topCodes(bucket: HealthBucket): [string, number][] {
  return Object.entries(bucket.byCode)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3)
}

function Queue({ color, label, bucket }: { color: string; label: string; bucket: HealthBucket }) {
  const codes = topCodes(bucket)
  return (
    <div class="q">
      <i style={`background:var(${color})`}></i>
      <b>{n(bucket.affectedNotes)}</b>
      <span>{label}</span>
      <small>issue {n(bucket.issueCount)}</small>
      {codes.length > 0 && (
        <code>
          {codes.map(([code, count], i) => (
            <>
              {i > 0 && <br />}
              {`${code} ${n(count)}`}
            </>
          ))}
        </code>
      )}
    </div>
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
  const health = summary.health

  const depthMax = Math.max(0, ...data.depth.map((d) => d.count))
  const queueMax = Math.max(
    health.unwired.affectedNotes,
    health.broken.affectedNotes,
    health.stale.affectedNotes,
  )
  const monthMax = Math.max(0, ...data.reviewMonths.map((m) => m.count))
  const currentMonth = data.reviewMonths[data.reviewMonths.length - 1]?.month
  const monthAvg = data.reviewMonths.length
    ? Math.round(data.reviewsThisYear / data.reviewMonths.length)
    : 0
  const domainMax = Math.max(0, ...data.domains.top.map((d) => d.count))
  const hidden = Math.max(0, data.rows.length - INITIAL_ROWS)

  return (
    <div id="wiki-dashboard" class="wiki-dash portfolio-root">
      <header class="dash-head">
        <div>
          <h1>Research Wiki</h1>
          <p>
            Obsidian 노트 {n(total)}장을 LLM이 색인하고 점검합니다. 노트 본문은 그대로 두고, 아래
            숫자는 전부 노트에서 다시 계산됩니다.
          </p>
        </div>
        <div class="seg" role="group" aria-label="노트 유형">
          <button type="button" data-seg="all" aria-pressed="true">
            전체<span class="c">{n(total)}</span>
          </button>
          <button type="button" data-seg="paper" aria-pressed="false">
            논문<span class="c">{n(paperNotes)}</span>
          </button>
          <button type="button" data-seg="concept" aria-pressed="false">
            개념<span class="c">{n(byType.concept ?? 0)}</span>
          </button>
          <button type="button" data-seg="lecture" aria-pressed="false">
            강의<span class="c">{n(byType.lecture ?? 0)}</span>
          </button>
        </div>
      </header>

      <div class="metrics">
        <div class="annot">lint가 자동으로 만든 리포트</div>
        <div class="card metric">
          <div class="k">
            <span>노트</span>
            <a class="lnk" href="#wk-explorer">
              보기
            </a>
          </div>
          <div class="v">
            {n(total)}
            <span class="up">+{n(data.reviewedThisMonth)}</span>
            <small>이번 달</small>
          </div>
          <MetricRows
            rows={[
              { label: "논문", value: paperNotes, max: total },
              { label: "개념", value: byType.concept ?? 0, max: total },
              { label: "강의", value: byType.lecture ?? 0, max: total },
            ]}
          />
        </div>
        <div class="card metric">
          <div class="k">
            <span>읽은 깊이</span>
            <a class="lnk" href="#wk-explorer">
              보기
            </a>
          </div>
          <div class="v">
            {n(data.depthTouched)}
            <small>/ {n(data.papersTotal)} 논문에 손을 댐</small>
          </div>
          <MetricRows
            rows={data.depth.map((d) => ({
              label: d.label,
              value: d.count,
              max: depthMax,
              tone: "y",
            }))}
          />
        </div>
        <div class="card metric">
          <div class="k">
            <span>점검 대기</span>
            <a class="lnk" href="#wk-queues">
              큐 보기
            </a>
          </div>
          <div class="v">
            {n(health.overallAffectedNotes)}
            <small>
              노트, {total > 0 ? Math.round((health.overallAffectedNotes / total) * 100) : 0}%
            </small>
          </div>
          <MetricRows
            rows={[
              { label: "미연결", value: health.unwired.affectedNotes, max: queueMax },
              { label: "끊김", value: health.broken.affectedNotes, max: queueMax, tone: "r" },
              { label: "오래됨", value: health.stale.affectedNotes, max: queueMax },
            ]}
          />
        </div>
        <div class="card metric">
          <div class="k">
            <span>리뷰 활동</span>
            <a class="lnk" href="#wk-charts">
              보기
            </a>
          </div>
          <div class="v">
            {n(data.reviewsThisYear)}
            <small>올해, 월 평균 {n(monthAvg)}</small>
          </div>
          <div class="mbars">
            {data.reviewMonths.map((m) => (
              <i
                class={m.month === currentMonth ? "hot" : undefined}
                style={`height:${pct(m.count, monthMax)}`}
                title={`${m.month}월 ${m.count}`}
              ></i>
            ))}
          </div>
          <div class="mbars-l">
            <span>{data.reviewMonths[0]?.month ?? ""}월</span>
            <span>{currentMonth ?? ""}월</span>
          </div>
        </div>
      </div>

      <section class="card graphbox" id="wk-graphbox">
        <div class="gh">
          <div>
            <h2>관심 지도</h2>
            <p class="sub">
              논문 노트의 Topic 키워드를 같은 논문에 함께 쓰인 횟수로 이었습니다. 원이 클수록 그
              키워드가 붙은 논문이 많고, 원을 누르면 아래 표가 그 키워드로 걸러집니다.
            </p>
          </div>
          <div class="gl">
            <span>
              <i class="hot"></i>논문 {HOT_COUNT}편 이상
            </span>
            <span>
              <i></i>그 외 키워드
            </span>
            <span id="wk-gsel" hidden>
              선택: <b></b>{" "}
              <button type="button" class="clear" id="wk-gclear">
                해제
              </button>
            </span>
          </div>
        </div>
        <Graph graph={data.graph} />
      </section>

      <div class="charts" id="wk-charts">
        <div class="card chart">
          <div class="k">
            월별 리뷰 수<span>{data.reviewYear}년, Review-Date 기준</span>
          </div>
          <div
            class="cols num"
            role="img"
            style={`grid-template-columns:repeat(${Math.max(1, data.reviewMonths.length)},1fr)`}
            aria-label={`월별 리뷰 수: ${data.reviewMonths.map((m) => `${m.month}월 ${m.count}`).join(", ")}`}
          >
            {data.reviewMonths.map((m) => (
              <div>
                <i
                  class={m.month === currentMonth ? "hot" : undefined}
                  data-v={m.count}
                  style={`height:${pct(m.count, monthMax)}`}
                ></i>
                <span>{m.month}월</span>
              </div>
            ))}
          </div>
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

      <section class="wk-explorer" id="wk-explorer">
        <h2>논문 노트 탐색</h2>
        <p class="sub">
          위 지도에서 키워드를 고르거나 칩을 눌러 거르고, 열 머리글을 눌러 정렬합니다. 처음에는 최근
          리뷰한 {Math.min(INITIAL_ROWS, data.rows.length)}편만 보여 줍니다.
        </p>
        <div class="toolbar">
          <label class="wk-search">
            {SEARCH_ICON}
            <input
              id="wk-q"
              type="search"
              placeholder="제목, 저자, 학회로 검색"
              autocomplete="off"
              aria-label="논문 검색"
            />
          </label>
          <select class="sel" id="wk-sort" aria-label="정렬">
            <option value="review">최근 리뷰순</option>
            <option value="year">발표 연도순</option>
            <option value="title">제목순</option>
          </select>
          <span class="count">
            <b id="wk-cnt">{n(data.rows.length)}</b> / {n(data.rows.length)}편
          </span>
        </div>
        <div class="facets">
          <div class="facet">
            <span class="fl">카테고리</span>
            {data.categories.map((c) => (
              <button type="button" class="fchip" data-f="cat" data-v={c.key} aria-pressed="false">
                {c.label}
                <span class="c">{n(c.count)}</span>
              </button>
            ))}
          </div>
          <div class="facet">
            <span class="fl">상태</span>
            {data.statuses.map((s) => (
              <button type="button" class="fchip" data-f="st" data-v={s.key} aria-pressed="false">
                {s.label}
                <span class="c">{n(s.count)}</span>
              </button>
            ))}
          </div>
          <div class="facet">
            <span class="fl">깊이</span>
            {data.depth.map((d) => (
              <button type="button" class="fchip" data-f="dp" data-v={d.key} aria-pressed="false">
                {d.label}
                <span class="c">{n(d.count)}</span>
              </button>
            ))}
            <button class="clear" id="wk-clear" type="button" hidden>
              필터 지우기
            </button>
          </div>
        </div>
        <div class="tbl">
          <table id="wk-papers">
            <thead>
              <tr>
                <th data-k="title">제목</th>
                <th data-k="author">저자</th>
                <th data-k="year">연도</th>
                <th data-k="cat">카테고리</th>
                <th data-k="dp">깊이</th>
                <th data-k="st">상태</th>
                <th data-k="review" aria-sort="descending">
                  리뷰
                </th>
              </tr>
            </thead>
            <tbody id="wk-rows">
              {data.rows.map((row, i) => (
                <Row row={row} href={href(row.slug)} hidden={i >= INITIAL_ROWS} />
              ))}
            </tbody>
          </table>
          <div class="empty" id="wk-empty" hidden>
            <span data-empty="filter">조건에 맞는 논문이 없습니다. 필터를 하나 지워 보세요.</span>
            <span data-empty="type" hidden>
              이 유형의 노트는 아직 표에 없습니다. 전체나 논문을 골라 보세요.
            </span>
          </div>
        </div>
        <div class="more">
          <button type="button" class="btn ghost" id="wk-more" hidden={hidden === 0}>
            더 보기<span class="c">{n(hidden)}편 남음</span>
          </button>
        </div>
      </section>

      <section class="card paper-formats" id="wk-paper-formats" aria-label="논문 형식 대기목록">
        <h2>논문 형식 대기목록</h2>
        <p>
          전환 대기 {n(data.quality.planned_upgrades)}편 · 현행 v3 보호{" "}
          {n(data.quality.protected_current_v3)}편
        </p>
        <p>
          {Object.entries(data.quality.by_format)
            .map(([format, count]) => `${BODY_FORMAT_LABELS[format as BodyFormat]} ${n(count)}편`)
            .join(" · ")}
        </p>
        <p>대기 상태만 표시하며 본문을 자동 수정하지 않습니다.</p>
      </section>

      <div class="queues num" id="wk-queues">
        <div>
          <h2>품질 큐</h2>
          <div class="big">
            {n(health.overallAffectedNotes)}
            <small>/ {n(total)} 노트</small>
          </div>
          <p>lint가 찾아낸 문제입니다. 읽기만 하고 고치지 않으며, 사람이 승인한 것만 수정됩니다.</p>
        </div>
        <Queue color="--red" label="끊김" bucket={health.broken} />
        <Queue color="--amber" label="메타데이터" bucket={health.metadata} />
        <Queue color="--pen" label="미연결" bucket={health.unwired} />
        <Queue color="--n3" label="내용 검토" bucket={health.contentReview} />
        <Queue color="--n4" label="오래됨" bucket={health.stale} />
      </div>

      <footer class="foot">
        집계 기준 {summary.generatedAt.slice(0, 10) || data.builtOn}. 큐 항목의 경로와 상세는 공개
        페이지로 나오지 않습니다. 신규 논문 preread는 {n(summary.papers.prereadV2Count)} /{" "}
        {n(paperNotes)}편이 새 양식입니다.
      </footer>
    </div>
  )
}

WikiDashboard.css = style
WikiDashboard.afterDOMLoaded = script

export default (() => WikiDashboard) satisfies QuartzComponentConstructor
