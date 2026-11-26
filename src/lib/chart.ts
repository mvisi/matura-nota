import { useEffect, useMemo, useRef } from "react";
import type { ExamKey } from "@shared/types/types";
import { init, type ECharts, type EChartsOption } from "./echarts";
import { esc, pct } from "./format";
import { useTheme } from "./theme";

export type ChartTokens = {
  dark: boolean;
  surface: string;
  text: string;
  textMuted: string;
  grid: string;
  axis: string;
  popover: string;
  border: string;
  reference: string;
  good: string;
  critical: string;
  series: Record<ExamKey, string>;
  /** Oldest → newest. */
  years: string[];
};

const EXAM_SLOTS: Record<ExamKey, string> = {
  letersi: "--series-1",
  matematike: "--series-2",
  gjuhe_e_huaj: "--series-3",
  lende_me_zgjedhje: "--series-4",
};

/** Reads chart colors from the CSS custom properties of the active theme. */
export function useChartTokens(): ChartTokens {
  const { resolved } = useTheme();

  return useMemo(() => {
    const css = getComputedStyle(document.documentElement);
    const v = (name: string) => css.getPropertyValue(name).trim();
    return {
      dark: resolved === "dark",
      surface: v("--chart-surface"),
      text: v("--foreground"),
      textMuted: v("--chart-text"),
      grid: v("--chart-grid"),
      axis: v("--chart-axis"),
      popover: v("--popover"),
      border: v("--border"),
      reference: v("--reference"),
      good: v("--good"),
      critical: v("--critical"),
      series: Object.fromEntries(
        Object.entries(EXAM_SLOTS).map(([k, slot]) => [k, v(slot)]),
      ) as Record<ExamKey, string>,
      years: [v("--year-1"), v("--year-2"), v("--year-3")],
    };
    // `resolved` drives the recompute: the .dark class has been toggled by then.
  }, [resolved]);
}

/** Ordinal year colors: newest year always gets the strongest step. */
export function yearColor(tokens: ChartTokens, year: number, years: number[]) {
  const sorted = [...years].sort((a, b) => a - b);
  const offset = tokens.years.length - sorted.length;
  const i = sorted.indexOf(year) + Math.max(0, offset);
  return tokens.years[Math.min(tokens.years.length - 1, Math.max(0, i))];
}

/** Mounts an ECharts instance, keeps it sized to its container and applies `option`. */
export function useChart(option: EChartsOption | null) {
  const ref = useRef<HTMLDivElement>(null);
  const chart = useRef<ECharts | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const instance = init(ref.current, undefined, { renderer: "canvas" });
    chart.current = instance;

    const observer = new ResizeObserver(() => instance.resize());
    observer.observe(ref.current);

    return () => {
      observer.disconnect();
      instance.dispose();
      chart.current = null;
    };
  }, []);

  useEffect(() => {
    if (option && chart.current) chart.current.setOption(option, { notMerge: true });
  }, [option]);

  return ref;
}

// ---------------------------------------------------------------------------
// Shared option builders

export const FONT = "Inter Variable, system-ui, sans-serif";

export function baseOption(t: ChartTokens): EChartsOption {
  return {
    animationDuration: 400,
    animationDurationUpdate: 300,
    textStyle: { fontFamily: FONT, color: t.textMuted },
    grid: { left: 8, right: 16, top: 16, bottom: 8, containLabel: true },
  };
}

export function valueAxis(t: ChartTokens, extra: Record<string, unknown> = {}) {
  return {
    type: "value" as const,
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { color: t.textMuted, fontSize: 11, fontFamily: FONT },
    splitLine: { lineStyle: { color: t.grid, width: 1, type: "solid" as const } },
    nameTextStyle: { color: t.textMuted, fontSize: 11, fontFamily: FONT },
    ...extra,
  };
}

export function categoryAxis(
  t: ChartTokens,
  data: (string | number)[],
  extra: Record<string, unknown> = {},
) {
  return {
    type: "category" as const,
    data,
    axisLine: { lineStyle: { color: t.axis, width: 1 } },
    axisTick: { show: false },
    axisLabel: { color: t.textMuted, fontSize: 11, fontFamily: FONT },
    splitLine: { show: false },
    nameTextStyle: { color: t.textMuted, fontSize: 11, fontFamily: FONT },
    ...extra,
  };
}

export function tooltip(t: ChartTokens, extra: Record<string, unknown> = {}) {
  return {
    appendTo: "body",
    confine: true,
    backgroundColor: t.popover,
    borderColor: t.border,
    borderWidth: 1,
    padding: [8, 10],
    textStyle: { color: t.text, fontSize: 12, fontFamily: FONT },
    extraCssText: `border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,${t.dark ? 0.5 : 0.1});`,
    axisPointer: {
      type: "line",
      lineStyle: { color: t.axis, width: 1 },
      shadowStyle: { color: t.dark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.035)" },
    },
    ...extra,
  };
}

/** Tooltip markup: values lead, labels follow, series keyed by a short line. */
export function tooltipHtml(
  title: string,
  rows: { color?: string; label: string; value: string; note?: string; strong?: boolean }[],
  t: ChartTokens,
) {
  const body = rows
    .map(
      (r) => `<div style="display:flex;align-items:center;gap:8px;padding:2px 0;${r.strong ? "font-weight:600" : ""}">
        ${r.color ? `<span style="width:12px;height:3px;border-radius:2px;background:${r.color};flex:none"></span>` : ""}
        <span style="font-weight:650;font-variant-numeric:tabular-nums;color:${t.text}">${esc(r.value)}</span>
        <span style="color:${t.textMuted}">${esc(r.label)}${r.note ? ` · ${esc(r.note)}` : ""}</span>
      </div>`,
    )
    .join("");
  return `<div style="min-width:140px">
    <div style="font-size:11px;color:${t.textMuted};margin-bottom:4px">${esc(title)}</div>${body}</div>`;
}

/** Percent axis tick: 1 decimal only when needed, so small ranges don't repeat labels. */
export const axisPct = (v: number) => pct(v, Math.round(v * 1000) % 10 === 0 ? 0 : 1);

/** Bar data-end: 4px rounded at the data end, square at the baseline. */
export const barRadius = (horizontal = false): [number, number, number, number] =>
  horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0];
