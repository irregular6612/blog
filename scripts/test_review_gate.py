from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from review_gate import apply_review_gate, approved_note


class ReviewGateTest(unittest.TestCase):
    def test_requires_human_approval_and_respects_draft_state(self):
        cases = {
            "type: concept\nVerified: [✅ Done]\npublish: ready": True,
            "type: concept\nVerified: Done\nReading-Status: Not Started\npublish: ready": True,
            "type: concept\nVerified: [Done, In progress]\npublish: ready": False,
            "type: concept\nVerified: Done\npublish: draft": False,
            "type: concept\nVerified: Done\npublish: ready\nunlisted: true": False,
            "type: concept\nVerified: Done": False,
            "type: concept\nVerified: Done\npublish: private": False,
            "type: concept\nVerified: Done\npublish: Ready": False,
            "type: concept\nVerified: Done\npublish: [ready]": False,
            "type: concept\nVerified: Done\npublish: [✅ ready]": True,
            "type: concept\nVerified: Done\npublish:\n  - ✅ ready": True,
            "type: concept\nVerified: Done\npublish: [✅ ready]\nunlisted: 'true'": False,
            "type: concept\npublish: [✅ ready]": False,
            "type: paper\ntemplate-id: general-v2\npublish: [✅ ready]": True,
            "type: paper\ntemplate-id: general-v2\npublish: ✅ ready": False,
            "type: paper\ntemplate-id: general-v2\npublish: [✅ready]": False,
            "type: paper\npublish: [✅ ready, ❌ private]": False,
            "type: paper\npublish: [✅ ready, ✅ ready]": False,
            "type: paper\npublish: []": False,
            "type: paper\npublish: [true]": False,
            "type: paper\npublish: [✅ ready]\npublish: [❌ private]": False,
            "type: concept\npublish: ready": False,
            "type: paper\npublish: ready": True,
            "type: paper\ntemplate-id: general-v2\npublish: ☑️draft": False,
            "type: paper\ntemplate-id: general-v2\npublish: ▶️ongoing": False,
            "type: paper\ntemplate-id: general-v2\npublish: ❌private": False,
            "type: paper\ntemplate-id: general-v2\npublish: ✅ready": True,
            "type: paper\ntemplate-id: general-v2\npublish: ready": False,
            "type: paper\npublish: private": False,
            "type: paper\nVerified: Done": False,
            "type: paper\npublish: ready\ndraft: true": False,
            "type: paper\nReading-Status: Done": False,
            "Verified: [": False,
            "title: Unchecked": False,
        }
        with TemporaryDirectory() as tmp:
            note = Path(tmp) / "note.md"
            for fields, approved in cases.items():
                with self.subTest(fields=fields):
                    note.write_text(f"---\n{fields}\n---\n", encoding="utf-8")
                    self.assertEqual(approved_note(note), approved)

    def test_filters_staged_notes_but_keeps_build_tools(self):
        with TemporaryDirectory() as tmp:
            stage = Path(tmp)
            (stage / "_tools").mkdir()
            (stage / "_tools/schema.md").write_text("tool")
            (stage / "approved.md").write_text("---\nVerified: Done\npublish: ready\n---\n")
            (stage / "unchecked.MD").write_text("unchecked")
            self.assertEqual(apply_review_gate(stage), (1, 1))
            self.assertTrue((stage / "_tools/schema.md").is_file())
            self.assertFalse((stage / "unchecked.MD").exists())
