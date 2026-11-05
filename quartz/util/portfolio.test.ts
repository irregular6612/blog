import test, { describe } from "node:test"
import assert from "node:assert/strict"
import fs from "fs"
import os from "os"
import path from "path"
import {
  loadPortfolio,
  selectedPublications,
  labBadgeClass,
  projectsByYear,
  localizedPair,
  splitSentences,
  markPhrase,
  ledeLines,
  newsDate,
} from "./portfolio"
import type { Publication, Project } from "./portfolio"

function fixtureDir(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "portfolio-"))
  for (const [name, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(dir, name), content)
  }
  return dir
}

const MIN_PROFILE = `name: Juhyeon Park
role: Undergraduate Researcher
affiliation:
  institution: { name: GIST }
bio: hello
interests: [AI]
contacts: []
`

describe("loadPortfolio", () => {
  test("loads profile and defaults missing files", () => {
    const dir = fixtureDir({ "profile.yaml": MIN_PROFILE })
    const data = loadPortfolio(dir)
    assert.equal(data.profile.name, "Juhyeon Park")
    assert.deepEqual(data.news, [])
    assert.deepEqual(data.publications, [])
    assert.deepEqual(data.projects, [])
    assert.deepEqual(data.cv, { education: [], experience: [] })
  })

  test("throws when profile.yaml is missing", () => {
    const dir = fixtureDir({})
    assert.throws(() => loadPortfolio(dir), /profile not found/)
  })

  test("parses a projects list", () => {
    const dir = fixtureDir({
      "profile.yaml": MIN_PROFILE,
      "projects.yaml": `- { name: KE Corpus, lab: LCBL }\n- { name: AgentnessArena, lab: DS Lab }\n`,
    })
    const data = loadPortfolio(dir)
    assert.equal(data.projects.length, 2)
    assert.equal(data.projects[0].name, "KE Corpus")
    assert.equal(data.projects[1].lab, "DS Lab")
  })
})

describe("selectedPublications", () => {
  const pubs: Publication[] = [
    { year: 2024, title: "A", authors: "x", venue: "v" },
    { year: 2026, title: "B", authors: "x", venue: "v", selected: true },
    { year: 2025, title: "C", authors: "x", venue: "v", selected: true },
  ]
  test("prefers selected, sorted by year desc", () => {
    assert.deepEqual(
      selectedPublications(pubs).map((p) => p.title),
      ["B", "C"],
    )
  })
  test("falls back to all when none selected, sorted by year desc", () => {
    const none = pubs.map((p) => ({ ...p, selected: false }))
    assert.deepEqual(
      selectedPublications(none).map((p) => p.title),
      ["B", "C", "A"],
    )
  })
})

describe("labBadgeClass", () => {
  test("maps known labs", () => {
    assert.equal(labBadgeClass("LCBL"), "lab-lcbl")
    assert.equal(labBadgeClass("DS Lab"), "lab-ds")
  })
  test("unknown lab gets neutral badge", () => {
    assert.equal(labBadgeClass("Other Lab"), "lab-other")
  })
})

describe("projectsByYear", () => {
  const projects: Project[] = [
    { name: "A", lab: "LCBL", year: 2025 },
    { name: "B", lab: "DS Lab", year: 2026 },
    { name: "C", lab: "LCBL", year: 2025 },
  ]
  test("groups by year, newest first, preserving order within a year", () => {
    const groups = projectsByYear(projects)
    assert.deepEqual(
      groups.map((g) => g.year),
      [2026, 2025],
    )
    assert.deepEqual(
      groups[1].items.map((p) => p.name),
      ["A", "C"],
    )
  })
  test("projects without a year fall into the 0 bucket shown last", () => {
    const groups = projectsByYear([{ name: "X", lab: "DS Lab" }, ...projects])
    assert.equal(groups[groups.length - 1].year, 0)
  })
})

describe("localizedPair", () => {
  test("wraps a plain string as identical en/ko", () => {
    assert.deepEqual(localizedPair("hello"), { en: "hello", ko: "hello" })
  })
  test("passes an { en, ko } object through unchanged", () => {
    assert.deepEqual(localizedPair({ en: "Researcher", ko: "연구생" }), {
      en: "Researcher",
      ko: "연구생",
    })
  })
})

describe("splitSentences", () => {
  test("splits at sentence ends and keeps the punctuation", () => {
    assert.deepEqual(splitSentences("I want to build AI. So I keep asking! Why?"), [
      "I want to build AI.",
      "So I keep asking!",
      "Why?",
    ])
  })
  test("splits Korean sentences and trims folded whitespace", () => {
    assert.deepEqual(splitSentences("  저는 AI를 만들고 싶습니다.\n그래서 고민합니다.  "), [
      "저는 AI를 만들고 싶습니다.",
      "그래서 고민합니다.",
    ])
  })
  test("keeps a closing quote with its sentence", () => {
    assert.deepEqual(splitSentences('He asked "why?" Then left.'), [
      'He asked "why?"',
      "Then left.",
    ])
  })
  test("does not split on punctuation without trailing whitespace", () => {
    assert.deepEqual(splitSentences("Version 4.2 is out"), ["Version 4.2 is out"])
  })
  test("drops empty input", () => {
    assert.deepEqual(splitSentences("   "), [])
  })
})

describe("markPhrase", () => {
  test("splits around the first occurrence", () => {
    assert.deepEqual(markPhrase("무엇이 우리를 사람으로 만드는가?", "사람으로"), {
      before: "무엇이 우리를 ",
      mark: "사람으로",
      after: " 만드는가?",
    })
  })
  test("works at the end of the text", () => {
    assert.deepEqual(markPhrase("Jini Tae, Juhyeon Park", "Juhyeon Park"), {
      before: "Jini Tae, ",
      mark: "Juhyeon Park",
      after: "",
    })
  })
  test("returns null when the phrase is missing or empty", () => {
    assert.equal(markPhrase("What makes us human?", "robot"), null)
    assert.equal(markPhrase("What makes us human?", ""), null)
  })
})

describe("ledeLines", () => {
  test("drops the quoted question and splits the rest into lines", () => {
    const bio =
      'I want to build human-like AI. So I keep pondering one question: "What makes us\nhuman?"\n'
    assert.deepEqual(ledeLines(bio, "What makes us human?"), [
      "I want to build human-like AI.",
      "So I keep pondering one question:",
    ])
  })
  test("drops a question that stands as its own sentence", () => {
    const bio =
      '저는 AI를 만들고 싶습니다. 그래서 계속 고민합니다. "무엇이 우리를\n사람으로 만드는가?"'
    assert.deepEqual(ledeLines(bio, "무엇이 우리를 사람으로 만드는가?"), [
      "저는 AI를 만들고 싶습니다.",
      "그래서 계속 고민합니다.",
    ])
  })
  test("without a question it only splits", () => {
    assert.deepEqual(ledeLines("One. Two."), ["One.", "Two."])
  })
})

describe("newsDate", () => {
  test("year-month gives an English month name and a numeric Korean date", () => {
    assert.deepEqual(newsDate("2026-01"), { en: "Jan 2026", ko: "2026.01" })
    assert.deepEqual(newsDate("2025-12"), { en: "Dec 2025", ko: "2025.12" })
  })

  test("a bare year stays as the year in both languages", () => {
    assert.deepEqual(newsDate(2021), { en: "2021", ko: "2021" })
  })
})
