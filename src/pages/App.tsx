import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { AlertTriangle, Monitor, Moon, Sun } from "lucide-react";
import { EXAMS, SOURCE_URL } from "@shared/consts";
import type { DataIndex, ExamKey, StudentStats, YearOverview } from "@shared/types/types";
import { NationalOverview } from "@/components/NationalOverview";
import { StudentSearch } from "@/components/StudentSearch";
import { StudentDashboard } from "@/components/student/StudentDashboard";
import { Segmented } from "@/components/ui/segmented";
import { useChartTokens } from "@/lib/chart";
import { loadAllYears, loadIndex, loadStudent, StudentNotFoundError } from "@/lib/data";
import { int } from "@/lib/format";
import { useTheme, type ThemePreference } from "@/lib/theme";
import { cn } from "@/lib/utils";

type ExamFilter = ExamKey | "all";

const isExamKey = (v: string | null): v is ExamKey => EXAMS.some((e) => e.key === v);

export const App = () => {
  const [params, setParams] = useSearchParams();
  const [index, setIndex] = useState<DataIndex | null>(null);
  const [years, setYears] = useState<YearOverview[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [student, setStudent] = useState<StudentStats | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const idParam = params.get("id") ?? "";
  const yearParam = Number(params.get("viti"));
  const examParam = params.get("provimi");
  const year = index?.years.includes(yearParam) ? yearParam : (index?.latest ?? 0);
  const examKey: ExamFilter = isExamKey(examParam) ? examParam : "all";

  const update = useCallback(
    (patch: Record<string, string | null>) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [k, v] of Object.entries(patch)) {
            if (v === null || v === "") next.delete(k);
            else next.set(k, v);
          }
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  useEffect(() => {
    loadIndex()
      .then(async (idx) => {
        setIndex(idx);
        setYears(await loadAllYears(idx));
      })
      .catch((err) => {
        console.error(err);
        setLoadError("Nuk u mundësua ngarkimi i të dhënave të provimit.");
      });
  }, []);

  // Load the student whenever ?id= changes (including the initial URL).
  useEffect(() => {
    if (!index) return;
    if (!idParam) {
      setStudent(null);
      return;
    }
    let cancelled = false;
    setSearching(true);
    setSearchError(null);
    loadStudent(idParam, index)
      .then((s) => !cancelled && setStudent(s))
      .catch((err) => {
        if (cancelled) return;
        setStudent(null);
        setSearchError(err instanceof StudentNotFoundError ? err.message : "Ndodhi një gabim gjatë kërkimit.");
      })
      .finally(() => !cancelled && setSearching(false));
    return () => {
      cancelled = true;
    };
  }, [idParam, index]);

  useEffect(() => {
    if (student) window.scrollTo({ top: 0, behavior: "smooth" });
  }, [student]);

  if (loadError) return <FullScreenError message={loadError} />;
  if (!index || years.length === 0) return <FullScreenLoading />;

  const current = years.find((y) => y.year === year)!;

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main className="mx-auto max-w-7xl px-4 pt-6 pb-16 sm:px-6 lg:px-8">
        {student ? (
          <>
            <div className="mb-6 sm:max-w-xl">
              <StudentSearch
                compact
                initial={idParam}
                loading={searching}
                error={searchError}
                years={index.years}
                onSearch={(id) => update({ id })}
              />
            </div>
            <StudentDashboard student={student} years={years} onBack={() => update({ id: null })} />
          </>
        ) : (
          <>
            <section className="mb-6 grid gap-6 lg:grid-cols-[1fr_minmax(0,26rem)] lg:items-end">
              <div>
                <p className="eyebrow">Matura Shtetërore · Shqipëri</p>
                <h1 className="mt-2 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                  Si shkoi Matura {year}?
                </h1>
                <p className="mt-3 max-w-2xl text-[0.9375rem] leading-relaxed text-pretty text-muted-foreground">
                  Analizë e plotë e {int(current.exams.reduce((a, e) => a + e.count, 0))} rezultateve zyrtare të{" "}
                  {int(current.candidates)} kandidatëve, me krahasime me vitet{" "}
                  {index.years.filter((y) => y !== year).sort().join(" dhe ")}. Kërkoni ID-në tuaj për të parë ku
                  qëndroni.
                </p>
              </div>
              <StudentSearch
                initial={idParam}
                loading={searching}
                error={searchError}
                years={index.years}
                onSearch={(id) => update({ id })}
              />
            </section>

            <FilterBar
              years={index.years}
              year={year}
              examKey={examKey}
              onYear={(y) => update({ viti: y === index.latest ? null : String(y) })}
              onExam={(k) => update({ provimi: k === "all" ? null : k })}
            />

            <div className="mt-6">
              <NationalOverview years={years} year={year} examKey={examKey} />
            </div>
          </>
        )}
      </main>

      <SiteFooter index={index} />
    </div>
  );
};

