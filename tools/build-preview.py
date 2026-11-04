"""Bundle public/ into one self-contained HTML page (preview mode) for sharing a demo.
Usage: python3 tools/build-preview.py OUTPUT.html"""
import re, sys, pathlib

root = pathlib.Path(__file__).resolve().parent.parent / "public"
html = (root / "index.html").read_text()
body = html.split("<!--APP-->")[1].split("<!--/APP-->")[0]
fonts = re.search(r'<link rel="stylesheet" href="(https://fonts[^"]+)">', html).group(1)
css = "\n".join((root / href).read_text() for href in re.findall(r'<link rel="stylesheet" href="(css/[^"]+)">', html))
scripts = re.findall(r'<script src="([^"]+)"></script>', html)
def source(path):
    text = (root / path).read_text()
    if path.endswith("config.js"):
        # The shareable preview always runs in demo mode and carries no real accounts.
        text = re.sub(r"teacherEmails:\s*\[[^\]]*\]", 'teacherEmails: ["teacher@" + "plklsp.edu.hk"]', text)
        text = re.sub(r"extraAllowedEmails:\s*\[[^\]]*\]", "extraAllowedEmails: []", text)
        text = re.sub(r"firebase:\s*\{.*?\n  \},", "firebase: null,", text, count=1, flags=re.S)
        text += '\nwindow.APP_CONFIG.firebase = null;\n'
    return text

js = "\n".join(f"<script>\n{source(s)}\n</script>" for s in scripts)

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
