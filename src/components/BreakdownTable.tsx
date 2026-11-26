import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Search } from "lucide-react";
import { MAX_POINTS, MIN_SUBJECT_SIZE, TOP_GRADE_SCORE } from "@shared/consts";
import type { Summary } from "@shared/types/types";
import { dec, int, pct, sentenceCase } from "@/lib/format";
import { cn } from "@/lib/utils";

export type BreakdownRow = Summary & { name: string; color: string; display?: string };

type SortKey = "name" | "count" | "mean" | "median" | "passRate" | "excellent";

const COLUMNS: { key: SortKey; label: string; title?: string; numeric?: boolean }[] = [
  { key: "name", label: "Lënda" },
  { key: "count", label: "Nxënës", numeric: true },
  { key: "mean", label: "Mesatarja", numeric: true, title: "Pikët mesatare nga 60" },
  { key: "median", label: "Mediana", numeric: true },
  { key: "passRate", label: "Kaluan", numeric: true, title: "Me ≥ 15 pikë" },
  { key: "excellent", label: "Nota 10", numeric: true, title: `Përqindja me notë 10 (${TOP_GRADE_SCORE}–60 pikë)` },
];

/** Share in the grade-10 band. */
function excellentShare(r: BreakdownRow & { distribution?: number[] }) {
  if (!r.distribution) return 0;
  const top = r.distribution.slice(TOP_GRADE_SCORE).reduce((a, b) => a + b, 0);
  return r.count ? top / r.count : 0;
}

