"""Rebuild template-preview.html (one self-contained file) from the PNGs in this folder."""
import base64, io, json, pathlib
from PIL import Image
D = pathlib.Path(__file__).parent
V1 = D.parent / "pixelwright"
files = {f"{w}-{p.stem}": p for w in ("human", "alien") for p in sorted((D / "base" / w).glob("*.png"))}
files |= {p.stem: p for d in ("top", "legwear", "footwear") for p in sorted((D / d).glob("*.png"))}
files |= {p.stem: p for p in sorted((V1 / "hats").glob("*.png"))}  # v1 hats, unchanged
uri = lambda b: "data:image/png;base64," + base64.b64encode(b).decode()
assets = {k: uri(p.read_bytes()) for k, p in files.items()}
for w in ("human", "alien"):
    old = Image.new("RGBA", (160, 240))
    parts = sorted([*(V1 / "avatar" / w).glob("*.png"), *(V1 / "avatar/clothes").glob("*.png")], key=lambda p: p.name)
    for p in parts:
        old.alpha_composite(Image.open(p).convert("RGBA"))
    buf = io.BytesIO(); old.save(buf, "PNG"); assets["old-" + w] = uri(buf.getvalue())
html = (D / "template-preview.src.html").read_text().replace("/*ASSETS*/{}", json.dumps(assets, indent=0)).replace("/*TEMPLATE*/{}", (D / "template.json").read_text())
(D / "template-preview.html").write_text(html)
print(len(html) // 1024, "KB,", len(assets), "images")
