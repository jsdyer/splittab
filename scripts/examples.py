"""Publish public, fictional examples and an editable preset for each one."""
from html import escape
import json
from xml.etree import ElementTree as ET


def build_examples(stage, tool, slug_pattern):
    examples = json.loads((stage / "examples.json").read_text())
    slugs = [e["slug"] for e in examples]
    if len(slugs) != len(set(slugs)) or not all(slug_pattern.fullmatch(s) for s in slugs):
        raise ValueError("Example paths must use unique, lowercase slugs")
    presets = {e["slug"]: {"title": e["title"], "state": e["state"]} for e in examples}
    (stage / "presets.mjs").write_text("export const presets = " + json.dumps(presets, ensure_ascii=False) + ";\n")
    (stage / "examples.json").unlink()
    folder = stage / "examples"
    folder.mkdir()
    path = tool["url"] + "examples/"
    owned = tool["source"] == "https://github.com/jsdyer/" + tool["id"]
    site = "https://coolcode.ca"
    name = escape(tool["title"])
    directory_title = tool["result_directory"]["title"]

    def publish(destination, slug, title, description, contents, prefix):
        canonical = f'<link rel="canonical" href="{site}{path}{slug}">' if owned else ""
        text = f"""<!doctype html>
<html lang="en-CA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{escape(title)} · CoolCode</title><meta name="description" content="{escape(description, quote=True)}">{canonical}
<link rel="stylesheet" href="{prefix}style.css"></head><body>
<header><a href="https://coolcode.ca/">CoolCode.ca</a><a href="{prefix}">{name}</a></header>
<main><h1>{escape(title)}</h1><p class="intro">{escape(description)}</p>{contents}</main>
<footer><a href="{prefix}">Open {name}</a> · <a href="/about/#our-commitments">How CoolCode works</a></footer></body></html>"""
        destination.write_text(text, encoding="utf-8")

    links = "".join(f'<li><a href="./{e["slug"]}/">{escape(e["title"])}</a><p>{escape(e["description"])}</p></li>' for e in examples)
    publish(folder / "index.html", "", directory_title, "Explore a worked example, then open its figures in the calculator and try your own amounts.", f'<ul class="example-list">{links}</ul>', "../")
    for e in examples:
        slug = e["slug"]
        directory = folder / slug
        directory.mkdir()
        rows = "".join(f'<li><strong>{escape(label)}</strong><span>{escape(a)}</span><span>{escape(b)}</span></li>' for label, a, b in e["values"])
        details = "".join(f'<p>{escape(text)}</p>' for text in e["details"])
        contents = f'<section><h2>Worked example</h2><ul class="numbers">{rows}</ul>{details}<a class="button" href="../../?example={slug}">Try these figures in {name}</a></section><p><a href="../">Explore all examples</a></p>'
        publish(directory / "index.html", slug + "/", e["title"], e["description"], contents, "../../")
    if owned:
        root = ET.Element("urlset", xmlns="http://www.sitemaps.org/schemas/sitemap/0.9")
        for slug in [""] + [e["slug"] + "/" for e in examples]:
            ET.SubElement(ET.SubElement(root, "url"), "loc").text = site + path + slug
        ET.indent(root)
        ET.ElementTree(root).write(stage / "sitemap.xml", encoding="utf-8", xml_declaration=True)