export function BreakdownTable({
  title,
  description,
  rows,
  reference,
  searchable = false,
}: {
  title: string;
  description?: string;
  rows: (BreakdownRow & { distribution?: number[] })[];
  /** National mean, drawn as a reference tick in every range bar. */
  reference?: number;
  searchable?: boolean;
}) {
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 } | null>(null);
  const [query, setQuery] = useState("");
  const [showSmall, setShowSmall] = useState(false);

  const smallCount = rows.filter((r) => r.count < MIN_SUBJECT_SIZE).length;
  const canFilterSmall = searchable && smallCount > 0;

  const visible = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("sq-AL");
    const filtered = rows
      .filter((r) => !canFilterSmall || showSmall || r.count >= MIN_SUBJECT_SIZE || q)
      .filter((r) => !q || r.name.toLocaleLowerCase("sq-AL").includes(q));
    if (!sort) return filtered;

    const value = (r: (typeof rows)[number]) =>
      sort.key === "name" ? 0 : sort.key === "excellent" ? excellentShare(r) : r[sort.key];

    return filtered
      .sort((a, b) =>
        sort.key === "name"
          ? sort.dir * a.name.localeCompare(b.name, "sq-AL")
          : sort.dir * (value(a) - value(b)),
      );
  }, [rows, sort, query, showSmall, canFilterSmall]);

  const toggleSort = (key: SortKey) =>
    setSort((s) => (s?.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: key === "name" ? 1 : -1 }));

  return (
    <section className="card overflow-hidden">
      <header className="flex flex-wrap items-end justify-between gap-3 p-4 sm:p-5">
        <div>
          <h3 className="text-[0.9375rem] font-semibold tracking-tight">{title}</h3>
          {description && <p className="mt-0.5 text-[0.8125rem] text-muted-foreground">{description}</p>}
        </div>
        {searchable && (
          <div className="flex flex-wrap items-center gap-3">
            {canFilterSmall && (
              <label className="flex items-center gap-2 text-xs text-muted-foreground select-none">
                <input
                  type="checkbox"
                  checked={showSmall}
                  onChange={(e) => setShowSmall(e.target.checked)}
                  className="size-3.5 accent-foreground"
                />
                Përfshi lëndët me &lt; {MIN_SUBJECT_SIZE} nxënës ({smallCount})
              </label>
            )}
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Kërko lëndën…"
                aria-label="Kërko lëndën"
                className="h-8 w-48 rounded-lg border border-input bg-background pr-3 pl-8 text-xs outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
          </div>
        )}
      </header>

      <div className="max-h-[32rem] overflow-auto border-t border-border">
        <table className="w-full min-w-[46rem] text-left text-[0.8125rem]">
          <thead className="sticky top-0 z-10 bg-card/95 backdrop-blur">
            <tr className="border-b border-border">
              {COLUMNS.map((c) => (
                <th
                  key={c.key}
                  scope="col"
                  aria-sort={sort?.key === c.key ? (sort.dir === 1 ? "ascending" : "descending") : "none"}
                  className={cn("px-4 py-2.5 font-medium text-muted-foreground", c.numeric && "text-right")}
                >
                  <button
                    type="button"
                    title={c.title}
                    onClick={() => toggleSort(c.key)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
                      sort?.key === c.key && "text-foreground",
                    )}
                  >
                    {c.label}
                    {sort?.key === c.key &&
                      (sort.dir === 1 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
                  </button>
                </th>
              ))}
              <th scope="col" className="px-4 py-2.5 font-medium text-muted-foreground">
                <span title="Gjysma e mesme e nxënësve (p25–p75), vija: mediana, vija e hollë: mesatarja kombëtare">
                  Shpërndarja (0–60)
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r.name} className="border-b border-border transition-colors last:border-0 hover:bg-muted/50">
                <td className="max-w-[18rem] px-4 py-2.5">
                  <span className="flex items-center gap-2">
                    <span className="size-2 shrink-0 rounded-full" style={{ background: r.color }} />
                    <span className="truncate font-medium" title={r.name}>
                      {r.display ?? sentenceCase(r.name)}
                    </span>
                    {r.count < MIN_SUBJECT_SIZE && (
                      <span className="shrink-0 rounded bg-muted px-1 text-[0.625rem] text-muted-foreground">
                        e vogël
                      </span>
                    )}
                  </span>
                </td>
                <td className="tabular px-4 py-2.5 text-right text-muted-foreground">{int(r.count)}</td>
                <td className="tabular px-4 py-2.5 text-right font-semibold">{dec(r.mean)}</td>
                <td className="tabular px-4 py-2.5 text-right">{dec(r.median, r.median % 1 ? 1 : 0)}</td>
                <td className="tabular px-4 py-2.5 text-right">{pct(r.passRate)}</td>
                <td className="tabular px-4 py-2.5 text-right">{pct(excellentShare(r))}</td>
                <td className="px-4 py-2.5">
                  <RangeBar summary={r} color={r.color} reference={reference} />
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                  Asnjë lëndë nuk përputhet me kërkimin.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** p10–p90 track, p25–p75 band, median tick and an optional national-mean reference. */
function RangeBar({ summary: s, color, reference }: { summary: Summary; color: string; reference?: number }) {
  const x = (v: number) => `${(v / MAX_POINTS) * 100}%`;
  return (
    <div
      className="relative h-4 w-40"
      role="img"
      aria-label={`p25 ${s.p25}, mediana ${s.median}, p75 ${s.p75} pikë`}
    >
      <div className="absolute top-1/2 h-px w-full -translate-y-1/2 bg-border" />
      <div
        className="absolute top-1/2 h-[2px] -translate-y-1/2 rounded-full opacity-60"
        style={{ left: x(s.p10), width: x(s.p90 - s.p10), background: color }}
      />
      <div
        className="absolute top-1/2 h-2.5 -translate-y-1/2 rounded-[3px] opacity-35"
        style={{ left: x(s.p25), width: x(Math.max(0.5, s.p75 - s.p25)), background: color }}
      />
      <div
        className="absolute top-1/2 h-3.5 w-[2px] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ left: x(s.median), background: color }}
      />
      {reference !== undefined && (
        <div
          className="absolute top-0 h-full w-px bg-foreground/40"
          style={{ left: x(reference) }}
          title={`Mesatarja kombëtare ${dec(reference)}`}
        />
      )}
    </div>
  );
}
