import path from "path"
import { readYaml } from "./portfolio"
import type { Localized } from "./portfolio"

// One skill bundle on /tips/skills. `slot`, `human` and `leaves` feed the
// at-a-glance comparison table; the rest fills the bundle's card.
export interface SkillPack {
  id: string
  name: string
  by: string
  url: string
  slot: Localized<string>
  human: Localized<string>
  leaves: Localized<string>
  when: Localized<string>
  use: Localized<string>
  tip?: Localized<string>
  caution?: Localized<string>
  diagram?: Localized<string>
  skills: string[]
}

export interface PromptExample {
  label: Localized<string>
  locked?: boolean
  text?: Localized<string>
  description?: Localized<string>
  slides?: { src: string; alt: string }[]
  images?: {
    src: string
    alt: string
    width: number
    height: number
    caption: Localized<string>
  }[]
  videos?: {
    src: string
    poster: string
    caption: Localized<string>
  }[]
}

export interface PromptSection {
  id: string
  title: Localized<string>
  locked?: boolean
  status?: Localized<string>
  lede: Localized<string>
  tips: (Localized<string> & { detail?: Localized<string> })[]
  prompts: PromptExample[]
  workflow?: Localized<string>[]
  links?: { label: Localized<string>; url: string }[]
}

export interface TipsData {
  lede: Localized<string>
  skills: {
    lede: Localized<string>
    packs: SkillPack[]
    combo: {
      title: Localized<string>
      body: Localized<string>[]
      link?: { label: string; url: string }
    }
  }
  prompts: {
    lede: Localized<string>
    sections: PromptSection[]
  }
}

export function loadTips(dataDir: string = path.join(process.cwd(), "data")): TipsData {
  const tips = readYaml<TipsData | null>(dataDir, "tips.yaml", null)
  if (!tips) {
    throw new Error(`Tips data not found at ${path.join(dataDir, "tips.yaml")}`)
  }
  return tips
}

// Text with inline `code` spans split out: even indexes are plain text, odd
// indexes were wrapped in backticks.
export function splitInlineCode(text: string): string[] {
  return text.split("`")
}

declare module "vfile" {
  interface DataMap {
    tipsData?: TipsData
  }
}
