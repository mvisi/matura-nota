import { useMemo, useState } from "react";
import { MAX_POINTS, PASSING_SCORE } from "@shared/consts";
import type { ExamOverview } from "@shared/types/types";
import { cumulativeShares, toShares } from "@shared/utils/statistics";
import { ChartCard, Legend } from "@/components/ui/chart-card";
import { Segmented } from "@/components/ui/segmented";
import {
  baseOption,
  categoryAxis,
  tooltip,
  tooltipHtml,
  useChart,
  useChartTokens,
  axisPct,
  valueAxis,
} from "@/lib/chart";
import { int, pct } from "@/lib/format";

type Mode = "share" | "count" | "cumulative";

const POINTS = Array.from({ length: MAX_POINTS + 1 }, (_, i) => i);

export function ScoreDistributionChart({ exams, year }: { exams: ExamOverview[]; year: number }) {
  const t = useChartTokens();
  const [mode, setMode] = useState<Mode>("share");
  const single = exams.length === 1;

  const option = useMemo(() => {
    const valuesFor = (e: ExamOverview) =>
      mode === "count"
        ? e.distribution
        : mode === "share"
          ? toShares(e.distribution)
          : cumulativeShares(e.distribution);

    return {
      ...baseOption(t),
      grid: { left: 8, right: 16, top: 24, bottom: 8, containLabel: true },
      tooltip: tooltip(t, {
        trigger: "axis",
        formatter: (params: { dataIndex: number }[]) => {
          const x = params[0]?.dataIndex ?? 0;
          return tooltipHtml(
            `${x} pikë${x === PASSING_SCORE ? " · pragu i kalimit" : ""}`,
            exams.map((e) => {
              const count = e.distribution[x];
              const share = count / e.count;
              const cum = cumulativeShares(e.distribution)[x];
              return {
                color: t.series[e.key],
                label: e.short,
                value: mode === "cumulative" ? pct(cum) : mode === "count" ? int(count) : pct(share, 2),
                note: mode === "cumulative" ? "me ≤ këtë" : mode === "count" ? pct(share, 2) : `${int(count)} nxënës`,
              };
            }),
            t,
          );
        },
      }),
      xAxis: categoryAxis(t, POINTS, {
        boundaryGap: false,
        axisLabel: { color: t.textMuted, fontSize: 11, interval: 9 },
        name: "Pikë",
        nameLocation: "end",
        nameGap: 4,
      }),
      yAxis: valueAxis(t, {
        max: mode === "cumulative" ? 1 : undefined,
        axisLabel: {
          color: t.textMuted,
          fontSize: 11,
          formatter: (v: number) =>
            mode === "count" ? (v >= 1000 ? `${v / 1000}K` : String(v)) : axisPct(v),
        },
      }),
      series: exams.map((e, i) => ({
        name: e.short,
        type: "line",
        data: valuesFor(e),
        smooth: false,
        symbol: "circle",
        symbolSize: 8,
        showSymbol: false,
        lineStyle: { width: 2, color: t.series[e.key], cap: "round", join: "round" },
        itemStyle: { color: t.series[e.key], borderColor: t.surface, borderWidth: 2 },
        areaStyle: single ? { color: t.series[e.key], opacity: 0.1 } : undefined,
        emphasis: { disabled: true },
        z: 10 - i,
        markLine:
          i === 0
            ? {
                silent: true,
                symbol: "none",
                lineStyle: { color: t.critical, width: 1, type: "dashed", opacity: 0.7 },
                label: {
                  formatter: `Pragu ${PASSING_SCORE}`,
                  color: t.textMuted,
                  fontSize: 10,
                  position: "end",
                },
                data: [{ xAxis: PASSING_SCORE }],
              }
            : undefined,
      })),
    };
  }, [exams, mode, single, t]);

  const ref = useChart(option);

  const table = useMemo(
    () => ({
      columns: ["Pikë", ...exams.map((e) => e.short)],
      numeric: exams.map((_, i) => i + 1).concat(0),
      rows: POINTS.map((p) => [
        p,
        ...exams.map((e) => `${int(e.distribution[p])} (${pct(e.distribution[p] / e.count, 2)})`),
      ]),
    }),
    [exams],
  );

  return (
    <ChartCard
      title="Shpërndarja e pikëve"
      description={
        mode === "cumulative"
          ? `Përqindja e nxënësve me rezultat deri në një pikë të caktuar · ${year}`
          : `Sa nxënës morën secilin rezultat nga 0 deri në 60 · ${year}`
      }
      actions={
        <Segmented
          label="Njësia"
          value={mode}
          onChange={setMode}
          options={[
            { value: "share", label: "%" },
            { value: "count", label: "Numër" },
            { value: "cumulative", label: "Kumulative" },
          ]}
        />
      }
      legend={
        single ? undefined : (
          <Legend items={exams.map((e) => ({ label: e.short, color: t.series[e.key] }))} />
        )
      }
      table={table}
      height="min-h-72 sm:min-h-80"
    >
      <div ref={ref} className="size-full" />
    </ChartCard>
  );
}
