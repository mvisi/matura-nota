# Extraction

Extracts the result tables from the official QSHA PDFs into JSON.

```sh
uv run python main.py           # extract every year without output yet
uv run python main.py 2025      # re-extract one year
uv run python main.py --force   # re-extract everything
```

Input: `data/pdfs/<year>/{letersi,matematike,gjuhe_e_huaj,lende_me_zgjedhje}.pdf`
Output: `data/out/<year>/<same name>.json`, one result per line:

```json
{"ID": "261417600058", "Lënda": "MATEMATIKË PËR GJIMNAZIN", "Pikë Totale": 56, "Nota e Shkallëzuar": 9.72, "Nota": 10}
```

Rows whose ID is not 12–13 digits (headers) or whose points fall outside 0–60 are skipped and counted.

## Sources (Session I)

| Year | Page |
| ---- | ---- |
| 2026 | https://qsha.gov.al/rezultatet-msh-2026/ |
| 2025 | https://qsha.gov.al/rezultatet-msh-2025/ |
| 2024 | https://qsha.gov.al/rezultatet-e-provimeve-te-matures-shteterore-2024/ |

Exact files:

- 2025: `wp-content/uploads/2025/06/Publikimi-i-Rezultateve-1.pdf` (D1), `…-D2.pdf` (D2), `Publikimi-i-Rezultateve.pdf` (D3), `…-z1.pdf` (Z1)
- 2024: `wp-content/uploads/2024/06/Publikimi-i-Rezultateve-D1.pdf`, `…-Matematike-D2.pdf`, `…-D3.pdf`, `…-Z.pdf`

The QSHA site's firewall sometimes drops automated downloads; retrying after a short pause works.
