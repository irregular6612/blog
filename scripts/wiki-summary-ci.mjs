#!/usr/bin/env node
import fs from "node:fs"
import { pathToFileURL } from "node:url"

const FORBIDDEN_KEYS = new Set(["queues", "path", "detail"])

function assertNoPrivateKeys(value) {
  if (Array.isArray(value)) {
    for (const item of value) assertNoPrivateKeys(item)
    return
  }
  if (value === null || typeof value !== "object") return

  for (const [key, child] of Object.entries(value)) {
    if (FORBIDDEN_KEYS.has(key)) {
      throw new Error(`Public Wiki summary contains forbidden key: ${key}`)
    }
    assertNoPrivateKeys(child)
  }
}

export function stampWikiSummary(summary, revision) {
  if (summary?.schema_version !== "wiki-public-v1") {
    throw new Error("Wiki summary must use schema_version wiki-public-v1")
  }
  if (typeof revision !== "string" || revision.trim() === "") {
    throw new Error("A non-empty content revision is required")
  }
  assertNoPrivateKeys(summary)
  return { ...structuredClone(summary), source_revision: revision.trim() }
}

function main(argv = process.argv.slice(2)) {
  const [summaryPath, revision] = argv
  if (!summaryPath || !revision) {
    throw new Error(
      "Usage: node scripts/wiki-summary-ci.mjs <wiki-summary.json> <content-revision>",
    )
  }

  const summary = JSON.parse(fs.readFileSync(summaryPath, "utf8"))
  const stamped = stampWikiSummary(summary, revision)
  fs.writeFileSync(summaryPath, `${JSON.stringify(stamped, null, 2)}\n`, "utf8")
  console.log(`Validated Wiki summary and stamped source revision ${revision}`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main()
}
