document.addEventListener("nav", () => {
  for (const gallery of document.querySelectorAll<HTMLElement>(".tips-slides")) {
    const track = gallery.querySelector<HTMLElement>(".tips-slide-track")!
    const slides = track.querySelectorAll("a")
    const [prev, next] = gallery.querySelectorAll("button")
    const number = gallery.querySelector<HTMLElement>(".tips-slide-number")!
    let index = -1

    function sync() {
      const position = Math.round(track.scrollLeft / track.clientWidth)
      if (index === position || !slides[position]) return
      index = position
      number.textContent = String(index + 1)
      prev.setAttribute("aria-disabled", String(index === 0))
      next.setAttribute("aria-disabled", String(index === slides.length - 1))
      slides.forEach((slide, i) => (slide.tabIndex = i === index ? 0 : -1))
    }

    function move(step: number) {
      const target = index + step
      if (!slides[target]) return
      if (track.contains(document.activeElement)) slides[target].focus({ preventScroll: true })
      track.scrollTo({ left: target * track.clientWidth })
    }

    const controller = new AbortController()
    const { signal } = controller
    track.addEventListener("scroll", sync, { signal })
    prev.addEventListener("click", () => move(-1), { signal })
    next.addEventListener("click", () => move(1), { signal })
    gallery.addEventListener(
      "keydown",
      (event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return
        event.preventDefault()
        move(event.key === "ArrowLeft" ? -1 : 1)
      },
      { signal },
    )
    sync()
    window.addCleanup(() => controller.abort())
  }
})

export default ""
