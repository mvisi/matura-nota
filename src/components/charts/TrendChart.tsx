import { useMemo, useState } from "react";
import { EXAMS } from "@shared/consts";
import type { ExamKey, ExamOverview, YearOverview } from "@shared/types/types";
import { ChartCard, Legend } from "@/components/ui/chart-card";
import { Segmented } from "@/components/ui/segmented";
import {
  baseOption,
  categoryAxis,
  tooltip,
  tooltipHtml,
  useChart,
  useChartTokens,
  valueAxis,
} from "@/lib/chart";
import { dec, pct } from "@/lib/format";

type Metric = "mean" | "gradeAverage" | "passRate" | "excellent";

const METRICS: Record<
  Metric,
  { label: string; title: string; get: (e: ExamOverview) => number; fmt: (v: number) => string; axis: (v: number) => string }
> = {
  mean: {
    label: "Pikët",
    title: "Pikët mesatare (nga 60)",
    get: (e) => e.mean,
    fmt: (v) => `${dec(v)} pikë`,
    axis: (v) => String(v),
  },
  gradeAverage: {
    label: "Nota",
    title: "Nota mesatare e shkallëzuar (4–10)",
    get: (e) => e.gradeAverage,
    fmt: (v) => dec(v, 2),
    axis: (v) => dec(v, 1),
  },
  passRate: {
    label: "Kalueshmëria",
    title: "Përqindja e nxënësve që kaluan (≥ 15 pikë)",
    get: (e) => e.passRate,
    fmt: (v) => pct(v, 2),
    axis: (v) => pct(v, 1),
  },
  excellent: {
    label: "Nota 10",
    title: "Përqindja e nxënësve me notë 10",
    get: (e) => e.gradeDistribution[6] / e.count,
    fmt: (v) => pct(v, 1),
    axis: (v) => pct(v, 0),
  },
};

/** How each exam has moved across the years. One highlighted exam greys out the rest. */
export function TrendChart({ years, examKey }: { years: YearOverview[]; examKey: ExamKey | "all" }) {
  const t = useChartTokens();
  const [metric, setMetric] = useState<Metric>("mean");
  const m = METRICS[metric];
  const labels = years.map((y) => String(y.year));

  const lines = useMemo(
    () =>
      EXAMS.map((meta) => ({
        meta,
        values: years.map((y) => {
          const e = y.exams.find((x) => x.key === meta.key);
          return e ? m.get(e) : null;
        }),
      })),
    [years, m],
  );

  const option = useMemo(() => {
    const highlighted = (k: ExamKey) => examKey === "all" || examKey === k;
    return {
      ...baseOption(t),
      grid: { left: 8, right: 56, top: 16, bottom: 8, containLabel: true },
      tooltip: tooltip(t, {
        trigger: "axis",
        formatter: (params: { dataIndex: number }[]) => {
          const i = params[0]?.dataIndex ?? 0;
          return tooltipHtml(
            labels[i],
            lines
              .filter((l) => l.values[i] !== null)
              .sort((a, b) => (b.values[i] ?? 0) - (a.values[i] ?? 0))
              .map((l) => ({
                color: highlighted(l.meta.key) ? t.series[l.meta.key] : t.reference,
                label: l.meta.short,
                value: m.fmt(l.values[i]!),
                note:
                  i > 0 && l.values[i - 1] !== null
                    ? `${l.values[i]! >= l.values[i - 1]! ? "▲" : "▼"} nga ${labels[i - 1]}`
                    : undefined,
              })),
            t,
          );
        },
      }),
      xAxis: categoryAxis(t, labels, { boundaryGap: false, axisLabel: { color: t.textMuted, fontSize: 12 } }),
      yAxis: valueAxis(t, {
        scale: true,
        splitNumber: 4,
        axisLabel: { color: t.textMuted, fontSize: 11, formatter: m.axis },
      }),
      series: lines
        .map((l) => {
          const on = highlighted(l.meta.key);
          const color = on ? t.series[l.meta.key] : t.reference;
          return {
            name: l.meta.short,
            type: "line",
            data: l.values,
            symbol: "circle",
            symbolSize: on ? 9 : 6,
            lineStyle: { width: on ? 2 : 1.5, color },
            itemStyle: { color, borderColor: t.surface, borderWidth: 2 },
            z: on ? 10 : 1,
            emphasis: { disabled: true },
            endLabel:
              on && examKey !== "all"
                ? {
                    show: true,
                    formatter: (p: { value: number }) => m.fmt(p.value),
                    color: t.text,
                    fontSize: 11,
                    fontWeight: 600,
                    distance: 6,
                  }
                : undefined,
          };
        })
        // Draw the greyed lines first.
        .sort((a, b) => a.z - b.z),
    };
  }, [lines, labels, m, t, examKey]);

  const ref = useChart(option);

  return (
    <ChartCard
      title="Ecuria ndër vite"
      description={m.title}
      actions={
        <Segmented
          label="Treguesi"
          value={metric}
          onChange={setMetric}
          options={(Object.keys(METRICS) as Metric[]).map((k) => ({ value: k, label: METRICS[k].label }))}
        />
      }
      legend={
        <Legend
          items={EXAMS.map((e) => ({
            label: e.short,
            color: examKey === "all" || examKey === e.key ? t.series[e.key] : t.reference,
            muted: examKey !== "all" && examKey !== e.key,
          }))}
        />
      }
      table={{
        columns: ["Provimi", ...labels],
        numeric: labels.map((_, i) => i + 1),
        rows: lines.map((l) => [l.meta.short, ...l.values.map((v) => (v === null ? "—" : m.fmt(v)))]),
      }}
    >
      <div ref={ref} className="size-full" />
    </ChartCard>
  );
}
