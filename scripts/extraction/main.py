"""Extract Matura result tables from the official QSHA PDFs.

Layout:
    data/pdfs/<year>/<exam>.pdf  ->  data/out/<year>/<exam>.json

Exam file stems are fixed so the TypeScript pipeline can recognise them:
    matematike, letersi, gjuhe_e_huaj, lende_me_zgjedhje

Usage:
    uv run python main.py            # extract every year that has no output yet
    uv run python main.py 2025       # (re-)extract only the given year(s)
    uv run python main.py --force    # re-extract everything
"""

import json
import re
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import pdfplumber

HEADERS = ["ID", "Lënda", "Pikë Totale", "Nota e Shkallëzuar", "Nota"]
NUMERIC = {"Pikë Totale": int, "Nota e Shkallëzuar": float, "Nota": int}
ID_PATTERN = re.compile(r"^\d{12,13}$")

SCRIPT_DIR = Path(__file__).resolve().parent
PDFS_DIR = SCRIPT_DIR / "data" / "pdfs"
OUT_DIR = SCRIPT_DIR / "data" / "out"


def parse_row(row: list[str | None]) -> dict | None:
    if not row or not row[0]:
        return None

    cells = [(c or "").replace("\n", " ").strip() for c in row]
    if not ID_PATTERN.match(cells[0]):
        # Header rows ("ID", "Lënda D3", ...) and stray fragments.
        return None

    record: dict = {}
    for i, header in enumerate(HEADERS):
        value = cells[i] if i < len(cells) else ""
        if header in NUMERIC:
            value = NUMERIC[header](float(value.replace(",", ".")))
        record[header] = value

    if not 0 <= record["Pikë Totale"] <= 60:
        raise ValueError(f"Points out of range: {record}")

    return record


def extract(pdf_path: Path, json_path: Path) -> str:
    records: list[dict] = []
    skipped = 0

    with pdfplumber.open(pdf_path) as pdf:
        for page in pdf.pages:
            for row in page.extract_table() or []:
                try:
                    record = parse_row(row)
                except ValueError:
                    skipped += 1
                    continue
                if record:
                    records.append(record)
                elif row and row[0] and not str(row[0]).strip().startswith("ID"):
                    skipped += 1

    json_path.parent.mkdir(parents=True, exist_ok=True)
    with open(json_path, "w", encoding="utf-8") as f:
        # One record per line: compact, but still diff-friendly.
        f.write("[\n")
        f.write(",\n".join(json.dumps(r, ensure_ascii=False) for r in records))
        f.write("\n]\n")

    return f"{pdf_path.parent.name}/{pdf_path.name}: {len(records)} records, {skipped} skipped"


def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    force = "--force" in sys.argv

    years = sorted(p.name for p in PDFS_DIR.iterdir() if p.is_dir())
    if args:
        years = [y for y in years if y in args]
        force = True

    jobs = []
    for year in years:
        for pdf_path in sorted((PDFS_DIR / year).glob("*.pdf")):
            json_path = OUT_DIR / year / f"{pdf_path.stem}.json"
            if json_path.exists() and not force:
                print(f"skip {year}/{pdf_path.name} (already extracted)")
                continue
            jobs.append((pdf_path, json_path))

    print(f"Extracting {len(jobs)} PDF(s)...")
    with ProcessPoolExecutor() as pool:
        for message in pool.map(extract, *zip(*jobs)) if jobs else []:
            print(" ", message)


if __name__ == "__main__":
    main()
