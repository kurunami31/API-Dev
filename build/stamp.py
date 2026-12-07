import pymupdf
import sys

src = sys.argv[1]
dst = sys.argv[2]

doc = pymupdf.open(src)
n = len(doc)
for i, page in enumerate(doc):
    if i == 0:
        continue  # skip cover
    text = f"{i + 1} / {n}"
    w = page.rect.width
    h = page.rect.height
    tw = pymupdf.get_text_length(text, fontname="helv", fontsize=8)
    page.insert_text(
        ((w - tw) / 2, h - 26),
        text,
        fontname="helv",
        fontsize=8,
        color=(0.42, 0.49, 0.56),
    )
doc.save(dst, garbage=4, deflate=True)
print("stamped", n, "pages ->", dst)
