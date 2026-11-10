// Author: Juhyeon Park
// Date: 2025-10-30
// Description: Quartz configuration file

import { QuartzConfig } from "./quartz/cfg"
import * as Plugin from "./quartz/plugins"

/**
 * Quartz 4 Configuration
 *
 * See https://quartz.jzhao.xyz/configuration for more information.
 */

const config: QuartzConfig = {
  configuration: {
    pageTitle: "Juhyeon's Blog",
    pageTitleSuffix: "",
    enableSPA: true,
    enablePopovers: true,
    analytics: {
      provider: "plausible",
    },
    locale: "ko-KR",
    baseUrl: "irregular6612.github.io/blog", // baseUrl
    ignorePatterns: ["private", "templates", ".obsidian"],
    defaultDateType: "modified",
    theme: {
      fontOrigin: "googleFonts",
      cdnCaching: true,
      typography: {
        header: { name: "Bricolage Grotesque", weights: [500, 600, 700, 800] },
        // Plex Sans KR ships no italic; request upright faces only.
        body: { name: "IBM Plex Sans KR", weights: [400, 500, 600, 700], includeItalic: false },
        code: { name: "IBM Plex Mono", weights: [400, 500] },
      },
      // Highlighter palette: same values as the --bg/--line/--mute/--fg/--ink/--pen/--tint/--mark
      // tokens in quartz/styles/custom.scss, so stock components follow the new tone.
      colors: {
        lightMode: {
          light: "#fffdf7",
          lightgray: "#ebe6d6",
          gray: "#6f7890",
          darkgray: "#303a55",
          dark: "#14213d",
          secondary: "#1f4fe0",
          tertiary: "#1f4fe0",
          highlight: "#fff6c2",
          textHighlight: "#ffe566",
        },
        darkMode: {
          light: "#12141a",
          lightgray: "#272c37",
          gray: "#8a92a3",
          darkgray: "#c8cdd6",
          dark: "#f1f2f5",
          secondary: "#96abff",
          tertiary: "#96abff",
          highlight: "#332d12",
          textHighlight: "#5a4a10",
        },
      },
    },
  },
  plugins: {
    transformers: [
      Plugin.FrontMatter(),
      Plugin.CreatedModifiedDate({
        priority: ["git", "frontmatter", "filesystem"],
      }),
      Plugin.SyntaxHighlighting({
        theme: {
          light: "github-light",
          dark: "github-dark",
        },
        keepBackground: false,
      }),
      Plugin.ObsidianFlavoredMarkdown({ enableInHtmlEmbed: false }),
      Plugin.GitHubFlavoredMarkdown(),
      Plugin.HardLineBreaks(),
      Plugin.TableOfContents(),
      Plugin.CrawlLinks({ markdownLinkResolution: "shortest" }),
      Plugin.Description(),
      Plugin.Latex({ renderEngine: "katex" }),
      Plugin.Canvas(),
      Plugin.Bases(),
    ],
    filters: [Plugin.RemoveDrafts(), Plugin.RemoveIndexPage()],
    emitters: [
      Plugin.AliasRedirects(),
      Plugin.ComponentResources(),
      Plugin.CanvasPage(),
      Plugin.BasesPage(),
      Plugin.PapersDashboard(),
      Plugin.ConceptsDashboard(),
      Plugin.WikiDashboard(),
      Plugin.ContentPage(),
      Plugin.AcademicLanding(),
      Plugin.CVPage(),
      Plugin.ProjectsPage(),
      Plugin.PublicationsPage(),
      Plugin.TalksPage(),
      Plugin.AwardsPage(),
      Plugin.TipsPage(),
      Plugin.TipsSkills(),
      Plugin.TipsPrompts(),
      Plugin.FolderPage(),
      Plugin.TagPage(),
      Plugin.ContentIndex({
        enableSiteMap: true,
        enableRSS: true,
      }),
      Plugin.Assets(),
      Plugin.Static(),
      Plugin.Favicon(),
      Plugin.NotFoundPage(),
      // Comment out CustomOgImages to speed up build time
      Plugin.CustomOgImages(),
    ],
  },
}

export default config
