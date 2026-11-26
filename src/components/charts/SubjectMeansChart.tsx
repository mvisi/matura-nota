import { useMemo } from "react";
import { MAX_POINTS, MIN_SUBJECT_SIZE } from "@shared/consts";
import type { ExamOverview } from "@shared/types/types";
import { ChartCard } from "@/components/ui/chart-card";
import {
  barRadius,
  baseOption,
  categoryAxis,
  tooltip,
  tooltipHtml,
  useChart,
  useChartTokens,
  valueAxis,
} from "@/lib/chart";
import { dec, int, pct, sentenceCase } from "@/lib/format";

const MAX_ROWS = 14;

/** Mean points per sub-subject (large enough subjects only), ranked. */
export function SubjectMeansChart({ exam, year }: { exam: ExamOverview; year: number }) {
  const t = useChartTokens();
  const color = t.series[exam.key];

  const subjects = useMemo(
    () =>
      exam.subjects
        .filter((s) => s.count >= MIN_SUBJECT_SIZE)
        .sort((a, b) => b.mean - a.mean)
        .slice(0, MAX_ROWS),
    [exam],
  );
  const ordered = useMemo(() => [...subjects].reverse(), [subjects]);

  const option = useMemo(
    () => ({
      ...baseOption(t),
      grid: { left: 8, right: 40, top: 24, bottom: 8, containLabel: true },
      tooltip: tooltip(t, {
        trigger: "item",
        formatter: (p: { dataIndex: number }) => {
          const s = ordered[p.dataIndex];
          return tooltipHtml(
            sentenceCase(s.name),
            [
              { color, label: "mesatarja", value: `${dec(s.mean)} pikë`, strong: true },
              { label: "nxënës", value: int(s.count) },
              { label: "kaluan", value: pct(s.passRate) },
              { label: "mesatarja kombëtare", value: `${dec(exam.mean)} pikë` },
            ],
            t,
          );
        },
      }),
      xAxis: valueAxis(t, { min: 0, max: MAX_POINTS, interval: 10 }),
      yAxis: categoryAxis(
        t,
        ordered.map((s) => sentenceCase(s.name)),
        {
          axisLine: { show: false },
          axisLabel: {
            color: t.text,
            fontSize: 11,
            width: 170,
            overflow: "truncate",
          },
        },
      ),
      series: [
        {
          type: "bar",
          data: ordered.map((s) => s.mean),
          barMaxWidth: 14,
          itemStyle: { color, borderRadius: barRadius(true) },
          emphasis: { itemStyle: { opacity: 0.85 } },
          label: {
            show: true,
            position: "right",
            formatter: (p: { value: number }) => dec(p.value),
            color: t.textMuted,
            fontSize: 11,
          },
          markLine: {
            silent: true,
            symbol: "none",
            lineStyle: { color: t.textMuted, width: 1, type: "dashed" },
            label: { formatter: `Mesatarja ${dec(exam.mean)}`, color: t.textMuted, fontSize: 10, position: "end" },
            data: [{ xAxis: exam.mean }],
          },
        },
      ],
    }),
    [ordered, t, color, exam],
  );

  const ref = useChart(option);
  const height = subjects.length > 8 ? "min-h-[26rem]" : subjects.length > 4 ? "min-h-72" : "min-h-48";

  return (
    <ChartCard
      title="Mesatarja sipas lëndës"
      description={`${exam.title} · ${year} · lëndët me ≥ ${MIN_SUBJECT_SIZE} nxënës${
        exam.subjects.filter((s) => s.count >= MIN_SUBJECT_SIZE).length > MAX_ROWS ? `, ${MAX_ROWS} më të lartat` : ""
      }`}
      table={{
        columns: ["Lënda", "Nxënës", "Mesatarja", "Kaluan"],
        numeric: [1, 2, 3],
        rows: subjects.map((s) => [sentenceCase(s.name), int(s.count), dec(s.mean), pct(s.passRate)]),
      }}
      height={height}
    >
      <div ref={ref} className="size-full" />
    </ChartCard>
  );
}
