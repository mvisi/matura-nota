import { useMemo } from "react";
import { MAX_POINTS } from "@shared/consts";
import type { ExamKey, YearOverview } from "@shared/types/types";
import { summarizeDistribution, toShares } from "@shared/utils/statistics";
import { ChartCard, Legend } from "@/components/ui/chart-card";
import {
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
import { dec, int, pct } from "@/lib/format";

/** Bins the 0–240 total into groups of `size` points so the curve stays readable. */
function bin(dist: number[], size: number) {
  const out: number[] = [];
  for (let i = 0; i < dist.length; i += size) {
    out.push(dist.slice(i, i + size).reduce((a, b) => a + b, 0));
  }
  return out;
}

const TOTAL_BIN = 6;

export function YearComparisonChart({
  years,
  examKey,
}: {
  years: YearOverview[];
  examKey: ExamKey | "all";
}) {
  const t = useChartTokens();
  const yearList = years.map((y) => y.year);

  const { labels, series } = useMemo(() => {
    if (examKey === "all") {
      const first = years[0]?.totalDistribution.length ?? MAX_POINTS * 4 + 1;
      const labels = Array.from({ length: Math.ceil(first / TOTAL_BIN) }, (_, i) => {
        const from = i * TOTAL_BIN;
        return `${from}–${Math.min(first - 1, from + TOTAL_BIN - 1)}`;
      });
      return {
        labels,
        series: years.map((y) => {
          const binned = bin(y.totalDistribution, TOTAL_BIN);
          return {
            year: y.year,
            counts: binned,
            shares: toShares(binned),
            mean: summarizeDistribution(y.totalDistribution).mean,
            total: y.fullCandidates,
          };
        }),
      };
    }

    return {
      labels: Array.from({ length: MAX_POINTS + 1 }, (_, i) => String(i)),
      series: years.flatMap((y) => {
        const e = y.exams.find((x) => x.key === examKey);
        return e
          ? [{ year: y.year, counts: e.distribution, shares: toShares(e.distribution), mean: e.mean, total: e.count }]
          : [];
      }),
    };
  }, [years, examKey]);

  const option = useMemo(
    () => ({
      ...baseOption(t),
      grid: { left: 8, right: 16, top: 24, bottom: 8, containLabel: true },
      tooltip: tooltip(t, {
        trigger: "axis",
        formatter: (params: { dataIndex: number }[]) => {
          const i = params[0]?.dataIndex ?? 0;
          return tooltipHtml(
            `${labels[i]} pikë`,
            [...series].reverse().map((s) => ({
              color: yearColor(t, s.year, yearList),
              label: String(s.year),
              value: pct(s.shares[i], 2),
              note: `${int(s.counts[i])} nxënës`,
            })),
            t,
          );
        },
      }),
      xAxis: categoryAxis(t, labels, {
        boundaryGap: false,
        axisLabel: {
          color: t.textMuted,
          fontSize: 11,
          interval: examKey === "all" ? 4 : 9,
          formatter: (v: string) => v.split("–")[0],
        },
      }),
      yAxis: valueAxis(t, {
        axisLabel: { color: t.textMuted, fontSize: 11, formatter: axisPct },
      }),
      series: series.map((s, i) => {
        const color = yearColor(t, s.year, yearList);
        const newest = i === series.length - 1;
        return {
          name: String(s.year),
          type: "line",
          data: s.shares,
          smooth: false,
          showSymbol: false,
          symbolSize: 8,
          lineStyle: { width: 2, color },
          itemStyle: { color, borderColor: t.surface, borderWidth: 2 },
          areaStyle: newest ? { color, opacity: 0.08 } : undefined,
          emphasis: { disabled: true },
          z: i + 1,
        };
      }),
    }),
    [labels, series, t, examKey, yearList],
  );

  const ref = useChart(option);

  return (
    <ChartCard
      title={examKey === "all" ? "Pikët totale ndër vite" : "Krahasimi ndër vite"}
      description={
        examKey === "all"
          ? "Shuma e pikëve në 4 provimet (0–240), për nxënësit që i dhanë të katërta"
          : "Përqindja e nxënësve për çdo rezultat, viti më i ri me ngjyrën më të fortë"
      }
      legend={
        <Legend
          items={[...series].reverse().map((s) => ({
            label: `${s.year} · mesatarja ${dec(s.mean, 1)}`,
            color: yearColor(t, s.year, yearList),
          }))}
        />
      }
      table={{
        columns: ["Pikë", ...series.map((s) => String(s.year))],
        numeric: series.map((_, i) => i + 1),
        rows: labels.map((l, i) => [l, ...series.map((s) => `${int(s.counts[i])} (${pct(s.shares[i], 2)})`)]),
      }}
      height="min-h-72 sm:min-h-80"
    >
      <div ref={ref} className="size-full" />
    </ChartCard>
  );
}
