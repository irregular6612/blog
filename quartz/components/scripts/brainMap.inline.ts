import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from "d3-force"
import { setupKeywordGraph } from "./keywordGraph"

type Point = { x: number; y: number }
type Note = Point &
  SimulationNodeDatum & {
    button: HTMLButtonElement
    group: string
    radius: number
  }
type Link = SimulationLinkDatum<Note> & {
  source: Note
  target: Note
  line: SVGLineElement
  weight: number
}

const groupPositions: Record<string, Point> = {
  ai: { x: -1.02, y: -0.32 },
  psychology: { x: 0.88, y: -0.42 },
  mathematics: { x: 0.87, y: 0.49 },
  "information-theory": { x: -0.02, y: 0.38 },
  statistics: { x: -0.96, y: 0.55 },
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max))

function setupBrainPlot(root: HTMLElement) {
  const plot = root.querySelector<HTMLElement>(".brain-plot")
  if (!plot) return
  const details = root.querySelectorAll<HTMLElement>("[data-brain-note]")
  const notes: Note[] = [...plot.querySelectorAll<HTMLButtonElement>("button.node")].map(
    (button) => ({
      button,
      group: button.dataset.group ?? "",
      radius: 3,
      x: 0,
      y: 0,
    }),
  )
  if (!notes.length) return
  const links: Link[] = [...plot.querySelectorAll<SVGLineElement>("line")].map((line) => ({
    source: notes[Number(line.dataset.s)],
    target: notes[Number(line.dataset.t)],
    line,
    weight: line.classList.contains("topic-link") ? 0.48 : 1,
  }))
  const groups = [...plot.querySelectorAll<HTMLElement>("[data-brain-group]")].map((label) => {
    const id = label.dataset.brainGroup
    return {
      label,
      wash: plot.querySelector<SVGEllipseElement>(`[data-brain-wash="${id}"]`),
      notes: notes.filter((note) => note.group === id),
      center: { x: 0, y: 0 },
      landmarks: [] as Note[],
    }
  })
  const centers = new Map(groups.map(({ label, center }) => [label.dataset.brainGroup, center]))
  const linksPerNote = new Map(notes.map((note) => [note, 0]))
  for (const { source, target } of links) {
    linksPerNote.set(source, (linksPerNote.get(source) ?? 0) + 1)
    linksPerNote.set(target, (linksPerNote.get(target) ?? 0) + 1)
  }
  for (const note of notes) {
    note.radius = 2.5 + Math.min(2.8, Math.sqrt(linksPerNote.get(note) ?? 0) * 0.56)
    note.button.style.setProperty("--dot", `${note.radius * 2}px`)
  }
  for (const group of groups) {
    const ranked = group.notes
      .filter((note) => !note.button.classList.contains("paper"))
      .sort((a, b) => (linksPerNote.get(b) ?? 0) - (linksPerNote.get(a) ?? 0))
    group.landmarks = ranked.slice(0, 2)
    for (const note of group.landmarks) note.button.classList.add("landmark")
  }

  let width = 0
  let height = 0
  let zoom = 1
  let offset: Point = { x: 0, y: 0 }
  let fitZoom = 1
  let fitOffset: Point = { x: 0, y: 0 }
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  const targetX = (note: Note) => centers.get(note.group)?.x ?? width / 2
  const targetY = (note: Note) => centers.get(note.group)?.y ?? height / 2
  const xForce = forceX<Note>(targetX).strength(0.13)
  const yForce = forceY<Note>(targetY).strength(0.13)

  const simulation = forceSimulation<Note>(notes)
    .force("charge", forceManyBody<Note>().strength(-20).distanceMax(150))
    .force(
      "collision",
      forceCollide<Note>((note) => note.radius + 4.2),
    )
    .force("x", xForce)
    .force("y", yForce)
    .force(
      "links",
      forceLink<Note, Link>(links)
        .distance(({ source, target }) => (source.group === target.group ? 24 : 145))
        .strength(
          ({ source, target, weight }) => weight * (source.group === target.group ? 0.39 : 0.014),
        ),
    )
    .velocityDecay(0.42)
    .stop()
    .on("tick", paint)

  function view(point: Point): Point {
    return { x: point.x * zoom + offset.x, y: point.y * zoom + offset.y }
  }

  function place(element: HTMLElement, { x, y }: Point) {
    element.style.setProperty("--x", `${x}px`)
    element.style.setProperty("--y", `${y}px`)
  }

  function paint() {
    for (const note of notes) place(note.button, view(note))
    for (const { source, target, line } of links) {
      const { x: x1, y: y1 } = view(source)
      const { x: x2, y: y2 } = view(target)
      line.setAttribute("x1", String(x1))
      line.setAttribute("y1", String(y1))
      line.setAttribute("x2", String(x2))
      line.setAttribute("y2", String(y2))
    }
    for (const group of groups) {
      const members = group.notes.map(view)
      const minX = Math.min(...members.map(({ x }) => x))
      const maxX = Math.max(...members.map(({ x }) => x))
      const minY = Math.min(...members.map(({ y }) => y))
      const maxY = Math.max(...members.map(({ y }) => y))
      const cx = (minX + maxX) / 2
      const cy = (minY + maxY) / 2
      group.wash?.setAttribute("cx", String(cx))
      group.wash?.setAttribute("cy", String(cy))
      group.wash?.setAttribute("rx", String((maxX - minX) / 2 + 26))
      group.wash?.setAttribute("ry", String((maxY - minY) / 2 + 26))
      place(group.label, { x: cx, y: minY - 21 })
      const [first, second] = group.landmarks
      if (second) {
        const close =
          Math.abs(first.x - second.x) * zoom < 130 && Math.abs(first.y - second.y) * zoom < 30
        second.button.classList.toggle("crowded-label", close)
      }
    }
  }

  const resize = new ResizeObserver(([{ contentRect }]) => {
    if (!contentRect.width || !contentRect.height) return
    width = contentRect.width
    height = contentRect.height
    const spread = 12.7 * Math.sqrt(notes.length)
    groups.forEach(({ center, label, notes: cluster }, i) => {
      const position = groupPositions[label.dataset.brainGroup ?? ""]
      center.x = (position?.x ?? 0) * spread
      center.y = (position?.y ?? 0) * spread
      cluster.forEach((node, j) => {
        const seedAngle = j * 2.39996 + i
        const radius = Math.sqrt(j + 1) * 9
        node.x = center.x + Math.cos(seedAngle) * radius
        node.y = center.y + Math.sin(seedAngle) * radius
        node.vx = node.vy = 0
      })
    })
    xForce.x(targetX)
    yForce.y(targetY)
    simulation.alphaTarget(0).alpha(1).stop().tick(265)
    const minX = Math.min(...notes.map(({ x }) => x))
    const maxX = Math.max(...notes.map(({ x }) => x))
    const minY = Math.min(...notes.map(({ y }) => y))
    const maxY = Math.max(...notes.map(({ y }) => y))
    fitZoom = Math.min(width / (maxX - minX + 95), height / (maxY - minY + 100))
    fitOffset = {
      x: width / 2 - ((maxX + minX) / 2) * fitZoom,
      y: height / 2 - ((maxY + minY) / 2) * fitZoom,
    }
    resetView()
    plot.dataset.ready = ""
  })
  resize.observe(plot)
  window.addCleanup(() => {
    resize.disconnect()
    simulation.stop()
  })

  function resetView() {
    zoom = fitZoom
    offset = fitOffset
    paint()
  }

  function zoomAt(factor: number, center: Point) {
    const next = clamp(zoom * factor, fitZoom * 0.75, fitZoom * 4.5)
    const scale = next / zoom
    offset = {
      x: center.x - (center.x - offset.x) * scale,
      y: center.y - (center.y - offset.y) * scale,
    }
    zoom = next
    paint()
  }

  function listen<K extends keyof HTMLElementEventMap>(
    element: HTMLElement,
    type: K,
    listener: (event: HTMLElementEventMap[K]) => void,
    options?: AddEventListenerOptions,
  ) {
    element.addEventListener(type, listener, options)
    window.addCleanup(() => element.removeEventListener(type, listener, options))
  }

  for (const button of plot.querySelectorAll<HTMLButtonElement>("[data-zoom]")) {
    listen(button, "click", () => {
      if (button.dataset.zoom === "reset") {
        resetView()
      } else {
        zoomAt(button.dataset.zoom === "in" ? 1.25 : 0.8, { x: width / 2, y: height / 2 })
      }
    })
  }

  listen(
    plot,
    "wheel",
    (event) => {
      if (!event.ctrlKey && !event.metaKey) return
      event.preventDefault()
      const bounds = plot.getBoundingClientRect()
      zoomAt(Math.exp(-event.deltaY * 0.003), {
        x: event.clientX - bounds.left,
        y: event.clientY - bounds.top,
      })
    },
    { passive: false },
  )

  let drag: { id: number; start: Point; from: Point; note?: Note; moved: boolean } | undefined
  let suppressClick = false
  listen(plot, "pointerdown", (event) => {
    if (event.button !== 0 || !event.isPrimary || drag) return
    if (!(event.target instanceof Element) || event.target.closest(".brain-controls")) return
    suppressClick = false
    const button = event.target.closest("button[data-i]")
    const note = button instanceof HTMLButtonElement ? notes[Number(button.dataset.i)] : undefined
    drag = {
      id: event.pointerId,
      start: { x: event.clientX, y: event.clientY },
      from: note ? { x: note.x, y: note.y } : { ...offset },
      note,
      moved: false,
    }
  })
  listen(plot, "pointermove", (event) => {
    if (!drag || drag.id !== event.pointerId) return
    const dx = event.clientX - drag.start.x
    const dy = event.clientY - drag.start.y
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < 5) return
      drag.moved = true
      plot.setPointerCapture(event.pointerId)
      plot.dataset.dragging = ""
    }
    if (drag.note) {
      drag.note.x = drag.note.fx = drag.from.x + dx / zoom
      drag.note.y = drag.note.fy = drag.from.y + dy / zoom
      if (reducedMotion) simulation.tick(1)
      else simulation.alphaTarget(0.2).restart()
    } else {
      offset = { x: drag.from.x + dx, y: drag.from.y + dy }
    }
    paint()
  })
  const finish = (event: PointerEvent) => {
    if (!drag || drag.id !== event.pointerId) return
    if (drag.note && drag.moved) {
      drag.note.fx = drag.note.fy = null
      simulation.stop().alphaTarget(0).tick(60)
      paint()
    }
    suppressClick = drag.moved
    drag = undefined
    delete plot.dataset.dragging
  }
  listen(plot, "pointerup", finish)
  listen(plot, "pointercancel", finish)
  listen(plot, "pointerleave", (event) => {
    if (!drag?.moved) finish(event)
  })
  listen(
    plot,
    "click",
    (event) => {
      if (suppressClick && event.detail > 0) {
        event.stopImmediatePropagation()
        suppressClick = false
      }
    },
    { capture: true },
  )

  setupKeywordGraph(root, (selected) => {
    for (const detail of details) detail.hidden = detail.dataset.brainNote !== selected
  })
}

document.addEventListener("nav", () => {
  const root = document.querySelector<HTMLElement>(".brain-map")
  if (root) setupBrainPlot(root)
})

export default ""
