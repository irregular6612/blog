import { GRAPH_HEIGHT, GRAPH_WIDTH, HOT_COUNT, labelInside } from "../util/keywordGraph"
import type { KeywordGraph } from "../util/keywordGraph"

function Graph({ graph }: { graph: KeywordGraph }) {
  const top = graph.nodes
    .slice(0, 6)
    .map((node) => `${node.id} ${node.count}`)
    .join(", ")
  return (
    <svg
      id="wk-graph"
      viewBox={`0 0 ${GRAPH_WIDTH} ${GRAPH_HEIGHT}`}
      role="group"
      aria-label={`논문 키워드 공출현 그래프. 가장 큰 키워드는 ${top}`}
    >
      {graph.edges.map((edge) => {
        const a = graph.nodes[edge.s]
        const b = graph.nodes[edge.t]
        return (
          <line
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke-width={Math.min(1 + edge.w * 0.6, 6)}
            data-s={edge.s}
            data-t={edge.t}
          ></line>
        )
      })}
      {graph.nodes.map((node, i) => {
        const inside = labelInside(node)
        return (
          <g
            class={node.count >= HOT_COUNT ? "node hot" : "node"}
            transform={`translate(${node.x},${node.y})`}
            data-i={i}
            data-id={node.id}
            tabindex={0}
            role="button"
            aria-pressed="false"
            aria-label={`${node.id}, 논문 ${node.count}편`}
          >
            <circle r={node.r}></circle>
            {inside ? (
              <text class="in" text-anchor="middle" y={4}>
                {node.id}
              </text>
            ) : (
              <text text-anchor="middle" y={Math.round((node.r + 13) * 10) / 10}>
                {node.id}
              </text>
            )}
            <title>{`${node.id}, 논문 ${node.count}편`}</title>
          </g>
        )
      })}
    </svg>
  )
}

export function KeywordGraphCard({ graph }: { graph: KeywordGraph }) {
  if (graph.nodes.length === 0) return null
  return (
    <section class="card graphbox" id="wk-graphbox" aria-labelledby="wk-graph-title">
      <div class="gh">
        <div>
          <h2 id="wk-graph-title">관심 지도</h2>
          <p class="sub">
            논문 노트의 Topic 키워드를 같은 논문에 함께 쓰인 횟수로 이었습니다. 원이 클수록 그
            키워드가 붙은 논문이 많고, 원을 누르면 아래 표가 그 키워드로 걸러집니다.
          </p>
        </div>
        <div class="gl">
          <span>
            <i class="hot"></i>논문 {HOT_COUNT}편 이상
          </span>
          <span>
            <i></i>그 외 키워드
          </span>
          <span id="wk-gsel" hidden>
            선택: <b></b>{" "}
            <button type="button" class="clear" id="wk-gclear">
              해제
            </button>
          </span>
        </div>
      </div>
      <Graph graph={graph} />
    </section>
  )
}
