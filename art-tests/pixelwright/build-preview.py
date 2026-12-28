"""Rebuild preview.html (one self-contained file) from the PNGs in this folder."""
import base64, json, pathlib
D = pathlib.Path(__file__).parent
files = {
    **{f"{w}-{p.stem[2:]}": p for w in ("human", "alien") for p in sorted((D / "avatar" / w).glob("*.png"))},
    **{p.stem[2:]: p for p in sorted((D / "avatar/clothes").glob("*.png"))},
    **{p.stem: p for d in ("hats", "icons") for p in sorted((D / d).glob("*.png"))},
    "coin": D / "coin/coin-sheet.png",
    "behind": D / "level-up/behind/behind-sheet.png",
    "front": D / "level-up/front/front-sheet.png",
    "current-human": D / "current-style-human.png",
    "current-alien": D / "current-style-alien.png",
}
uri = lambda p: "data:image/png;base64," + base64.b64encode(p.read_bytes()).decode()
html = (D / "preview.src.html").read_text().replace("/*ASSETS*/{}", json.dumps({k: uri(p) for k, p in files.items()}, indent=0))
(D / "preview.html").write_text(html)
print(len(html) // 1024, "KB,", len(files), "images")
