import { useMemo } from "react";
import { GRADES } from "@shared/consts";
import type { ExamKey, YearOverview } from "@shared/types/types";
import { toShares } from "@shared/utils/statistics";
import { ChartCard, Legend } from "@/components/ui/chart-card";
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
  yearColor,
} from "@/lib/chart";
import { int, pct } from "@/lib/format";

type Series = { id: string; label: string; color: string; counts: number[] };

/**
 * Official grades 4–10. With every exam selected the bars are the four exams of one year;
 * with one exam selected they are that exam across the available years.
 */
export function GradeDistributionChart({
  years,
  year,
  examKey,
}: {
  years: YearOverview[];
  year: number;
  examKey: ExamKey | "all";
}) {
  const t = useChartTokens();
  const yearList = years.map((y) => y.year);

  const series: Series[] = useMemo(() => {
    if (examKey === "all") {
      const current = years.find((y) => y.year === year);
      return (current?.exams ?? []).map((e) => ({
        id: e.key,
        label: e.short,
        color: t.series[e.key],
        counts: e.gradeDistribution,
      }));
    }
    return years.flatMap((y) => {
      const e = y.exams.find((x) => x.key === examKey);
      return e
        ? [{ id: String(y.year), label: String(y.year), color: yearColor(t, y.year, yearList), counts: e.gradeDistribution }]
        : [];
    });
  }, [years, year, examKey, t, yearList]);

  const option = useMemo(
    () => ({
      ...baseOption(t),
      grid: { left: 8, right: 8, top: 16, bottom: 8, containLabel: true },
      tooltip: tooltip(t, {
        trigger: "axis",
        axisPointer: { type: "shadow", shadowStyle: { color: t.dark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.035)" } },
        formatter: (params: { dataIndex: number }[]) => {
          const i = params[0]?.dataIndex ?? 0;
          return tooltipHtml(
            `Nota ${GRADES[i]}${GRADES[i] === 4 ? " · mbetës" : ""}`,
            series.map((s) => ({
              color: s.color,
              label: s.label,
              value: pct(s.counts[i] / s.counts.reduce((a, b) => a + b, 0)),
              note: `${int(s.counts[i])} nxënës`,
            })),
            t,
          );
        },
      }),
      xAxis: categoryAxis(t, GRADES.map((g) => `Nota ${g}`)),
      yAxis: valueAxis(t, {
        axisLabel: { color: t.textMuted, fontSize: 11, formatter: axisPct },
      }),
      series: series.map((s) => ({
        name: s.label,
        type: "bar",
        data: toShares(s.counts),
        barMaxWidth: 16,
        barGap: "20%",
        barCategoryGap: "28%",
        itemStyle: { color: s.color, borderRadius: barRadius() },
        emphasis: { itemStyle: { opacity: 0.85 } },
      })),
    }),
    [series, t],
  );

  const ref = useChart(option);

  return (
    <ChartCard
      title="Shpërndarja e notave"
      description={
        examKey === "all"
          ? `Përqindja e nxënësve për çdo notë, sipas provimit · ${year}`
          : "Përqindja e nxënësve për çdo notë, sipas vitit"
      }
      legend={<Legend items={series.map((s) => ({ label: s.label, color: s.color, shape: "rect" }))} />}
      table={{
        columns: ["Nota", ...series.map((s) => s.label)],
        numeric: series.map((_, i) => i + 1),
        rows: GRADES.map((g, i) => [
          g,
          ...series.map((s) => `${int(s.counts[i])} (${pct(s.counts[i] / s.counts.reduce((a, b) => a + b, 0))})`),
        ]),
      }}
    >
      <div ref={ref} className="size-full" />
    </ChartCard>
  );
}
