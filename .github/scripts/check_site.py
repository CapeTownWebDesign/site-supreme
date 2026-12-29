#!/usr/bin/env python3
"""Fail the build on broken links, bad structured data or missing page basics."""
import base64, hashlib, json, pathlib, re, sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser

ROOT = pathlib.Path(__file__).resolve().parents[2]
PAGES = ["index.html", "privacy.html", "404.html"]
errors = []


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids, self.links, self.meta, self.jsonld = [], [], {}, []
        self.canonical = self.title = None
        self._in = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            self.ids.append(a["id"])
        for key in ("href", "src"):
            if a.get(key) and not (tag == "link" and a.get("rel") in ("canonical", "alternate")):
                self.links.append((tag, a[key]))
        if tag == "meta":
            self.meta[a.get("name") or a.get("http-equiv") or a.get("property")] = a.get("content")
        if tag == "link" and a.get("rel") == "canonical":
            self.canonical = a.get("href")
        if tag == "title" and self.title is None:
            self._in, self.title = "title", ""
        if tag == "script" and a.get("type") == "application/ld+json":
            self._in = "jsonld"
            self.jsonld.append("")
        if tag == "img" and "alt" not in a:
            errors.append(f"image without alt text: {a.get('src')}")

    def handle_endtag(self, tag):
        if tag in ("title", "script"):
            self._in = None

    def handle_data(self, data):
        if self._in == "title":
            self.title += data
        elif self._in == "jsonld":
            self.jsonld[-1] += data


for name in PAGES:
    page = Page()
    text = (ROOT / name).read_text(encoding="utf-8")
    page.feed(text)

    for dup in {i for i in page.ids if page.ids.count(i) > 1}:
        errors.append(f"{name}: duplicate id '{dup}'")
    if not page.title:
        errors.append(f"{name}: missing <title>")
    if "Content-Security-Policy" not in page.meta:
        errors.append(f"{name}: missing Content-Security-Policy")
    if name != "404.html":
        if not page.meta.get("description"):
            errors.append(f"{name}: missing meta description")
        if not page.canonical:
            errors.append(f"{name}: missing canonical link")

    for block in page.jsonld:
        try:
            json.loads(block)
        except ValueError as exc:
            errors.append(f"{name}: invalid JSON-LD ({exc})")

    for tag, url in page.links:
        if tag == "script" and url.startswith("http"):
            errors.append(f"{name}: third-party script in HTML, load it after consent: {url}")
        if re.match(r"^(https?:|mailto:|tel:|data:)", url):
            continue
        path, _, anchor = url.partition("#")
        path = path.split("?")[0]
        if path.startswith("samples/"):
            errors.append(f"{name}: link to a sample site is disabled: {url}")
        if path and not (ROOT / path).exists():
            errors.append(f"{name}: broken link {url}")
        if not path and anchor and anchor not in page.ids:
            errors.append(f"{name}: missing anchor #{anchor}")

for css in (ROOT / "css").glob("*.css"):
    for url in re.findall(r"""url\(["']?([^"')]+)""", css.read_text(encoding="utf-8")):
        if not url.startswith(("data:", "http")) and not (css.parent / url).exists():
            errors.append(f"{css.name}: missing file {url}")

# The 404 page's inline style is allowed by hash in two places.
not_found = (ROOT / "404.html").read_text(encoding="utf-8")
style = re.search(r"<style>(.*?)</style>", not_found, re.S).group(1)
digest = "sha256-" + base64.b64encode(hashlib.sha256(style.encode()).digest()).decode()
for name in ("404.html", "_headers"):
    if digest not in (ROOT / name).read_text(encoding="utf-8"):
        errors.append(f"{name}: CSP hash for the 404 style is out of date, expected '{digest}'")

ET.parse(ROOT / "sitemap.xml")

# Visitors only ever see a domain address, never somebody's personal mailbox.
FREE_MAIL = re.compile(r"[\w.+-]+@(gmail|googlemail|outlook|hotmail|live|yahoo|icloud)\.[a-z.]+", re.I)
for path in [ROOT / n for n in PAGES] + sorted((ROOT / "js").glob("*.js")):
    if FREE_MAIL.search(path.read_text(encoding="utf-8")):
        errors.append(f"{path.name}: personal email address in a published file")

for error in errors:
    print("ERROR", error)
print(f"{len(errors)} problem(s) found")
sys.exit(1 if errors else 0)
