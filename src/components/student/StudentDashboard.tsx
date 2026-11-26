import { useState } from "react";
import {
  ArrowLeft,
  Award,
  Check,
  CheckCircle2,
  GraduationCap,
  Link2,
  Sigma,
  Trophy,
  XCircle,
} from "lucide-react";
import { MAX_POINTS } from "@shared/consts";
import type { StudentExamStats, StudentStats, YearOverview } from "@shared/types/types";
import { standingInDistribution } from "@shared/utils/statistics";
import { ComparisonChart, PercentileChart, PositionChart } from "@/components/student/StudentCharts";
import { StatTile } from "@/components/ui/stat-tile";
import { useChartTokens } from "@/lib/chart";
import { dec, int, pct, sentenceCase, signed, topLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

type Props = {
  student: StudentStats;
  years: YearOverview[];
  onBack: () => void;
};

function buildSummary(s: StudentStats): string[] {
  const lines: string[] = [];
  const above = s.exams.filter((e) => e.points > e.nationalMean).length;

  if (s.overallTopShare !== undefined) {
    lines.push(
      `Me ${s.totalPoints} pikë gjithsej jeni në ${topLabel(s.overallTopShare).toLowerCase()} të kandidatëve që dhanë të katër provimet.`,
    );
  }
  if (s.exams.length > 1) {
    lines.push(`Jeni mbi mesataren kombëtare në ${above} nga ${s.exams.length} provime.`);
  }
  if (s.bestExam) {
    lines.push(
      `Rezultati juaj më i fortë, krahasuar me të tjerët, është në ${s.bestExam.examShort.toLowerCase()} (${topLabel(s.bestExam.topShare).toLowerCase()}).`,
    );
  }
  if (s.worstExam && s.worstExam !== s.bestExam) {
    const diff = s.worstExam.points - s.worstExam.nationalMean;
    lines.push(
      diff < 0
        ? `Hapësira më e madhe për përmirësim: ${s.worstExam.examShort.toLowerCase()}, ${dec(Math.abs(diff))} pikë nën mesataren.`
        : `Edhe provimi juaj më i dobët (${s.worstExam.examShort.toLowerCase()}) është ${dec(diff)} pikë mbi mesataren.`,
    );
  }
  return lines;
}

export function StudentDashboard({ student, years, onBack }: Props) {
  const overview = years.find((y) => y.year === student.year)!;
  const allPassed = student.failedExamsCount === 0;
  const [copied, setCopied] = useState(false);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="mb-3 inline-flex items-center gap-1.5 rounded-md text-[0.8125rem] font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="size-4" />
            Analiza kombëtare
          </button>
          <p className="eyebrow">Rezultatet e kandidatit · Matura {student.year}</p>
          <h1 className="mt-1 font-mono text-2xl font-semibold tracking-tight sm:text-3xl">{student.id}</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={copyLink}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-input bg-card px-3 text-xs font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
          >
            {copied ? <Check className="size-3.5" /> : <Link2 className="size-3.5" />}
            {copied ? "U kopjua" : "Kopjo linkun"}
          </button>
          <span
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold",
              allPassed ? "bg-good/10 text-good-text" : "bg-critical/10 text-critical-text",
            )}
          >
            {allPassed ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4" />}
            {allPassed ? "Kaloi të gjitha provimet" : `Mbeti në ${student.failedExamsCount} provim`}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatTile
          label="Nota mesatare"
          icon={<GraduationCap />}
          value={dec(student.averageGrade, 2)}
          unit="/ 10"
          hint={`mesatare e ${student.exams.length} notave të shkallëzuara`}
        />
        <StatTile
          label="Pikët totale"
          icon={<Sigma />}
          value={int(student.totalPoints)}
          unit={`/ ${student.exams.length * MAX_POINTS}`}
          hint={
            student.overallRank !== undefined
              ? `#${int(student.overallRank)} nga ${int(overview.fullCandidates)} · ${topLabel(student.overallTopShare!)}`
              : `${dec(student.averagePoints)} pikë për provim`
          }
        />
        <StatTile
          label="Provime të kaluara"
          icon={<Award />}
          value={student.passedExamsCount}
          unit={`/ ${student.exams.length}`}
          hint={allPassed ? "Asnjë provim i mbetur" : `${student.failedExamsCount} nën 15 pikë`}
        />
        <StatTile
          label="Provimi më i fortë"
          icon={<Trophy />}
          value={<span className="text-xl sm:text-2xl">{student.bestExam?.examShort ?? "—"}</span>}
          hint={student.bestExam ? `${student.bestExam.points} pikë · ${topLabel(student.bestExam.topShare)}` : undefined}
        />
      </div>

      <section className="card p-4 sm:p-5" aria-label="Përmbledhje">
        <ul className="grid gap-2 text-sm leading-relaxed text-foreground sm:grid-cols-2">
          {buildSummary(student).map((line) => (
            <li key={line} className="flex gap-2">
              <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-muted-foreground/60" />
              {line}
            </li>
          ))}
        </ul>
      </section>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        {student.exams.map((e) => (
          <ExamResultCard key={e.examKey} exam={e} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <ComparisonChart student={student} />
        </div>
        <div className="lg:col-span-2">
          <PercentileChart student={student} />
        </div>
      </div>

      <PositionChart student={student} overview={overview} />

      {years.length > 1 && <OtherYearsTable student={student} years={years} />}
    </div>
  );
}

function ExamResultCard({ exam: e }: { exam: StudentExamStats }) {
  const t = useChartTokens();
  const color = t.series[e.examKey];
  const diff = e.points - e.nationalMean;

  return (
    <article className="card relative overflow-hidden p-4">
      <span aria-hidden className="absolute inset-x-0 top-0 h-[3px]" style={{ background: color }} />
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold">{e.examTitle}</h3>
          <p className="truncate text-xs text-muted-foreground" title={e.subject}>
            {sentenceCase(e.subject)}
          </p>
        </div>
        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[0.6875rem] font-semibold",
            e.passed ? "bg-good/10 text-good-text" : "bg-critical/10 text-critical-text",
          )}
        >
          {e.passed ? <CheckCircle2 className="size-3" /> : <XCircle className="size-3" />}
          {e.passed ? "Kaluar" : "Mbetur"}
        </span>
      </div>

      <div className="mt-4 flex items-end justify-between gap-2">
        <div className="flex items-baseline gap-1">
          <span className="text-3xl leading-none font-semibold tracking-tight">{e.points}</span>
          <span className="text-sm text-muted-foreground">/ 60</span>
        </div>
        <div className="text-right">
          <div className="text-xl leading-none font-semibold">{e.roundedGrade}</div>
          <div className="mt-1 text-[0.6875rem] text-muted-foreground">nota · {dec(e.grade, 2)}</div>
        </div>
      </div>

      {/* Percentile meter: fill = share of candidates below. */}
      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="font-medium">{topLabel(e.topShare)}</span>
          <span className="tabular text-muted-foreground">
            #{int(e.rank)} / {int(e.examCount)}
          </span>
        </div>
        <div
          className="relative h-2 overflow-hidden rounded-full"
          style={{ background: `color-mix(in oklab, ${color} 16%, transparent)` }}
          role="meter"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(e.betterThan * 100)}
          aria-label={`Më mirë se ${pct(e.betterThan, 0)} e kandidatëve`}
        >
          <div className="h-full rounded-full" style={{ width: `${e.betterThan * 100}%`, background: color }} />
        </div>
        <p className="mt-1.5 text-xs text-muted-foreground">Më mirë se {pct(e.betterThan, 0)} e kandidatëve</p>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3 text-xs">
        <div>
          <dt className="text-muted-foreground">Ndaj mesatares</dt>
          <dd className={cn("tabular font-semibold", diff >= 0 ? "text-good-text" : "text-critical-text")}>
            {signed(diff)} pikë
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Në lëndën tuaj</dt>
          <dd className="tabular font-semibold">
            {topLabel(e.subjectTopShare)}
            <span className="font-normal text-muted-foreground"> · {int(e.subjectCount)}</span>
          </dd>
        </div>
      </dl>
    </article>
  );
}

