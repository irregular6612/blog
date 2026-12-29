"""Build a local preview corpus from the published Markdown repository ref."""

import argparse
import hashlib
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tarfile
import tempfile

import review_gate


DOCS = {"AGENTS.md", "CLAUDE.md", "WIKI-GUIDE.md"}
PRIVATE_DIRS = {"_archive", "_wiki", "private", "templates", "__pycache__"}


def git_paths(git, *options):
    return subprocess.check_output([*git, *options]).decode().split("\0")


def ignored_path(path):
    return path.name in DOCS or any(
        part.startswith(".") or part in PRIVATE_DIRS for part in path.parts
    )


def copy_working_tree(repo, git, stage):
    ignored = set(git_paths(git, "ls-files", "-zci", "--exclude-standard"))
    paths = set(git_paths(git, "ls-files", "-zco", "--exclude-standard"))
    for name in sorted(paths - ignored):
        if not name:
            continue
        path = Path(name)
        if ignored_path(path):
            continue
        source = repo / path
        if source.is_symlink() or not source.is_file() or not source.resolve().is_relative_to(repo):
            continue
        target = stage / path
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, target)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("repo", type=Path, help="Local checkout of blog-content")
    source = parser.add_mutually_exclusive_group()
    source.add_argument("--ref", default="origin/master")
    source.add_argument("--working-tree", action="store_true", help="Include unpublished edits for a local preview")
    parser.add_argument("--reviewed-only", action="store_true", help="Require explicit note approval")
    args = parser.parse_args()
    repo = args.repo.resolve(strict=True)
    git = ["git", "-C", str(repo)]
    revision = subprocess.check_output(
        [*git, "rev-parse", "--verify", f"{'HEAD' if args.working_tree else args.ref}^{{commit}}"], text=True
    ).strip()
    cache = Path.home() / ".cache" / "obsidian-blog-preview"
    cache.mkdir(parents=True, exist_ok=True)
    if args.working_tree:
        destination = Path(tempfile.mkdtemp(prefix="working-tree-", dir=cache))
        destination.rmdir()
        revision = f"{revision}-working-tree"
    else:
        staging_revision = hashlib.sha256(
            Path(__file__).read_bytes() + Path(review_gate.__file__).read_bytes()
        ).hexdigest()[:12]
        destination = cache / f"blog-content-clean-{revision[:12]}-{staging_revision}"

    if args.reviewed_only:
        destination = destination.with_name(destination.name + "-reviewed")

    if not destination.exists():
        with tempfile.TemporaryDirectory(dir=cache) as tmp:
            stage = Path(tmp)
            if args.working_tree:
                copy_working_tree(repo, git, stage)
            else:
                with subprocess.Popen(
                    [*git, "archive", revision], stdout=subprocess.PIPE
                ) as archive:
                    with tarfile.open(fileobj=archive.stdout, mode="r|") as stream:
                        for entry in stream:
                            if ignored_path(Path(entry.name)) or not (entry.isdir() or entry.isfile()):
                                continue
                            stream.extract(entry, stage, filter="data")
                    if archive.wait() != 0:
                        raise RuntimeError("Could not export the preview content")
            if args.reviewed_only:
                kept, removed = review_gate.apply_review_gate(stage)
                print(f"Review gate: {kept} approved, {removed} excluded.", file=sys.stderr)
            subprocess.run(
                [
                    sys.executable, stage / "_tools/wiki_engine.py",
                    "--base", stage,
                    "--output", stage / "_generated/wiki-papers.json",
                    "--summary-output", stage / "_generated/wiki-summary.json",
                    "--source-revision", revision,
                ],
                check=True,
                stdout=sys.stderr,
                env={
                    **os.environ,
                    "WIKI_PREVIEW_UNREVIEWED_PAPERS": "0" if args.reviewed_only else "1",
                },
            )
            stage.rename(destination)

    print(destination)


if __name__ == "__main__":
    main()
