const observer = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    const slug = entry.target.id
    const tocEntryElements = document.querySelectorAll(`a[data-for="${slug}"]`)
    const windowHeight = entry.rootBounds?.height
    if (windowHeight && tocEntryElements.length > 0) {
      if (entry.boundingClientRect.y < windowHeight) {
        tocEntryElements.forEach((tocEntryElement) => tocEntryElement.classList.add("in-view"))
      } else {
        tocEntryElements.forEach((tocEntryElement) => tocEntryElement.classList.remove("in-view"))
      }
    }
  }
})

function toggleToc(this: HTMLElement) {
  this.classList.toggle("collapsed")
  this.setAttribute(
    "aria-expanded",
    this.getAttribute("aria-expanded") === "true" ? "false" : "true",
  )
  const content = this.nextElementSibling as HTMLElement | undefined
  if (!content) return
  content.classList.toggle("collapsed")
}

function setupToc() {
  for (const toc of document.getElementsByClassName("toc")) {
    const button = toc.querySelector(".toc-header")
    const content = toc.querySelector(".toc-content")
    if (!button || !content) continue
    button.addEventListener("click", toggleToc)
    window.addCleanup(() => button.removeEventListener("click", toggleToc))
  }
}

// Active section: the last heading whose top has scrolled above the sticky nav (+ a margin).
function setupActiveSection() {
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>(".toc a[data-for]"))
  if (links.length === 0) return
  const targets = links
    .map((link) => ({ link, heading: document.getElementById(link.dataset.for ?? "") }))
    .filter((t): t is { link: HTMLAnchorElement; heading: HTMLElement } => t.heading !== null)
  if (targets.length === 0) return

  let frame = 0
  const update = () => {
    frame = 0
    const threshold = 64 + window.innerHeight * 0.2
    let active = targets[0]
    for (const t of targets) {
      if (t.heading.getBoundingClientRect().top <= threshold) active = t
      else break
    }
    for (const t of targets) {
      const on = t === active
      t.link.classList.toggle("on", on)
      if (on) t.link.setAttribute("aria-current", "location")
      else t.link.removeAttribute("aria-current")
    }
  }
  const onScroll = () => {
    if (!frame) frame = requestAnimationFrame(update)
  }

  update()
  window.addEventListener("scroll", onScroll, { passive: true })
  window.addCleanup(() => {
    window.removeEventListener("scroll", onScroll)
    if (frame) cancelAnimationFrame(frame)
  })
}

document.addEventListener("nav", () => {
  setupToc()
  setupActiveSection()

  // update toc entry highlighting
  observer.disconnect()
  const headers = document.querySelectorAll("h1[id], h2[id], h3[id], h4[id], h5[id], h6[id]")
  headers.forEach((header) => observer.observe(header))
})
