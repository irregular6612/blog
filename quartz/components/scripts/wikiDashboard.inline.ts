// /wiki dashboard: keyword-graph hover/click, segment control, explorer table
// filtering, sorting and "더 보기" paging. The SVG and rows are rendered at
// build time; this only toggles classes and `hidden`.

type Facet = "cat" | "st" | "dp"

const PAGE = 50

function setupWikiDashboard() {
  const root = document.getElementById("wiki-dashboard")
  if (!root) return

  const svg = root.querySelector<SVGSVGElement>("#wk-graph")
  const lines = Array.from(root.querySelectorAll<SVGLineElement>("#wk-graph line"))
  const nodes = Array.from(root.querySelectorAll<SVGGElement>("#wk-graph .node"))
  const gsel = root.querySelector<HTMLElement>("#wk-gsel")
  const gclear = root.querySelector<HTMLButtonElement>("#wk-gclear")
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

  const edges = lines.map((l) => ({ s: Number(l.dataset.s), t: Number(l.dataset.t) }))
  const active: Record<Facet, Set<string>> = { cat: new Set(), st: new Set(), dp: new Set() }
  let kw: number | null = null
  let seg = "all"
  let limit = PAGE
  let sortKey = "review"
  let sortDir = -1

  const on = (el: EventTarget | null | undefined, type: string, fn: (e: Event) => void) => {
    if (!el) return
    el.addEventListener(type, fn)
    window.addCleanup(() => el.removeEventListener(type, fn))
  }

  // ---- keyword graph ----
  function focus(i: number) {
    svg?.classList.toggle("has-focus", i >= 0)
    lines.forEach((l, k) => {
      const e = edges[k]
      l.classList.toggle("lit", i >= 0 && (e.s === i || e.t === i))
    })
    nodes.forEach((g, j) => {
      const lit = j === i || edges.some((e) => (e.s === i && e.t === j) || (e.t === i && e.s === j))
      g.classList.toggle("lit", i >= 0 && lit)
    })
  }

  function selectKeyword(next: number | null) {
    kw = next
    focus(kw === null ? -1 : kw)
    nodes.forEach((g, j) => g.classList.toggle("sel", j === kw))
    if (gsel) {
      gsel.hidden = kw === null
      const b = gsel.querySelector("b")
      if (b && kw !== null) b.textContent = nodes[kw]?.dataset.id ?? ""
    }
    limit = PAGE
    apply()
  }

  nodes.forEach((g, i) => {
    on(g, "mouseenter", () => focus(i))
    on(g, "mouseleave", () => focus(kw === null ? -1 : kw))
    on(g, "focus", () => focus(i))
    on(g, "blur", () => focus(kw === null ? -1 : kw))
    const pick = () => {
      selectKeyword(kw === i ? null : i)
      if (kw !== null) explorer?.scrollIntoView({ behavior: "smooth", block: "start" })
    }
    on(g, "click", pick)
    on(g, "keydown", (e) => {
      const key = (e as KeyboardEvent).key
      if (key === "Enter" || key === " ") {
        e.preventDefault()
        pick()
      }
    })
  })
  on(gclear, "click", () => selectKeyword(null))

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
      const id = nodes[kw]?.dataset.id ?? ""
      if (!(r.dataset.topics ?? "").split("|").includes(id)) return false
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
