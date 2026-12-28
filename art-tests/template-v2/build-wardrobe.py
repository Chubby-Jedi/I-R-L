"""Rebuild wardrobe.html (one self-contained file) from items.json and the PNGs in this folder."""
import base64, json, pathlib
D = pathlib.Path(__file__).parent
uri = lambda p: "data:image/png;base64," + base64.b64encode(p.read_bytes()).decode()
items = json.loads((D / "items.json").read_text())["items"]
a = {f"{w}-{p.stem}": uri(p) for w in ("human", "alien") for p in sorted((D / "base" / w).glob("*.png"))}
for i, e in items.items():
    a[i] = uri(D / e["file"])
    if "front" in e: a[i + ".front"] = uri(D / e["front"])
for d in ("behind", "front"):
    for p in sorted((D / "level-up" / d).glob("*.png")): a[f"lv-{d}-{int(p.stem)}"] = uri(p)
slim = {i: [e["slot"], e["name"], int(e.get("grip", 0))] for i, e in items.items()}
html = (D / "wardrobe.src.html").read_text().replace("/*ASSETS*/{}", json.dumps(a, indent=0)).replace("/*ITEMS*/{}", json.dumps(slim))
(D / "wardrobe.html").write_text(html)
print(len(html) // 1024, "KB,", len(a), "images,", len(slim), "items")
