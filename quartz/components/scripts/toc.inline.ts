function setupToc() {
  const toc = document.querySelector(".toc:has(.toc-content)")
  if (!toc) return

  const toggleBranch = (event: Event) => {
    if (!(event.target instanceof Element)) return
    const button = event.target.closest<HTMLButtonElement>(".toc-toggle")
    if (!button) return
    const branch = document.getElementById(button.getAttribute("aria-controls") ?? "")
    if (!branch) return
    branch.hidden = !branch.hidden
    button.setAttribute("aria-expanded", String(!branch.hidden))
  }
  toc.addEventListener("click", toggleBranch)
  window.addCleanup(() => toc.removeEventListener("click", toggleBranch))

  const targets = Array.from(toc.querySelectorAll<HTMLAnchorElement>("a[data-for]"))
    .map((link) => ({ link, heading: document.getElementById(link.dataset.for ?? "") }))
    .filter(
      (entry): entry is { link: HTMLAnchorElement; heading: HTMLElement } => entry.heading !== null,
    )
  if (targets.length === 0) return

  const isPrompts = toc.classList.contains("tips-toc")
  let frame = 0
  const update = () => {
    frame = 0
    // Prompt anchors land at 80px, plus 4rem of scroll padding on mobile.
    const threshold = isPrompts ? 160 : 64 + window.innerHeight * 0.2
    let active: (typeof targets)[number] | undefined
    for (const entry of targets) {
      if (!entry.heading.getClientRects().length) continue
      if (!active || entry.heading.getBoundingClientRect().top <= threshold) active = entry
      else break
    }
    // Short final sections can share the same scroll position.
    if (
      isPrompts &&
      window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1
    ) {
      active =
        targets.find(
          ({ link, heading }) =>
            link.hash === location.hash && heading.getBoundingClientRect().top >= 64,
        ) ?? targets.at(-1)
    }
    for (const entry of targets) {
      const on = entry === active
      entry.link.classList.toggle("on", on)
      if (on) entry.link.setAttribute("aria-current", "location")
      else entry.link.removeAttribute("aria-current")
    }
  }
  const queueUpdate = () => {
    if (!frame) frame = requestAnimationFrame(update)
  }

  update()
  window.addEventListener("scroll", queueUpdate, { passive: true })
  if (isPrompts) toc.addEventListener("click", queueUpdate)
  document.addEventListener("toggle", queueUpdate, true)
  window.addCleanup(() => {
    window.removeEventListener("scroll", queueUpdate)
    if (isPrompts) toc.removeEventListener("click", queueUpdate)
    document.removeEventListener("toggle", queueUpdate, true)
    if (frame) cancelAnimationFrame(frame)
  })
}

document.addEventListener("nav", setupToc)

export default ""
