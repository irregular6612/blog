# Juhyeon Park’s Blog

[Research projects and public notes](https://irregular6612.github.io/blog/). The site is built with [Quartz v5](https://quartz.jzhao.xyz/) and publishes the shared Obsidian notes from `irregular6612/blog-content`.

## Local preview

Run this from the blog checkout with the content repository at `../blog-content`. The local checkout can be a link to the public folder in the Obsidian vault. Use the published ref to reproduce the release content. The build needs Node.js 22.22 or newer and the Wiki engine’s Python dependencies.

```sh
npm ci
npx quartz plugin install --from-config
python3 -m pip install ruamel.yaml PyYAML
preview_dir=$(python3 scripts/prepare-blog-preview.py ../blog-content --ref origin/reviewed-web --reviewed-only)
preview_site=$(mktemp -d "${TMPDIR:-/tmp}/quartz-preview.XXXXXXXX")
node quartz/bootstrap-cli.mjs build -d "$preview_dir" -o "$preview_site" --baseDir blog
python3 scripts/serve-blog-preview.py "$preview_site" --port 8075
```

For a local preview of unpublished Obsidian edits, replace `--ref origin/reviewed-web --reviewed-only` with `--working-tree`. Keep `--reviewed-only` to preview the public subset of local edits.

## GitHub Pages deployment

The `main` branch builds the Pages artifact with the existing `GH_TOKEN` repository secret and the curated `reviewed-web` branch of the notes repository. The builder checks the approval frontmatter before generating the Wiki data or parsing notes into Quartz. The Obsidian `publish` list takes exactly one label from `☑️ draft`, `✅ ready`, `❌ private`, and `▶️ ongoing`. The builder includes notes with `publish: [✅ ready]`. Non-paper notes also require `Verified: ✅ Done`. Published snapshots can still use the historical scalar `✅ready` for general-v2 papers or `ready` for other notes. The builder excludes drafts and unlisted notes.

The site includes attachments referenced by approved pages. Search and local graph data are limited to the published pages. Historical URLs without an approved destination return 404. The `master` branch and the Obsidian working tree stay independent of this projection.

Changes to `main` and content updates from the notes repository run **Deploy blog to GitHub Pages**. The [github-pages environment](https://github.com/irregular6612/blog/settings/environments) permits deployments from `main`. After a deployment, check the public home, `/cv`, `/tools/wiki/concepts`, `/tools/prompts`, and an old mixed-case article URL.

The legacy route inventory comes from the published v4 sitemap. Operational guide URLs go to the Research Wiki, and old folder-note URLs go to their v5 folder indexes. The redirects retain deep-link fragments.

## Writing a post

Set `type: post`, `publish: [✅ ready]`, and `Verified: "✅ Done"` in the note's frontmatter. Once published through the existing reviewed-web workflow, the note appears on the Post page, newest first.
