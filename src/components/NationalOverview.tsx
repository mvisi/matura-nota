import { useMemo } from "react";
import { Award, GraduationCap, Target, Users } from "lucide-react";
import type { ExamKey, YearOverview } from "@shared/types/types";
import { BreakdownTable } from "@/components/BreakdownTable";
import { GradeDistributionChart } from "@/components/charts/GradeDistributionChart";
import { ScoreDistributionChart } from "@/components/charts/ScoreDistributionChart";
import { SpreadChart } from "@/components/charts/SpreadChart";
import { SubjectMeansChart } from "@/components/charts/SubjectMeansChart";
import { TrendChart } from "@/components/charts/TrendChart";
import { YearComparisonChart } from "@/components/charts/YearComparisonChart";
import { InsightStrip } from "@/components/InsightStrip";
import { StatTile, deltaOf, type Delta } from "@/components/ui/stat-tile";
import { useChartTokens } from "@/lib/chart";
import { dec, int, pct, signed } from "@/lib/format";
import { buildInsights } from "@/lib/insights";

type Props = {
  years: YearOverview[];
  year: number;
  examKey: ExamKey | "all";
};

/** Candidate-weighted mean of a per-exam measure. */
function weighted(y: YearOverview, pick: (e: YearOverview["exams"][number]) => number) {
  const total = y.exams.reduce((a, e) => a + e.count, 0);
  return total ? y.exams.reduce((a, e) => a + pick(e) * e.count, 0) / total : 0;
}

function makeDelta(
  current: number,
  previous: number | undefined,
  format: (n: number) => string,
  prevYear: number | undefined,
  opts: Partial<Delta> = {},
  epsilon = 0.05,
): Delta | undefined {
  const d = deltaOf(current, previous, epsilon);
  if (!d || prevYear === undefined) return undefined;
  return { label: format(d.diff), direction: d.direction, context: `nga ${prevYear}`, ...opts };
}

export function NationalOverview({ years, year, examKey }: Props) {
  const t = useChartTokens();
  const current = years.find((y) => y.year === year)!;
  const previous = years.find((y) => y.year === year - 1);
  const exam = examKey === "all" ? undefined : current.exams.find((e) => e.key === examKey);
  const prevExam = examKey === "all" ? undefined : previous?.exams.find((e) => e.key === examKey);

  const insights = useMemo(
    () => buildInsights(current, previous, examKey),
    [current, previous, examKey],
  );

  const tiles = exam
    ? [
        {
          label: "Nxënës",
          icon: <Users />,
          value: int(exam.count),
          hint: exam.code,
          delta: makeDelta(exam.count, prevExam?.count, (d) => `${d > 0 ? "+" : "−"}${int(Math.abs(d))}`, previous?.year, { neutral: true }, 1),
        },
        {
          label: "Nota mesatare",
          icon: <GraduationCap />,
          value: dec(exam.gradeAverage, 2),
          unit: "/ 10",
          delta: makeDelta(exam.gradeAverage, prevExam?.gradeAverage, (d) => signed(d, 2), previous?.year, {}, 0.005),
        },
        {
          label: "Pikët mesatare",
          icon: <Target />,
          value: dec(exam.mean),
          unit: "/ 60",
          hint: `mediana ${dec(exam.median, exam.median % 1 ? 1 : 0)}`,
          delta: makeDelta(exam.mean, prevExam?.mean, (d) => signed(d), previous?.year),
        },
        {
          label: "Kalueshmëria",
          icon: <Award />,
          value: pct(exam.passRate),
          hint: `${int(exam.gradeDistribution[0])} mbetës`,
          delta: makeDelta(exam.passRate * 100, prevExam ? prevExam.passRate * 100 : undefined, (d) => `${signed(d)} pp`, previous?.year),
        },
      ]
    : [
        {
          label: "Kandidatë",
          icon: <Users />,
          value: int(current.candidates),
          hint: `${int(current.fullCandidates)} dhanë të 4 provimet`,
          delta: makeDelta(current.candidates, previous?.candidates, (d) => `${d > 0 ? "+" : "−"}${int(Math.abs(d))}`, previous?.year, { neutral: true }, 1),
        },
        {
          label: "Nota mesatare",
          icon: <GraduationCap />,
          value: dec(weighted(current, (e) => e.gradeAverage), 2),
          unit: "/ 10",
          delta: previous
            ? makeDelta(weighted(current, (e) => e.gradeAverage), weighted(previous, (e) => e.gradeAverage), (d) => signed(d, 2), previous.year, {}, 0.005)
            : undefined,
        },
        {
          label: "Pikët mesatare",
          icon: <Target />,
          value: dec(weighted(current, (e) => e.mean)),
          unit: "/ 60",
          hint: "për provim",
          delta: previous
            ? makeDelta(weighted(current, (e) => e.mean), weighted(previous, (e) => e.mean), (d) => signed(d), previous.year)
            : undefined,
        },
        {
          label: "Kaluan çdo provim",
          icon: <Award />,
          value: pct(current.allPassed / current.candidates),
          hint: `${int(current.candidates - current.allPassed)} mbetës`,
          delta: previous
            ? makeDelta((current.allPassed / current.candidates) * 100, (previous.allPassed / previous.candidates) * 100, (d) => `${signed(d)} pp`, previous.year)
            : undefined,
        },
      ];

  const examRows = current.exams.map((e) => ({
    ...e,
    name: e.title,
    display: e.title,
    color: t.series[e.key],
  }));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {tiles.map((tile) => (
          <StatTile key={tile.label} {...tile} />
        ))}
      </div>

      <InsightStrip insights={insights} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ScoreDistributionChart exams={exam ? [exam] : current.exams} year={year} />
        <YearComparisonChart years={years} examKey={examKey} />
        <TrendChart years={years} examKey={examKey} />
        <GradeDistributionChart years={years} year={year} examKey={examKey} />
        <SpreadChart years={years} year={year} examKey={examKey} />
        {exam && exam.subjects.length > 1 ? (
          <SubjectMeansChart exam={exam} year={year} />
        ) : (
          <SubjectMeansChart
            exam={current.exams.find((e) => e.key === "lende_me_zgjedhje") ?? current.exams[0]}
            year={year}
          />
        )}
      </div>

      {exam ? (
        <BreakdownTable
          title="Të gjitha lëndët"
          description={`${exam.title} · ${year} · rendit sipas çdo kolone`}
          rows={exam.subjects.map((s) => ({ ...s, color: t.series[exam.key] }))}
          reference={exam.mean}
          searchable={exam.subjects.length > 6}
        />
      ) : (
        <BreakdownTable
          title="Krahasimi i provimeve"
          description={`Treguesit kryesorë për çdo provim · ${year}`}
          rows={examRows}
        />
      )}
    </div>
  );
}