function OtherYearsTable({ student, years }: { student: StudentStats; years: YearOverview[] }) {
  const t = useChartTokens();
  const sorted = [...years].sort((a, b) => b.year - a.year);

  return (
    <section className="card overflow-hidden">
      <header className="p-4 sm:p-5">
        <h3 className="text-[0.9375rem] font-semibold tracking-tight">Po të kishit dhënë provimin në një vit tjetër</h3>
        <p className="mt-0.5 text-[0.8125rem] text-muted-foreground">
          Pozicioni që do të kishin të njëjtat pikë kundrejt kandidatëve të çdo viti — provimet ndryshojnë, ndaj
          krahasimi është orientues.
        </p>
      </header>
      <div className="overflow-x-auto border-t border-border">
        <table className="w-full min-w-[32rem] text-left text-[0.8125rem]">
          <thead>
            <tr className="border-b border-border">
              <th scope="col" className="px-4 py-2.5 font-medium text-muted-foreground">Provimi</th>
              <th scope="col" className="px-4 py-2.5 text-right font-medium text-muted-foreground">Pikë</th>
              {sorted.map((y) => (
                <th key={y.year} scope="col" className="px-4 py-2.5 text-right font-medium text-muted-foreground">
                  {y.year}
                  {y.year === student.year && <span className="ml-1 text-[0.6875rem] font-normal">(juaji)</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {student.exams.map((e) => (
              <tr key={e.examKey} className="border-b border-border last:border-0">
                <td className="px-4 py-2.5">
                  <span className="flex items-center gap-2 font-medium">
                    <span className="size-2 rounded-full" style={{ background: t.series[e.examKey] }} />
                    {e.examShort}
                  </span>
                </td>
                <td className="tabular px-4 py-2.5 text-right">{e.points}</td>
                {sorted.map((y) => {
                  const dist = y.exams.find((x) => x.key === e.examKey)?.distribution;
                  const s = dist ? standingInDistribution(e.points, dist) : undefined;
                  return (
                    <td
                      key={y.year}
                      className={cn(
                        "tabular px-4 py-2.5 text-right",
                        y.year === student.year ? "font-semibold" : "text-muted-foreground",
                      )}
                    >
                      {s ? topLabel(s.topShare) : "—"}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
