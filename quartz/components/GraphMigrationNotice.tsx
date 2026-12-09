import { T } from "./LangText"

export function GraphMigrationNotice() {
  return (
    <p class="graph-migration">
      <span aria-hidden="true">🔴</span>{" "}
      <T ko="위키 그래프 이전 작업 중" en="Wiki graph migration in progress" />
    </p>
  )
}