function SiteHeader() {
  const { preference, setPreference } = useTheme();
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <a href={import.meta.env.BASE_URL} className="flex items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Logo />
          <span className="text-[0.9375rem] font-semibold tracking-tight">Matura Nota</span>
        </a>
        <Segmented<ThemePreference>
          label="Tema"
          value={preference}
          onChange={setPreference}
          options={[
            { value: "light", label: <Sun className="size-3.5" />, title: "E çelët" },
            { value: "system", label: <Monitor className="size-3.5" />, title: "Sipas sistemit" },
            { value: "dark", label: <Moon className="size-3.5" />, title: "E errët" },
          ]}
        />
      </div>
    </header>
  );
}

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="size-7" aria-hidden>
      <rect width="32" height="32" rx="8" className="fill-foreground" />
      <rect x="7" y="17" width="4" height="8" rx="1.5" fill="#84b9f3" />
      <rect x="14" y="11" width="4" height="14" rx="1.5" fill="#338ced" />
      <rect x="21" y="7" width="4" height="18" rx="1.5" className="fill-background" />
    </svg>
  );
}

function FilterBar({
  years,
  year,
  examKey,
  onYear,
  onExam,
}: {
  years: number[];
  year: number;
  examKey: ExamFilter;
  onYear: (y: number) => void;
  onExam: (k: ExamFilter) => void;
}) {
  const t = useChartTokens();
  const tabs: { key: ExamFilter; label: string; color?: string }[] = [
    { key: "all", label: "Të gjitha" },
    ...EXAMS.map((e) => ({ key: e.key, label: e.short, color: t.series[e.key] })),
  ];

  return (
    <div className="sticky top-14 z-30 -mx-4 border-b border-border bg-background/85 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Segmented
          label="Viti"
          size="md"
          value={year}
          onChange={onYear}
          options={[...years].sort().map((y) => ({ value: y, label: String(y) }))}
        />
        <span aria-hidden className="hidden h-6 w-px bg-border sm:block" />
        <nav aria-label="Provimi" className="scrollbar-none -mx-1 flex min-w-0 flex-1 items-center gap-1 overflow-x-auto px-1">
          {tabs.map((tab) => {
            const active = tab.key === examKey;
            return (
              <button
                key={tab.key}
                type="button"
                aria-pressed={active}
                onClick={() => onExam(tab.key)}
                className={cn(
                  "inline-flex h-8 shrink-0 items-center gap-2 rounded-full border px-3 text-[0.8125rem] font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground",
                )}
              >
                {tab.color && <span className="size-2 rounded-full" style={{ background: tab.color }} />}
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

function SiteFooter({ index }: { index: DataIndex }) {
  const generated = new Date(index.generatedAt).toLocaleDateString("sq-AL", { dateStyle: "long" });
  return (
    <footer className="border-t border-border">
      <div className="mx-auto grid max-w-7xl gap-4 px-4 py-8 text-xs leading-relaxed text-muted-foreground sm:grid-cols-2 sm:px-6 lg:px-8">
        <p>
          Burimi: listat zyrtare të rezultateve (Sesioni I) të publikuara nga{" "}
          <a href={SOURCE_URL} className="text-link underline-offset-2 hover:underline" target="_blank" rel="noreferrer">
            Qendra e Shërbimeve Arsimore
          </a>{" "}
          për vitet {[...index.years].sort().join(", ")}. Të dhënat janë anonime: çdo kandidat identifikohet vetëm me ID-në e
          provimit. Përditësuar më {generated}.
        </p>
        <p>
          Kalimi = të paktën 15 nga 60 pikë (nota 5). Renditja llogaritet ndaj të gjithë kandidatëve të të njëjtit provim
          dhe viti; “Top X%” = përqindja e kandidatëve me të njëjtat ose më shumë pikë. Projekt i pavarur, jo zyrtar.
        </p>
      </div>
    </footer>
  );
}

function FullScreenLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="flex flex-col items-center gap-3 text-sm text-muted-foreground">
        <div className="size-6 animate-spin rounded-full border-2 border-foreground border-t-transparent" />
        Duke ngarkuar…
      </div>
    </div>
  );
}

function FullScreenError({ message }: { message: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="card w-full max-w-md p-6">
        <div className="mb-2 flex items-center gap-2 font-semibold">
          <AlertTriangle className="size-4 text-critical" />
          Gabim
        </div>
        <p className="mb-5 text-sm text-muted-foreground">{message}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="h-9 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground"
        >
          Provo përsëri
        </button>
      </div>
    </div>
  );
}
