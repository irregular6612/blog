"""Select explicitly reviewed notes before any public index or graph is built."""

import re
from pathlib import Path

from ruamel.yaml import YAML
from ruamel.yaml.error import YAMLError


FRONTMATTER = re.compile(r"\A\ufeff?---[ \t]*\n(.*?)\n---[ \t]*(?:\n|$)", re.S)
YAML_READER = YAML(typ="safe")


def words(value):
    values = value if isinstance(value, list) else [value]
    return {
        item.strip().removeprefix("✅").strip().casefold()
        for item in values
        if isinstance(item, str)
    }


def approved_note(path):
    match = FRONTMATTER.match(path.read_text(encoding="utf-8", errors="replace"))
    if not match:
        return False
    try:
        fields = YAML_READER.load(match[1])
    except YAMLError:
        return False
    if not isinstance(fields, dict):
        return False
    if any(fields.get(key) in (True, "true") for key in ("draft", "unlisted")):
        return False

    paper = words(fields.get("type")) == {"paper"}
    ready = "✅ready" if paper and fields.get("template-id") == "general-v2" else "ready"
    value = fields.get("publish")
    if value != ["✅ ready"] and value != ready:
        return False
    if paper:
        return True
    verified = fields.get("Verified", fields.get("verified"))
    return words(verified) == {"done"}


def apply_review_gate(stage):
    kept = 0
    removed = 0
    for page in stage.rglob("*"):
        if page.suffix.lower() != ".md" or not page.is_file():
            continue
        if page.relative_to(stage).parts[0] in {"_tools", "_generated"}:
            continue
        if approved_note(page):
            kept += 1
        else:
            page.unlink()
            removed += 1
    return kept, removed
