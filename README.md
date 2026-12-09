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

## GitHub Pages cutover

The `v5` branch builds the Pages artifact with the existing `GH_TOKEN` repository secret and the curated `reviewed-web` branch of the notes repository. The builder checks the approval frontmatter before generating the Wiki data or parsing notes into Quartz. The `publish` field accepts `draft`, `ready`, or `private`. New notes start at `draft`. Publication requires `publish: ready` for every note and also `Verified: ✅ Done` for note types that use verification. The separate paper review workflow records publication approval in `publish`. The builder excludes notes flagged as drafts or unlisted.

The site includes attachments referenced by approved pages. Search and local graph data are limited to the published pages. Historical URLs without an approved destination return 404. The `master` branch and the Obsidian working tree stay independent of this projection.

1. Push the verified content snapshot to `reviewed-web` in the notes repository. Add `v5` to the selected deployment branches in the [github-pages environment](https://github.com/irregular6612/blog/settings/environments).
2. Push the prepared `v5` branch to `irregular6612/blog`. Wait for **Deploy blog to GitHub Pages** to succeed.
3. Check the public home, `/cv`, `/concepts`, `/tools/prompts` and an old mixed-case article URL. Then set the default branch to `v5` so `content-updated` dispatches use the new workflow.
4. Run the v5 workflow once after the default-branch change and confirm the Pages deployment. The v4 branch can be retired after these checks. Its published commit remains in the migrated branch history.

The legacy route inventory comes from the published v4 sitemap. Operational guide URLs go to the Research Wiki, and old folder-note URLs go to their v5 folder indexes. The redirects retain deep-link fragments.

## Writing a post

Set `type: post`, `publish: ready`, and `Verified: "✅ Done"` in the note's frontmatter. Once published through the existing reviewed-web workflow, the note appears on the Post page, newest first.
