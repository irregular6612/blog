import type { Element, Root } from "hast"
import { toText } from "hast-util-to-text"

export function foldNoteSections(tree: Root, promotedTitleId?: string): Root {
  const children: Root["children"] = []
  const sections: { level: number; element: Element }[] = []

  for (const block of tree.children) {
    if (block.type === "doctype") {
      children.push(block)
      continue
    }
    const heading =
      block.type === "element" &&
      Array.isArray(block.properties.className) &&
      block.properties.className.some((name) => /^el-h[1-6]$/.test(String(name)))
        ? block.children.find(
            (child): child is Element => child.type === "element" && /^h[1-6]$/.test(child.tagName),
          )
        : block
    const level =
      heading?.type === "element" && /^h[1-6]$/.test(heading.tagName)
        ? Number(heading.tagName[1])
        : 0

    if (level) {
      while (sections.length && sections[sections.length - 1].level >= level) sections.pop()
    }
    const parent = sections[sections.length - 1]?.element.children ?? children

    if (
      level === 1 &&
      heading?.type === "element" &&
      promotedTitleId !== undefined &&
      (heading.properties.id ?? "") === promotedTitleId
    )
      continue

    if (level < 2 || heading?.type !== "element") {
      parent.push(block)
      continue
    }

    const title: Element = {
      ...heading,
      children: heading.children.filter((child) => {
        if (child.type !== "element") return true
        const classes = child.properties.className
        return !Array.isArray(classes) || !classes.includes("heading-collapse-indicator")
      }),
    }
    const element: Element = {
      type: "element",
      tagName: "details",
      properties: {
        className: ["note-section"],
        open: !/^(?:figure|fig\.?|그림)\s*\d/iu.test(toText(title).trim()),
      },
      children: [{ type: "element", tagName: "summary", properties: {}, children: [title] }],
    }
    parent.push(element)
    sections.push({ level, element })
  }

  return { ...tree, children }
}
