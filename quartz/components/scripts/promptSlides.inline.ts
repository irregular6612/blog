document.addEventListener("nav", () => {
  for (const gallery of document.querySelectorAll<HTMLElement>(".tips-slides")) {
    const track = gallery.querySelector<HTMLElement>(".tips-slide-track")!
    const slides = track.querySelectorAll("a")
    const [prev, next] = gallery.querySelectorAll("button")
    const number = gallery.querySelector<HTMLElement>(".tips-slide-number")!
    const count = slides.length
    const middle = Math.floor(count / 2)
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)")
    let index = -1
    let first = 0

    function center(slide: HTMLElement, smooth = false) {
      track.scrollTo({
        left: slide.offsetLeft - (track.clientWidth - slide.offsetWidth) / 2,
        behavior: smooth && !reducedMotion.matches ? "smooth" : "instant",
      })
    }

    // Rotate the flex order at the ends so both neighbors stay in view.
    function arrange(active: number) {
      first = (active - middle + count) % count
      slides.forEach((slide, i) => (slide.style.order = i < first ? "1" : "0"))
      center(slides[active])
    }

    function sync() {
      const width = track.scrollWidth / count
      const position = (track.scrollLeft + track.clientWidth / 2) / width - 0.5
      const slot = Math.max(0, Math.min(count - 1, Math.round(position)))
      const active = (first + slot) % count
      const atEnd = slot === 0 || slot === count - 1
      const nearEnd = slot === 1 || slot === count - 2
      if (atEnd || (nearEnd && Math.abs(position - slot) * width < 2)) arrange(active)
      if (active === index) return
      index = active
      number.textContent = String(index + 1)
      slides.forEach((slide, i) => {
        slide.tabIndex = i === index ? 0 : -1
        if (i === index) slide.setAttribute("aria-current", "true")
        else slide.removeAttribute("aria-current")
      })
    }

    function move(step: number) {
      const target = slides[(index + step + count) % count]
      if (track.contains(document.activeElement)) target.focus({ preventScroll: true })
      center(target, true)
    }

    const controller = new AbortController()
    const { signal } = controller
    track.addEventListener("scroll", sync, { signal })
    window.addEventListener("resize", () => center(slides[index]), { signal })
    slides.forEach((slide, i) => {
      slide.addEventListener(
        "click",
        (event) => {
          if (i === index) return
          event.preventDefault()
          center(slide, true)
        },
        { signal },
      )
    })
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
    arrange(0)
    sync()
    window.addCleanup(() => controller.abort())
  }
})

export default ""
