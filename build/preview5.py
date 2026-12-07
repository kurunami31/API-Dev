import pymupdf, sys, os

src = sys.argv[1]
prefix = sys.argv[2]
outdir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "preview5")
os.makedirs(outdir, exist_ok=True)
doc = pymupdf.open(src)
pages = [int(x) for x in sys.argv[3:]] if len(sys.argv) > 3 else range(1, len(doc) + 1)
for n in pages:
    doc[n - 1].get_pixmap(dpi=110).save(os.path.join(outdir, f"{prefix}{n:02d}.png"))
print("ok", len(doc), list(pages))
