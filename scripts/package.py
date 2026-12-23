"""Build a versioned ZIP and SHA-256 file using Python 3."""
import hashlib
import json
import pathlib
import zipfile

root = pathlib.Path(__file__).resolve().parents[1]
manifest = json.loads((root / "manifest.json").read_text(encoding="utf-8"))
output = root / "dist"
output.mkdir(exist_ok=True)
archive = output / ("clickbait-marker-" + manifest["version"] + ".zip")
files = ["manifest.json", "settings.js", "content.js", "content.css", "popup.html",
         "popup.js", "LICENSE", "PRIVACY.md", "SECURITY.md", *manifest["icons"].values()]
with zipfile.ZipFile(archive, "w") as package:
    for name in sorted(files):
        package.writestr(zipfile.ZipInfo(name), (root / name).read_bytes(),
                         compress_type=zipfile.ZIP_DEFLATED)
digest = hashlib.sha256(archive.read_bytes()).hexdigest()
archive.with_suffix(".zip.sha256").write_text(f"{digest}  {archive.name}\n", encoding="ascii")
print(archive, digest)
