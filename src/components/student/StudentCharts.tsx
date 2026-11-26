import { useMemo, useState } from "react";
import { MAX_POINTS, PASSING_SCORE } from "@shared/consts";
import type { StudentExamStats, StudentStats, YearOverview } from "@shared/types/types";
import { toShares } from "@shared/utils/statistics";
import { ChartCard, Legend } from "@/components/ui/chart-card";
import { Segmented } from "@/components/ui/segmented";
import {
  barRadius,
  baseOption,
  categoryAxis,
  tooltip,
  tooltipHtml,
  useChart,
  useChartTokens,
  axisPct,
  valueAxis,
} from "@/lib/chart";
import { dec, int, pct, sentenceCase, signed, topLabel } from "@/lib/format";

/** My points per exam (exam color) against the national and sub-subject means (neutral). */
export function ComparisonChart({ student }: { student: StudentStats }) {
  const t = useChartTokens();
  const exams = student.exams;
  const showSubject = exams.some((e) => Math.abs(e.subjectMean - e.nationalMean) > 0.05);

  const option = useMemo(
    () => ({
      ...baseOption(t),
      grid: { left: 8, right: 8, top: 24, bottom: 8, containLabel: true },
      tooltip: tooltip(t, {
        trigger: "axis",
        axisPointer: { type: "shadow", shadowStyle: { color: t.dark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.035)" } },
        formatter: (params: { dataIndex: number }[]) => {
          const e = exams[params[0]?.dataIndex ?? 0];
          return tooltipHtml(
            e.examTitle,
            [
              { color: t.series[e.examKey], label: "pikët e mia", value: `${e.points} pikë`, strong: true },
              { color: t.reference, label: "mesatarja kombëtare", value: dec(e.nationalMean), note: signed(e.points - e.nationalMean) },
              ...(showSubject
                ? [{ color: t.axis, label: sentenceCase(e.subject), value: dec(e.subjectMean), note: signed(e.points - e.subjectMean) }]
                : []),
            ],
            t,
          );
        },
      }),
      xAxis: categoryAxis(t, exams.map((e) => e.examShort), { axisLabel: { color: t.text, fontSize: 12 } }),
      yAxis: valueAxis(t, { min: 0, max: MAX_POINTS, interval: 15 }),
      series: [
        {
          name: "Pikët e mia",
          type: "bar",
          barMaxWidth: 24,
          barGap: "15%",
          data: exams.map((e) => ({ value: e.points, itemStyle: { color: t.series[e.examKey] } })),
          itemStyle: { borderRadius: barRadius() },
          label: { show: true, position: "top", color: t.text, fontSize: 12, fontWeight: 600 },
        },
        {
          name: "Mesatarja kombëtare",
          type: "bar",
          barMaxWidth: 24,
          data: exams.map((e) => Math.round(e.nationalMean * 10) / 10),
          itemStyle: { color: t.reference, borderRadius: barRadius() },
        },
        ...(showSubject
          ? [
              {
                name: "Mesatarja e lëndës",
                type: "bar",
                barMaxWidth: 24,
                data: exams.map((e) => Math.round(e.subjectMean * 10) / 10),
                itemStyle: { color: t.axis, borderRadius: barRadius(), opacity: 0.7 },
              },
            ]
          : []),
        {
          // Pass mark.
          type: "line",
          data: [],
          markLine: {
            silent: true,
            symbol: "none",
            lineStyle: { color: t.critical, width: 1, type: "dashed", opacity: 0.7 },
            label: { formatter: `Pragu ${PASSING_SCORE}`, color: t.textMuted, fontSize: 10, position: "insideEndTop" },
            data: [{ yAxis: PASSING_SCORE }],
          },
        },
      ],
    }),
    [exams, t, showSubject],
  );

  const ref = useChart(option);

  return (
    <ChartCard
      title="Krahasimi me mesataren"
      description="Pikët tuaja përballë mesatares kombëtare në çdo provim"
      legend={
        <Legend
          items={[
            ...exams.map((e) => ({ label: e.examShort, color: t.series[e.examKey], shape: "rect" as const })),
            { label: "Mesatarja kombëtare", color: t.reference, shape: "rect" },
            ...(showSubject ? [{ label: "Mesatarja e lëndës suaj", color: t.axis, shape: "rect" as const }] : []),
          ]}
        />
      }
      table={{
        columns: ["Provimi", "Pikët e mia", "Mesatarja kombëtare", "Mesatarja e lëndës"],
        numeric: [1, 2, 3],
        rows: exams.map((e) => [e.examShort, e.points, dec(e.nationalMean), dec(e.subjectMean)]),
      }}
    >
      <div ref={ref} className="size-full" />
    </ChartCard>
  );
}

/** Share of candidates each result beats, with the national midpoint as reference. */
export function PercentileChart({ student }: { student: StudentStats }) {
  const t = useChartTokens();
  const ordered = useMemo(() => [...student.exams].reverse(), [student]);

  const option = useMemo(
    () => ({
      ...baseOption(t),
      grid: { left: 8, right: 64, top: 22, bottom: 8, containLabel: true },
      tooltip: tooltip(t, {
        trigger: "item",
        formatter: (p: { dataIndex: number }) => {
          const e = ordered[p.dataIndex];
          return tooltipHtml(
            e.examTitle,
            [
              { color: t.series[e.examKey], label: "e kandidatëve kanë më pak pikë", value: pct(e.betterThan), strong: true },
              { label: "renditja", value: `#${int(e.rank)}`, note: `nga ${int(e.examCount)}` },
              { label: "pozicioni", value: topLabel(e.topShare) },
            ],
            t,
          );
        },
      }),
      xAxis: valueAxis(t, {
        min: 0,
        max: 1,
        interval: 0.25,
        axisLabel: { color: t.textMuted, fontSize: 11, formatter: axisPct },
      }),
      yAxis: categoryAxis(t, ordered.map((e) => e.examShort), {
        axisLine: { show: false },
        axisLabel: { color: t.text, fontSize: 12 },
      }),
      series: [
        {
          type: "bar",
          barMaxWidth: 18,
          showBackground: true,
          backgroundStyle: { color: t.grid, borderRadius: 4 },
          data: ordered.map((e) => ({ value: e.betterThan, itemStyle: { color: t.series[e.examKey] } })),
          itemStyle: { borderRadius: barRadius(true) },
          label: {
            show: true,
            position: "right",
            formatter: (p: { dataIndex: number }) => topLabel(ordered[p.dataIndex].topShare),
            color: t.text,
            fontSize: 11,
            fontWeight: 600,
          },
          markLine: {
            silent: true,
            symbol: "none",
            lineStyle: { color: t.textMuted, width: 1, type: "dashed" },
            label: { formatter: "Mesi", color: t.textMuted, fontSize: 10, position: "end" },
            data: [{ xAxis: 0.5 }],
          },
        },
      ],
    }),
    [ordered, t],
  );

  const ref = useChart(option);

  return (
    <ChartCard
      title="Pozicioni kombëtar"
      description="Përqindja e kandidatëve që morën më pak pikë se ju"
      table={{
        columns: ["Provimi", "Më mirë se", "Renditja", "Pozicioni"],
        numeric: [1, 2],
        rows: student.exams.map((e) => [e.examShort, pct(e.betterThan), `#${int(e.rank)} / ${int(e.examCount)}`, topLabel(e.topShare)]),
      }}
      height="min-h-56"
    >
      <div ref={ref} className="size-full" />
    </ChartCard>
  );
}

/** Where the student's score sits in the national (or own-subject) distribution. */
export function PositionChart({ student, overview }: { student: StudentStats; overview: YearOverview }) {
  const t = useChartTokens();
  const [examKey, setExamKey] = useState(student.exams[0]?.examKey);
  const [scope, setScope] = useState<"national" | "subject">("national");

  const mine: StudentExamStats | undefined = student.exams.find((e) => e.examKey === examKey);
  const exam = overview.exams.find((e) => e.key === examKey);
  const subject = exam?.subjects.find((s) => s.name === mine?.subject);
  const hasSubjectScope = !!subject && (exam?.subjects.length ?? 0) > 1;
  const activeScope = hasSubjectScope ? scope : "national";
  const dist = activeScope === "subject" && subject ? subject.distribution : exam?.distribution ?? [];
  const shares = useMemo(() => toShares(dist), [dist]);

  const option = useMemo(() => {
    if (!mine || !exam) return null;
    const color = t.series[mine.examKey];
    const p = mine.points;
    const below = shares.map((v, i) => (i <= p ? v : null));
    const above = shares.map((v, i) => (i >= p ? v : null));
    const total = dist.reduce((a, b) => a + b, 0);

    return {
      ...baseOption(t),
      grid: { left: 8, right: 16, top: 28, bottom: 8, containLabel: true },
      tooltip: tooltip(t, {
        trigger: "axis",
        formatter: (params: { dataIndex: number }[]) => {
          const x = params[0]?.dataIndex ?? 0;
          return tooltipHtml(
            `${x} pikë${x === p ? " · rezultati juaj" : ""}`,
            [{ color, label: "e nxënësve", value: pct(shares[x], 2), note: `${int(dist[x])} nga ${int(total)}` }],
            t,
          );
        },
      }),
      xAxis: categoryAxis(
        t,
        Array.from({ length: MAX_POINTS + 1 }, (_, i) => i),
        { boundaryGap: false, axisLabel: { color: t.textMuted, fontSize: 11, interval: 9 } },
      ),
      yAxis: valueAxis(t, {
        axisLabel: { color: t.textMuted, fontSize: 11, formatter: axisPct },
      }),
      series: [
        {
          name: "below",
          type: "line",
          data: below,
          smooth: false,
          showSymbol: false,
          lineStyle: { width: 2, color },
          areaStyle: { color, opacity: 0.28 },
          emphasis: { disabled: true },
          markLine: {
            silent: true,
            symbol: ["none", "circle"],
            symbolSize: 8,
            lineStyle: { color: t.text, width: 1.5, type: "solid" },
            label: {
              formatter: `Ju · ${p} pikë`,
              color: t.text,
              fontSize: 11,
              fontWeight: 600,
              position: "end",
            },
            data: [{ xAxis: p }],
          },
        },
        {
          name: "above",
          type: "line",
          data: above,
          smooth: false,
          showSymbol: false,
          lineStyle: { width: 2, color },
          areaStyle: { color, opacity: 0.07 },
          emphasis: { disabled: true },
        },
      ],
    };
  }, [mine, exam, shares, dist, t]);

  const ref = useChart(option);

  if (!mine || !exam) return null;
  const standing = activeScope === "subject" ? mine.subjectTopShare : mine.topShare;
  const rank = activeScope === "subject" ? mine.subjectRank : mine.rank;
  const count = activeScope === "subject" ? mine.subjectCount : mine.examCount;

  return (
    <ChartCard
      title="Ku qëndroni në shpërndarje"
      description={
        <>
          Zona e mbushur: nxënësit me rezultat deri te juaji ·{" "}
          <span className="font-medium text-foreground">
            {topLabel(standing)} · #{int(rank)} nga {int(count)}
          </span>
        </>
      }
      actions={
        <>
          {hasSubjectScope && (
            <Segmented
              label="Krahaso me"
              value={activeScope}
              onChange={setScope}
              options={[
                { value: "national", label: "Kombëtar" },
                { value: "subject", label: "Lënda ime", title: sentenceCase(mine.subject) },
              ]}
            />
          )}
          <Segmented
            label="Provimi"
            value={examKey!}
            onChange={setExamKey}
            options={student.exams.map((e) => ({ value: e.examKey, label: e.examShort }))}
          />
        </>
      }
      table={{
        columns: ["Pikë", "Nxënës", "%"],
        numeric: [0, 1, 2],
        rows: dist.map((c, i) => [i === mine.points ? `${i} (ju)` : i, int(c), pct(shares[i], 2)]),
      }}
      height="min-h-72 sm:min-h-80"
    >
      <div ref={ref} className="size-full" />
    </ChartCard>
  );
}
