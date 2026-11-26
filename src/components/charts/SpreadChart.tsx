import { useMemo } from "react";
import { MAX_POINTS } from "@shared/consts";
import type { ExamKey, Summary, YearOverview } from "@shared/types/types";
import { ChartCard } from "@/components/ui/chart-card";
import {
  baseOption,
  categoryAxis,
  tooltip,
  tooltipHtml,
  useChart,
  useChartTokens,
  valueAxis,
  yearColor,
} from "@/lib/chart";
import { dec, int } from "@/lib/format";

type Row = { label: string; color: string; s: Summary };

/** Box = middle 50% (p25–p75), whiskers = p10–p90, tick = median. */
export function SpreadChart({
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

  const rows: Row[] = useMemo(() => {
    if (examKey === "all") {
      const current = years.find((y) => y.year === year);
      return (current?.exams ?? []).map((e) => ({ label: e.short, color: t.series[e.key], s: e }));
    }
    return years.flatMap((y) => {
      const e = y.exams.find((x) => x.key === examKey);
      return e ? [{ label: String(y.year), color: yearColor(t, y.year, yearList), s: e }] : [];
    });
  }, [years, year, examKey, t, yearList]);

  // Top-to-bottom reading order on a horizontal category axis.
  const ordered = useMemo(() => [...rows].reverse(), [rows]);

  const option = useMemo(
    () => ({
      ...baseOption(t),
      grid: { left: 8, right: 20, top: 8, bottom: 8, containLabel: true },
      tooltip: tooltip(t, {
        trigger: "item",
        formatter: (p: { dataIndex: number }) => {
          const r = ordered[p.dataIndex];
          return tooltipHtml(
            r.label,
            [
              { label: "90% e nxënësve mbi", value: `${r.s.p10} pikë` },
              { label: "çereku i poshtëm (p25)", value: `${r.s.p25} pikë` },
              { label: "mediana", value: `${dec(r.s.median, r.s.median % 1 ? 1 : 0)} pikë`, strong: true },
              { label: "mesatarja", value: `${dec(r.s.mean)} pikë` },
              { label: "çereku i sipërm (p75)", value: `${r.s.p75} pikë` },
              { label: "10% më të mirët mbi", value: `${r.s.p90} pikë` },
              { label: "devijimi standard", value: dec(r.s.std) },
            ],
            t,
          );
        },
      }),
      xAxis: valueAxis(t, { min: 0, max: MAX_POINTS, interval: 10 }),
      yAxis: categoryAxis(
        t,
        ordered.map((r) => r.label),
        { axisLine: { show: false }, axisLabel: { color: t.text, fontSize: 12 } },
      ),
      series: [
        {
          type: "boxplot",
          boxWidth: [12, 22],
          data: ordered.map((r) => ({
            value: [r.s.p10, r.s.p25, r.s.median, r.s.p75, r.s.p90],
            itemStyle: {
              color: `${r.color}${t.dark ? "40" : "2e"}`,
              borderColor: r.color,
              borderWidth: 2,
            },
          })),
          emphasis: { itemStyle: { borderWidth: 2.5 } },
        },
        {
          // Mean marker.
          type: "line",
          data: ordered.map((r) => [r.s.mean, r.label]),
          symbol: "diamond",
          symbolSize: 9,
          lineStyle: { width: 0 },
          itemStyle: { color: t.text, borderColor: t.surface, borderWidth: 2 },
          tooltip: { show: false },
          z: 5,
        },
      ],
    }),
    [ordered, t],
  );

  const ref = useChart(option);

  return (
    <ChartCard
      title="Përhapja e rezultateve"
      description="Kutia: gjysma e mesme e nxënësve (p25–p75) · vija: mediana · ◆ mesatarja · bishtat: p10–p90"
      table={{
        columns: ["", "p10", "p25", "Mediana", "Mesatarja", "p75", "p90", "Dev. std."],
        numeric: [1, 2, 3, 4, 5, 6, 7],
        rows: rows.map((r) => [
          r.label,
          r.s.p10,
          r.s.p25,
          dec(r.s.median, r.s.median % 1 ? 1 : 0),
          dec(r.s.mean),
          r.s.p75,
          r.s.p90,
          dec(r.s.std),
        ]),
      }}
      footer={
        examKey === "all"
          ? undefined
          : `${int(rows.find((r) => r.label === String(year))?.s.count ?? 0)} nxënës në ${year}.`
      }
    >
      <div ref={ref} className="size-full" />
    </ChartCard>
  );
}
