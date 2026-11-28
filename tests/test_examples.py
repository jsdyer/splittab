import json
from pathlib import Path
import shutil
import sys
import tempfile
import unittest
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from build import build


class ExampleTests(unittest.TestCase):
    def test_sitemap_only_contains_existing_editorial_routes(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            shutil.copytree(ROOT / "web", root / "web")
            for name in ("tool.json", "README.md"):
                shutil.copyfile(ROOT / name, root / name)
            build(root)
            tool = json.loads((root / "tool.json").read_text())
            examples = json.loads((root / "web/examples.json").read_text())
            url = "https://coolcode.ca" + tool["url"]
            paths = ["examples/"] + [f'examples/{e["slug"]}/' for e in examples]
            locations = [n.text for n in ElementTree.parse(root / "dist/sitemap.xml").findall(".//{*}loc")]
            self.assertEqual(locations, [url + path for path in paths])
            for path in paths:
                page = (root / "dist" / path / "index.html").read_text()
                self.assertIn(f'rel="canonical" href="{url + path}"', page)
                if path != "examples/":
                    self.assertIn('href="../../?example=' + path.split("/")[1] + '"', page)
