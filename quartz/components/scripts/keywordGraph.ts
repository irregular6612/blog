export function setupKeywordGraph(root: HTMLElement, onSelect: (keyword: string | null) => void) {
  const svg = root.querySelector<HTMLElement | SVGSVGElement>("[data-keyword-graph], #wk-graph")
  if (!svg) return

  const lines = Array.from(svg.querySelectorAll<SVGLineElement>("line"))
  const nodes = Array.from(svg.querySelectorAll<HTMLButtonElement | SVGGElement>(".node[data-i]"))
  const selection = root.querySelector<HTMLElement>("#wk-gsel")
  const label = selection?.querySelector("b")
  const clear = selection?.querySelector<HTMLButtonElement>("button")
  const edges = lines.map((line) => ({ s: Number(line.dataset.s), t: Number(line.dataset.t) }))
  let selected = -1

  function listen(element: EventTarget, type: string, handler: EventListener) {
    element.addEventListener(type, handler)
    window.addCleanup(() => element.removeEventListener(type, handler))
  }

  function highlight(index: number) {
    svg?.classList.toggle("has-focus", index >= 0)
    const neighbors = new Set([index])
    edges.forEach(({ s, t }, i) => {
      const linked = s === index || t === index
      if (linked) neighbors.add(s === index ? t : s)
      lines[i].classList.toggle("lit", linked)
    })
    nodes.forEach((node, i) => node.classList.toggle("lit", neighbors.has(i)))
  }

  function select(index: number) {
    selected = index
    const keyword = nodes[index]?.dataset.id ?? null
    highlight(index)
    nodes.forEach((node, i) => {
      node.classList.toggle("sel", i === index)
      node.setAttribute("aria-pressed", String(i === index))
    })
    if (selection) selection.hidden = keyword === null
    if (label) label.textContent = keyword ?? ""
    onSelect(keyword)
  }

  nodes.forEach((node, i) => {
    const pick = () => select(selected === i ? -1 : i)
    listen(node, "mouseenter", () => highlight(i))
    listen(node, "mouseleave", () => highlight(selected))
    listen(node, "focus", () => highlight(i))
    listen(node, "blur", () => highlight(selected))
    listen(node, "click", pick)
    if (node instanceof HTMLButtonElement) return
    listen(node, "keydown", (event) => {
      if (event instanceof KeyboardEvent && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault()
        pick()
      }
    })
  })
  if (clear)
    listen(clear, "click", () => {
      const previous = nodes[selected]
      select(-1)
      previous?.focus()
    })
}
