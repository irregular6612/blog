function revealSection(hash: string): HTMLElement | undefined {
  if (!hash) return
  let id: string
  try {
    id = decodeURIComponent(hash.slice(1))
  } catch {
    return
  }
  const target = document.getElementById(id)
  if (!target) return
  let opened = false
  for (
    let parent = target.closest<HTMLDetailsElement>("details.note-section");
    parent;
    parent = parent.parentElement?.closest<HTMLDetailsElement>("details.note-section") ?? null
  ) {
    if (!parent.open) {
      parent.open = true
      opened = true
    }
  }
  if (opened) return target
}

function revealCurrentSection() {
  revealSection(location.hash)?.scrollIntoView()
}

document.addEventListener("nav", revealCurrentSection)
window.addEventListener("hashchange", revealCurrentSection)
document.addEventListener(
  "click",
  (event) => {
    if (!(event.target instanceof Element)) return
    const link = event.target.closest<HTMLAnchorElement>("a[href*='#']")
    if (link && link.origin === location.origin && link.pathname === location.pathname) {
      revealSection(link.hash)
    }
  },
  true,
)

export default ""
