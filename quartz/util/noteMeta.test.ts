import { strict as assert } from "node:assert"
import { describe, test } from "node:test"
import { fromHtml } from "hast-util-from-html"
import { findBodyTitle } from "./noteMeta"

describe("paper title promotion", () => {
  test("reads a leading h1 wrapped by the v5 Obsidian renderer", () => {
    const tree = fromHtml(
      '<div class="el-h1"><h1 id="title">Paper <em>title</em></h1></div><div class="el-p"><p>Summary</p></div>',
      { fragment: true },
    )
    assert.deepEqual(findBodyTitle(tree), { id: "title", text: "Paper title" })
  })

  test("leaves a section heading in the article when it follows prose", () => {
    const tree = fromHtml('<p>Intro</p><div class="el-h1"><h1>Section</h1></div>', {
      fragment: true,
    })
    assert.equal(findBodyTitle(tree), null)
  })

  test("promotes a repeated title after an introductory callout", () => {
    const tree = fromHtml(
      '<div class="callout">Summary</div><div class="el-h1"><h1 id="theorem">Mean Value Theorem</h1></div>',
      { fragment: true },
    )
    assert.deepEqual(findBodyTitle(tree, "Mean Value Theorem"), {
      id: "theorem",
      text: "Mean Value Theorem",
    })
    assert.equal(findBodyTitle(tree, "Another theorem"), null)
  })
})
