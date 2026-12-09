"""Keep the published v4 links working in a case-sensitive Pages build."""

import argparse
from html import escape
import json
from pathlib import Path, PurePosixPath
from tempfile import TemporaryDirectory
from urllib.parse import quote


# Folder notes use an index page in v5. Old operational docs lead to the wiki.
MOVED = {
    "tips.html": "tools/",
    "tips/": "tools/",
    "tips/skills": "tools/skills",
    "tips/prompts": "tools/prompts",
    "static/ai-setup.html": "tools/ai-workspace",
    "publications": "projects",
    "post": "activity/post",
    "wiki": "tools/wiki/",
    "papers": "tools/wiki/papers",
    "concepts": "tools/wiki/concepts",
    "talks": "activity/talks",
    "awards": "activity/awards",
    "Books/서울대-권장도서-100선/서울대-권장도서-100선": "books/서울대-권장도서-100선/",
    "Labs/DS-Lab/DS-Lab": "labs/ds-lab/",
    "Labs/LCBL/LCBL": "labs/lcbl/",
    "Reinforcement-Learning/Reinforcement-Learning": "reinforcement-learning/",
    "AGENTS": "tools/wiki/",
    "CLAUDE": "tools/wiki/",
    "WIKI-GUIDE": "tools/wiki/",
    "_tools/PAPER_FRONTMATTER": "tools/wiki/",
    "_tools/WIKI_ENGINE": "tools/wiki/",
}


def page_file(site, route):
    if route.endswith("/"):
        return site / route / "index.html"
    if route.endswith(".html"):
        return site / route
    candidate = site / f"{route}.html"
    if not candidate.is_file() and (site / route / "index.html").is_file():
        return site / route / "index.html"
    return candidate


def redirect_html(href):
    attribute = escape(href, quote=True)
    script_url = json.dumps(href).replace("<", "\\u003c")
    return (
        '<!doctype html><html><head><meta charset="utf-8">'
        '<meta name="robots" content="noindex">'
        f'<link rel="canonical" href="{attribute}">'
        f'<script>location.replace({script_url} + location.search + location.hash)</script>'
        f'<meta http-equiv="refresh" content="0; url={attribute}">'
        f'</head><body><a href="{attribute}">Continue</a></body></html>\n'
    )


def restrict_index(site):
    index = site / "static/contentIndex.json"
    entries = json.loads(index.read_text(encoding="utf-8"))
    visible = set(entries)
    visible.update(slug.removesuffix("index") for slug in entries if slug.endswith("/index"))
    for entry in entries.values():
        if "links" in entry:
            entry["links"] = [slug for slug in entry["links"] if slug in visible]
    index.write_text(json.dumps(entries, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site", type=Path)
    parser.add_argument("--reviewed-only", action="store_true", help="Skip retired, unapproved note routes")
    args = parser.parse_args()
    site = args.site.resolve(strict=True)
    with TemporaryDirectory(dir=site) as probe:
        (Path(probe) / "a").touch()
        if (Path(probe) / "A").exists():
            parser.error("the output directory must preserve distinct uppercase/lowercase paths")

    manifest = Path(__file__).resolve().parents[1] / "data/legacy-v4-urls.txt"
    routes = {line for line in manifest.read_text().splitlines() if line and not line.startswith("#")}
    routes.update(MOVED)
    folders = set()
    for route in routes:
        path = PurePosixPath(route)
        if path.is_absolute() or ".." in path.parts:
            parser.error(f"unsafe legacy path: {route}")
        folders.update(f"{parent}/" for parent in path.parents if parent != PurePosixPath("."))
    # A directory containing attachments can shadow the adjacent extensionless page.
    for page in list(site.rglob("*.html")):
        directory = page.with_suffix("")
        index = directory / "index.html"
        if directory.is_dir() and not index.is_file():
            index.write_text(
                redirect_html("/blog/" + quote(page.relative_to(site).as_posix())),
                encoding="utf-8",
            )

    written = 0
    missing = []
    for route in sorted(routes | folders):
        target = MOVED.get(route, route.lower())
        source_file = page_file(site, route)
        target_file = page_file(site, target)
        if source_file.is_file():
            continue
        if not target_file.is_file():
            if route in routes:
                missing.append(route)
            continue
        if target_file.name == "index.html":
            target = target_file.parent.relative_to(site).as_posix().rstrip("/") + "/"
        source_file.parent.mkdir(parents=True, exist_ok=True)
        source_file.write_text(redirect_html("/blog/" + quote(target)), encoding="utf-8")
        written += 1
    if missing and not args.reviewed_only:
        parser.error("missing legacy destinations:\n" + "\n".join(missing))
    if args.reviewed_only:
        restrict_index(site)
    size = sum(file.stat().st_size for file in site.rglob("*") if file.is_file())
    if size >= 1_000_000_000:
        parser.error(f"Pages output is {size:,} bytes, above the 1 GB published site limit")
    print(f"Legacy routes checked: {len(routes)}. Additional redirects written: {written}.")
    if missing:
        print(f"Legacy paths with no published destination: {len(missing)}.")
    print(f"Pages output: {size:,} bytes.")


if __name__ == "__main__":
    main()
