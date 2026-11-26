# Matura Nota

I got tired of downloading the official grade PDFs or using super slow apps, so I built my own version.

Its main feature is the nearly instant student search, even under heavy load. Student results are split into small
static files grouped by ID prefix, so a lookup downloads the data of a few hundred candidates instead of the whole
country — fast even on slow connections.

On top of that it shows national statistics and per-student context — rank, percentile, comparison with the national
and own-subject average — which I could not find anywhere else.

## What's inside

- **Three years of data: 2024, 2025 and 2026** (Session I, ~26 000 candidates and ~100 000 results per year), taken
  from the official lists published by [QSHA](https://qsha.gov.al/).
- **National view** per year and per exam: score and grade distributions, year-over-year comparison, trends across
  years, spread (p10/p25/median/p75/p90), averages by sub-subject, a sortable/searchable breakdown table and
  auto-generated key findings.
- **Student view**: enter a 12-digit ID (the year is detected from the first two digits). Shows points and grades,
  national rank and "top X%", position inside your own sub-subject (e.g. English B2), overall rank by total points,
  your position on the distribution, and how the same points would have ranked in the other years.
- Light and dark themes, shareable URLs (`?viti=2025&provimi=matematike`, `?id=…`), a table view for every chart,
  responsive down to phone width.

## Development

```sh
bun install
bun run dev        # http://localhost:5173
bun run test       # vitest
bun run build      # type-check + static build in dist/
```

## Data pipeline

```
scripts/extraction/data/pdfs/<year>/<exam>.pdf     official PDFs
        │  bun run data:extract   (Python + pdfplumber, see scripts/extraction/README.md)
        ▼
scripts/extraction/data/out/<year>/<exam>.json     one row per result
        │  bun run data:prepare   (scripts/prepare-data.ts)
        ▼
public/data/index.json                             available years
public/data/<year>.json                            national aggregates (~30 KB per year)
public/data/students/<id-prefix>.json              compact student shards
```

Exam file names are fixed: `letersi` (D1), `matematike` (D2), `gjuhe_e_huaj` (D3), `lende_me_zgjedhje` (Z1).

To add a new year: drop the four PDFs into `scripts/extraction/data/pdfs/<year>/`, then run `bun run data:refresh`.

Student shards store only `[exam, subject, points, scaledGrade, grade]` per result. Ranks and percentiles are computed
in the browser from the year's distributions (`shared/utils/student.ts`), which keeps all three years at ~9 MB instead
of ~34 MB for a single year previously.

## Notes on the data

- Pass = at least 15 / 60 points (grade 5). The points → grade bands are identical for every exam in 2024–2026.
- Some 2024 candidates have 13-digit IDs; they are included.
- In 2025, 45 "Teknologji Informacioni" results from a single school were published on a 0–100 scale and are excluded
  from the 0–60 statistics.
- "Top X%" is the share of candidates of the same exam and year with the same or more points.

This is an independent project and not affiliated with QSHA or the Ministry of Education.
