// Display labels only; body classification is owned by content/_tools/wiki_engine.py.
export const BODY_FORMAT_LABELS = {
  "general-v2": "general-v2 논문 노트",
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
