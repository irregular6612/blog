// Body-shape audit, not a source/quality certification. Mirrors the private Wiki
// inventory's general-v1 headings (paper-driller, 2026-09-23).
export const BODY_FORMAT_LABELS = {
  "v3-structure": "v3 본문 구조 확인",
  "v3-review": "v3 본문 보완 필요",
  "v3-shape": "v3 유사 구조 · 생성 표시 없음",
  "legacy-v2": "구형 v2 구조",
  "legacy-deep": "구형 상세 요약 구조",
  "unknown-template": "미등록 템플릿 · 수동 확인",
  other: "기타 형식 · 수동/미확인 포함",
} as const
export type BodyFormat = keyof typeof BODY_FORMAT_LABELS
export type PaperManagement = "driller" | "unconfirmed"

const generalH2 = [
  "개요",
  "배경과 문제",
  "지표",
  "방법과 벤치마크 구성",
  "주요 결과",
  "Take-home",
  "본문 도표",
]
const v2H2 = [
  "읽기 판단",
  "핵심 아이디어",
  "무엇을 했나",
  "핵심 근거",
  "어디까지 믿을까",
  "원문 읽기 지도",
]

function withoutFences(body: string): string {
  let fence = ""
  return body
    .split(/\r?\n/)
    .map((line) => {
      const match = line.match(/^\s{0,3}(`{3,}|~{3,})(.*)$/)
      if (fence) {
        if (
          match &&
          match[1][0] === fence[0] &&
          match[1].length >= fence.length &&
          !match[2].trim()
        )
          fence = ""
        return ""
      }
      if (match) {
        fence = match[1]
        return ""
      }
      return line
    })
    .join("\n")
}

export function normalizeReadDepth(raw: unknown): string {
  const values = [
    ...new Set(
      (Array.isArray(raw) ? raw : [raw])
        .filter((v) => v != null)
        .map((v) => String(v).trim())
        .filter(Boolean),
    ),
  ]
  return values.length === 0
    ? "미지정"
    : values.length === 1
      ? values[0]
      : `복수: ${values.join(" / ")}`
}

export function auditPaperBody(body: string): {
  format: BodyFormat
  management: PaperManagement
  reasons: string[]
  meta: Record<string, string>
} {
  const text = withoutFences(body.replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, ""))
  const blocks = [...text.matchAll(/<!-- BEGIN DRILLER:meta\s*\n([\s\S]*?)\nEND DRILLER:meta -->/g)]
  const meta: Record<string, string> = {}
  if (blocks.length === 1) {
    for (const line of blocks[0][1].split("\n")) {
      const colon = line.indexOf(":")
      if (colon >= 0)
        meta[line.slice(0, colon).trim()] = line
          .slice(colon + 1)
          .trim()
          .replace(/^["']|["']$/g, "")
    }
  }
  const management =
    Object.keys(meta).length || /<!-- BEGIN (?:DRILLER:meta|AUTO:body)\b/.test(text)
      ? "driller"
      : "unconfirmed"
  const reasons: string[] = []
  const declaredV3 = meta["template-version"] === "paper-note-v3"
  if (declaredV3 && meta["template-id"] !== "general-v1") {
    return {
      format: "unknown-template",
      management,
      reasons: ["등록된 general-v1 이외 템플릿: 자동 판정하지 않음"],
      meta,
    }
  }
  let scoped = text
  if (declaredV3) {
    const begin = "<!-- BEGIN AUTO:body template-id=general-v1 -->"
    const end = "<!-- END AUTO:body -->"
    const count = (marker: string) => text.split(marker).length - 1
    if (count(begin) === 1 && count(end) === 1 && text.indexOf(begin) < text.indexOf(end)) {
      scoped = text.split(begin)[1].split(end)[0]
    } else reasons.push("AUTO:body 경계 누락/중복/순서 오류")
    const userBegin = "<!-- BEGIN USER:notes -->"
    const userEnd = "<!-- END USER:notes -->"
    if (
      !(
        count(userBegin) === 1 &&
        count(userEnd) === 1 &&
        text.indexOf(userBegin) < text.indexOf(userEnd) &&
        text.includes(end) &&
        text.indexOf(end) < text.indexOf(userBegin)
      )
    ) {
      reasons.push("USER:notes 보호 경계 누락/중복/순서 오류")
    }
  }
  scoped = scoped.replace(/<!--[\s\S]*?-->/g, "")
  const headings = [...scoped.matchAll(/^## (.+?)\s*$/gm)]
  const titles = headings.map((h) => h[1])
  const sections = new Map(
    headings.map((h, i) => [
      h[1],
      scoped.slice(h.index! + h[0].length, headings[i + 1]?.index ?? scoped.length).trim(),
    ]),
  )
  let format: BodyFormat = "other"
  if (declaredV3 || generalH2.filter((h) => titles.includes(h)).length >= 4) {
    for (const h of generalH2) {
      if (!titles.includes(h)) reasons.push(`절 누락: ${h}`)
      else if (
        !sections
          .get(h)
          ?.replace(/^#{1,6} .*$/gm, "")
          .trim()
      )
        reasons.push(`빈 절: ${h}`)
      else if (titles.filter((t) => t === h).length !== 1) reasons.push(`중복 절: ${h}`)
    }
    if (JSON.stringify(titles.filter((h) => generalH2.includes(h))) !== JSON.stringify(generalH2))
      reasons.push("필수 절 순서 불일치")
    if (meta["summary-mode"] === "deep" && !sections.get("상세 독해 노트"))
      reasons.push("deep 상세 독해 노트 누락/빈 절")
    format = declaredV3 ? (reasons.length ? "v3-review" : "v3-structure") : "v3-shape"
  } else if (v2H2.every((h) => titles.includes(h))) format = "legacy-v2"
  else if (titles.includes("섹션별 요약") || titles.includes("흐름 따라 읽기"))
    format = "legacy-deep"
  else reasons.push("현행/구형 템플릿 구조를 확인하지 못함 · 작성자 판정 아님")
  return { format, management, reasons, meta }
}
