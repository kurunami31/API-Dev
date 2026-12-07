"""
Rebuild the Laboratory 5 PDFs from their HTML sources.

    python build\\rebuild5.py             # all documents
    python build\\rebuild5.py proposal    # one document

The HTML files share doc5.css and doc5.js. Images live in build/diagrams
plus build/demo_page.png.
"""

import os
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BUILD = os.path.join(ROOT, "build")
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"

FLAGS = [
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    "--no-default-browser-check",
    "--virtual-time-budget=8000",
    "--run-all-compositor-stages-before-draw",
    "--no-pdf-header-footer",
]


def chrome_print(html_path, pdf_path):
    url = "file:///" + html_path.replace("\\", "/").replace(" ", "%20")
    # A fresh profile per run keeps Chrome from serving a cached doc5.css.
    profile = tempfile.mkdtemp(prefix="chrome-lab5-")
    cmd = [CHROME] + FLAGS + [
        f"--user-data-dir={profile}",
        f"--print-to-pdf={pdf_path}",
        url,
    ]
    try:
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    finally:
        shutil.rmtree(profile, ignore_errors=True)
    if not os.path.exists(pdf_path):
        raise RuntimeError("Chrome produced no PDF for " + html_path)


def build(html_name, raw_name, final_name):
    html_path = os.path.join(BUILD, html_name)
    raw_path = os.path.join(BUILD, raw_name)
    final_path = os.path.join(ROOT, final_name)

    print("rendering", html_name)
    chrome_print(html_path, raw_path)
    subprocess.run(
        [sys.executable, os.path.join(BUILD, "stamp.py"), raw_path, final_path],
        check=True,
    )
    print("wrote", final_name)


JOBS = {
    "proposal": lambda: build(
        "proposal.html", "_proposal_raw.pdf", "Kool_Pal_Lab5_Project_Proposal.pdf"
    ),
    "docs": lambda: build(
        "api_docs.html", "_api_docs_raw.pdf", "Kool_Pal_Lab5_API_Documentation.pdf"
    ),
    "evidence": lambda: build(
        "testing_evidence.html", "_evidence5_raw.pdf", "Kool_Pal_Lab5_Testing_Evidence.pdf"
    ),
    "readme": lambda: build(
        "readme.html", "_readme_raw.pdf", "Kool_Pal_Lab5_README.pdf"
    ),
    "script": lambda: build(
        "video_script5.html", "_script5_raw.pdf", "Kool_Pal_Lab5_Video_Script.pdf"
    ),
}


def main():
    targets = sys.argv[1:] or list(JOBS)
    for name in targets:
        if name not in JOBS:
            print(f"unknown target '{name}'. choose from: {', '.join(JOBS)}")
            return 1
        JOBS[name]()
    print("\ndone.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
