import { setupKeywordGraph } from "./keywordGraph"

// /wiki dashboard: keyword-graph hover/click, segment control, explorer table
// filtering, sorting and "더 보기" paging. The SVG and rows are rendered at
// build time; this only toggles classes and `hidden`.

type Facet = "cat" | "st" | "dp"

const PAGE = 50

function setupWikiDashboard() {
  const root = document.getElementById("wiki-dashboard")
  if (!root) return

  const explorer = root.querySelector<HTMLElement>("#wk-explorer")

  const q = root.querySelector<HTMLInputElement>("#wk-q")
  const sortSel = root.querySelector<HTMLSelectElement>("#wk-sort")
  const cnt = root.querySelector<HTMLElement>("#wk-cnt")
  const empty = root.querySelector<HTMLElement>("#wk-empty")
  const emptyFilter = empty?.querySelector<HTMLElement>('[data-empty="filter"]')
  const emptyType = empty?.querySelector<HTMLElement>('[data-empty="type"]')
  const clear = root.querySelector<HTMLButtonElement>("#wk-clear")
  const more = root.querySelector<HTMLButtonElement>("#wk-more")
  const moreCount = more?.querySelector<HTMLElement>(".c")
  const tbody = root.querySelector<HTMLElement>("#wk-rows")
  const ths = Array.from(root.querySelectorAll<HTMLElement>("#wk-papers th[data-k]"))
  const chips = Array.from(root.querySelectorAll<HTMLButtonElement>(".fchip"))
  const segs = Array.from(root.querySelectorAll<HTMLButtonElement>(".seg button[data-seg]"))
  let rows = Array.from(root.querySelectorAll<HTMLTableRowElement>("#wk-rows tr"))

  const active: Record<Facet, Set<string>> = { cat: new Set(), st: new Set(), dp: new Set() }
  let kw: string | null = null
  let seg = "all"
  let limit = PAGE
  let sortKey = "review"
  let sortDir = -1

  const on = (el: EventTarget | null | undefined, type: string, fn: (e: Event) => void) => {
    if (!el) return
    el.addEventListener(type, fn)
    window.addCleanup(() => el.removeEventListener(type, fn))
  }

  setupKeywordGraph(root, (keyword) => {
    kw = keyword
    limit = PAGE
    apply()
    if (kw !== null) explorer?.scrollIntoView({ behavior: "smooth", block: "start" })
  })

  // ---- explorer ----
  function matches(r: HTMLTableRowElement, s: string): boolean {
    if (seg !== "all" && r.dataset.type !== seg) return false
    if (s) {
      const hay = `${r.dataset.title ?? ""} ${r.dataset.author ?? ""} ${r.dataset.venue ?? ""}`
      if (!hay.toLowerCase().includes(s)) return false
    }
    for (const f of ["cat", "st", "dp"] as Facet[]) {
      if (active[f].size && !active[f].has(r.dataset[f] ?? "")) return false
    }
    if (kw !== null) {
      if (!(r.dataset.topics ?? "").split("|").includes(kw)) return false
    }
    return true
  }

  function apply() {
    const s = (q?.value ?? "").trim().toLowerCase()
    let n = 0
    for (const r of rows) {
      const ok = matches(r, s)
      if (ok) n++
      r.hidden = !ok || n > limit
    }
    if (cnt) cnt.textContent = n.toLocaleString("en-US")
    const typeEmpty = seg !== "all" && !rows.some((r) => r.dataset.type === seg)
    if (empty) empty.hidden = n > 0
    if (emptyFilter) emptyFilter.hidden = typeEmpty
    if (emptyType) emptyType.hidden = !typeEmpty
    if (clear) clear.hidden = !(active.cat.size || active.st.size || active.dp.size)
    if (more) {
      const rest = Math.max(0, n - limit)
      more.hidden = rest === 0
      if (moreCount) moreCount.textContent = `${rest.toLocaleString("en-US")}편 남음`
    }
  }

  const resetAndApply = () => {
    limit = PAGE
    apply()
  }

  chips.forEach((c) => {
    on(c, "click", () => {
      const f = c.dataset.f as Facet
      const v = c.dataset.v ?? ""
      const set = active[f]
      if (!set) return
      if (set.has(v)) set.delete(v)
      else set.add(v)
      c.setAttribute("aria-pressed", String(set.has(v)))
      resetAndApply()
    })
  })
  on(clear, "click", () => {
    for (const f of Object.keys(active) as Facet[]) active[f].clear()
    chips.forEach((c) => c.setAttribute("aria-pressed", "false"))
    resetAndApply()
  })
  on(q, "input", resetAndApply)
  on(more, "click", () => {
    limit += PAGE
    apply()
  })

  segs.forEach((b) => {
    on(b, "click", () => {
      seg = b.dataset.seg ?? "all"
      segs.forEach((x) => x.setAttribute("aria-pressed", String(x === b)))
      resetAndApply()
    })
  })

  function sortRows() {
    const numeric = sortKey === "year" || sortKey === "dp"
    rows = rows.slice().sort((a, b) => {
      const x = a.dataset[sortKey] ?? ""
      const y = b.dataset[sortKey] ?? ""
      if (numeric) return (Number(x) - Number(y)) * sortDir
      return x.localeCompare(y) * sortDir
    })
    if (tbody) for (const r of rows) tbody.appendChild(r)
    ths.forEach((th) => {
      if (th.dataset.k === sortKey) {
        th.setAttribute("aria-sort", sortDir > 0 ? "ascending" : "descending")
      } else th.removeAttribute("aria-sort")
    })
    if (sortSel && [...sortSel.options].some((o) => o.value === sortKey)) sortSel.value = sortKey
    resetAndApply()
  }

  ths.forEach((th) => {
    on(th, "click", () => {
      const k = th.dataset.k ?? "review"
      if (sortKey === k) sortDir = -sortDir
      else {
        sortKey = k
        sortDir = k === "title" || k === "author" || k === "cat" ? 1 : -1
      }
      sortRows()
    })
  })
  on(sortSel, "change", () => {
    sortKey = sortSel?.value ?? "review"
    sortDir = sortKey === "title" ? 1 : -1
    sortRows()
  })

  apply()
}

document.addEventListener("nav", setupWikiDashboard)

// Quartz bundles this module into a browser script string.
export default ""
