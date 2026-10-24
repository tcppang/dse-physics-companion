"""Bundle public/ into one self-contained HTML page (preview mode) for sharing a demo.
Usage: python3 tools/build-preview.py OUTPUT.html"""
import re, sys, pathlib

root = pathlib.Path(__file__).resolve().parent.parent / "public"
html = (root / "index.html").read_text()
body = html.split("<!--APP-->")[1].split("<!--/APP-->")[0]
fonts = re.search(r'<link rel="stylesheet" href="(https://fonts[^"]+)">', html).group(1)
css = (root / "css/style.css").read_text()
scripts = re.findall(r'<script src="([^"]+)"></script>', html)
js = "\n".join(f"<script>\n{(root / s).read_text()}\n</script>" for s in scripts)

out = f"""<title>DSE Physics Companion</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="{fonts}">
<style>
{css}
</style>
{body}
{js}
"""
pathlib.Path(sys.argv[1]).write_text(out)
print("wrote", sys.argv[1], len(out), "bytes")
