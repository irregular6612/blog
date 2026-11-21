# Prompts page asset provenance

Updated 2026-11-21. Source project: `LLM-Squid-Game-DS-Lab`.
The four paper figures in `quartz/static/tips/` are lossless WebP exports of existing PNGs.
No image content, labels, numerical values, or geometry was changed.

| Blog asset             | Source path in the source project                                   |
| ---------------------- | ------------------------------------------------------------------- |
| `atomic-standing.webp` | `docs/poster/thesis_20261105/figs/tracksuit/base_contestant_v1.png` |
| `atomic-give.webp`     | `docs/poster/thesis_20261105/figs/tracksuit/poses/give_v1.png`      |
| `figure-draft.webp`    | `docs/poster/thesis_20261105/figs/tracksuit/ref/arena_dark.png`     |
| `figure-tikz.webp`     | `web/video/public/fig1.png`                                         |

Prompts are edited templates, not verbatim transcript excerpts. Sources checked:

- Claude session `6bbfbd58-fb82-4d62-b63c-caa82b16e33d`, 2026-11-04: reference
  contestant, nine poses and TikZ assembly. Saved briefs are under the tracksuit
  source directory (`prompt_base.txt`, `prompts/`).
- Claude history session `c4f320b5-f9d5-431b-a4fc-5183522f1c24`, 2026-07-05:
  wide How to play GIF, game scene on the left, current explanation on the right,
  HTML revision before export, update scenes when game rules change.
- Claude session `e17511f7-b172-4bcb-9869-b621d4e6e409`, 2026-11-13 through 16:
  rules explainer, reader feedback on EXIT and hidden rules, Remotion revision,
  reference images followed by cinematic clips via Higgsfield. Checked current
  `web/video/README.md`, `web/frontend/assets/rules/arena_rules.mp4` and
  `web/video/out/live/live_caption.mp4`. The public link points to the published
  rules explainer, not the unpublished cinematic draft.
- Project-page workflow and model preferences: the user's 2026-11-21 instructions.

Common guidance, writing/review and slides retain their text in YAML for future
revision. The renderer omits locked bodies from generated HTML; this is a
publication toggle, not access control for the source repository.

## Website screenshots and motion examples

The archived HTML at
`docs/superpowers/specs/2026-10-11-highlighter-redesign/mockup.html` contains the
approved theme, not the original three alternatives. Its dashboard and note
screenshots were removed at the user's request because they do not illustrate
three competing HTML designs.

- `project-agentness.webp`: browser capture of
  `https://agentness-arena.sundonglab.workers.dev/`. The earlier GitHub Pages URL
  returned 404, so the current URL in the research repository README is used.
- `project-squid-game.webp`: browser capture of
  `https://gist-dslab.github.io/LLM-Squid-Game/`.
- `how-to-play.gif`: unchanged copy of
  `LLM-Squid-Game-DS-Lab/assets/figures/rules-demo/how-to-play.gif` (earlier rules).
- `arena-cinematic.mp4`: unchanged copy of
  `LLM-Squid-Game-DS-Lab/web/video/out/live/live_caption.mp4`.
  Its poster is the frame at 12 seconds, extracted with ffmpeg.
- The rules explainer still uses the existing public MP4 URL. All motion examples
  are labelled as work in progress, and videos load only when played.

The user requested the cinematic draft and GIF inline on 2026-11-21, superseding
its earlier link-only treatment. User-identified additions to the atomic and TikZ
prompts were removed in both languages, along with the entire step-four prompt.

## Figure workflow correction

The order is now TikZ structure and geometric draft, selection and generation of
atomic assets, assembly into the draft, then whole-image refinement. The original
reference `tracksuit/ref/arena_dark.png` shows the guard’s geometric hood and mask,
and geometric robot faces. The matching drawing definitions are in
`docs/poster/thesis_20261105/source_figures/cogsci_figpics.tex`; the scene is in
`source_figures/cogsci_arena_round.tex`.

The user identified the atomic-image model family as Sunburst. Their original
Claude request in session `6bbfbd58-fb82-4d62-b63c-caa82b16e33d` also requested
Sunburst. Logs `tracksuit/log_base.txt` and `tracksuit/logs/give.txt` confirm use of
Codex’s built-in `image_gen`. The exact Codex sessions are
`01a1a4f9-1d16-74b3-9fac-135ddeea8f86` and
`01a1a4fc-8da4-7722-8e3c-a820f3b111aa`. The first passes a crop of the TikZ draft as
its image reference; the second references the generated base character. Neither
call exposes the backend image-model version. `gpt-6-astra` in their log headers
is the orchestrating model, not evidence of the image-model version.

OpenAI’s official model documentation confirms the spelling **Sunburst** and the
current model name `GPT-Image-2.6 Sunburst`:
<https://developers.openai.com/api/docs/models/gpt-image-2.6-sunburst>.
The public example is labelled **GPT Image Sunburst family** based on the user’s
account, without retroactively attributing a specific version to the old images.

The user subsequently locked “Keep characters consistent in cinematic scenes”
while refining the sample. Its prompt and video remain in the source data, but
neither is emitted in the public page HTML. The GIF and rules explainer stay visible.
