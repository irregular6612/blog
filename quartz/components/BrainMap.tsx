import { T } from "./LangText"
import type { BrainGraph } from "../util/brainMap"
import { resolveRelative, type FullSlug } from "../util/path"

export function BrainInterestMap({ graph, slug }: { graph?: BrainGraph; slug: FullSlug }) {
  if (!graph?.nodes.length) return null
  const { groups, nodes, edges } = graph
  return (
    <div class="brain-map">
      <div class="brain-legend">
        <span>
          <i class="concept" />
          <T ko="개념 노트" en="Concept note" />
        </span>
        <span>
          <i class="paper" />
          <T ko="논문 노트" en="Paper note" />
        </span>
        <span>
          <i class="keyword" />
          <T ko="논문 키워드" en="Paper keyword" />
        </span>
        {nodes.some((node) => node.kind === "mixed") && (
          <span>
            <i class="mixed" />
            <T ko="개념과 논문" en="Concept & papers" />
          </span>
        )}
      </div>

      <div
        class="brain-plot"
        data-keyword-graph
        role="group"
        aria-label="관심 지도 그래프 / Interest graph"
      >
        <svg class="brain-edges" aria-hidden="true">
          <defs>
            {groups.map(({ id }) => (
              <radialGradient key={id} id={`brain-wash-${id}`}>
                <stop offset="0" class="brain-wash-color" data-group={id} />
                <stop offset="100%" class="brain-wash-color" data-group={id} stop-opacity={0} />
              </radialGradient>
            ))}
          </defs>
          {groups.map(({ id }) => (
            <ellipse key={id} data-brain-wash={id} fill={`url(#brain-wash-${id})`} />
          ))}
          {edges.map(({ s, t, w, direct }) => (
            <line
              key={`${s}:${t}`}
              class={`${nodes[s].group !== nodes[t].group ? "cross" : ""}${direct ? "" : " topic-link"}`}
              data-s={s}
              data-t={t}
              stroke-width={Math.min(0.65 + 0.2 * Math.sqrt(w), 1.7)}
            />
          ))}
        </svg>
        {groups.map(({ id, ko, en }) => (
          <span class="brain-group" key={id} data-brain-group={id} data-group={id}>
            <T ko={ko} en={en} />
          </span>
        ))}
        {nodes.map((node, i) => (
          <button
            key={node.id}
            type="button"
            class={`node ${node.kind}`}
            data-i={i}
            data-id={node.id}
            data-group={node.group}
            aria-pressed="false"
            aria-label={node.label}
            title={node.label}
          >
            <i aria-hidden="true" />
            <span aria-hidden="true">{node.label}</span>
          </button>
        ))}
        <div class="brain-controls">
          <button type="button" data-zoom="out" aria-label="축소 / Zoom out">
            −
          </button>
          <button type="button" data-zoom="reset" aria-label="전체 보기 / Fit graph">
            ↺
          </button>
          <button type="button" data-zoom="in" aria-label="확대 / Zoom in">
            +
          </button>
        </div>
      </div>

      <div class="brain-selection" aria-live="polite">
        {nodes.map((node) => {
          const papers =
            node.kind === "keyword" || node.kind === "mixed"
              ? node.notes.length - (node.kind === "mixed" ? 1 : 0)
              : 0
          return (
            <div key={node.id} data-brain-note={node.id} hidden>
              <strong>{node.label}</strong>
              {papers > 0 && (
                <small>
                  {" "}
                  <T ko={`논문 ${papers}편`} en={`${papers} papers`} />
                </small>
              )}
              <ul>
                {node.notes.slice(0, 4).map((note) => (
                  <li key={note.slug}>
                    <a href={resolveRelative(slug, note.slug)}>{note.title}</a>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
    </div>
  )
}
