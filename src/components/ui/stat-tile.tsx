import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

export type Delta = {
  /** Already formatted, e.g. "+1,2 pikë". */
  label: string;
  direction: "up" | "down" | "flat";
  /** Whether "up" is good for this measure. */
  upIsGood?: boolean;
  /** Render without good/bad coloring (e.g. candidate counts). */
  neutral?: boolean;
  /** e.g. "nga 2025" */
  context?: string;
};

type StatTileProps = {
  label: string;
  value: ReactNode;
  unit?: ReactNode;
  hint?: ReactNode;
  delta?: Delta;
  icon?: ReactNode;
  className?: string;
};

export function StatTile({ label, value, unit, hint, delta, icon, className }: StatTileProps) {
  return (
    <div className={cn("card flex flex-col gap-2 p-4 sm:p-5", className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[0.8125rem] font-medium text-muted-foreground">{label}</span>
        {icon && <span className="text-muted-foreground [&_svg]:size-4">{icon}</span>}
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className="text-[1.75rem] leading-none font-semibold tracking-tight text-foreground sm:text-3xl">
          {value}
        </span>
        {unit && <span className="text-sm text-muted-foreground">{unit}</span>}
      </div>
      <div className="flex min-h-5 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        {delta && <DeltaBadge delta={delta} />}
        {hint && <span className="leading-snug">{hint}</span>}
      </div>
    </div>
  );
}

export function DeltaBadge({ delta }: { delta: Delta }) {
  const good =
    delta.direction === "flat" || delta.neutral
      ? null
      : (delta.direction === "up") === (delta.upIsGood ?? true);
  const Icon =
    delta.direction === "up" ? ArrowUpRight : delta.direction === "down" ? ArrowDownRight : Minus;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-medium tabular",
        good === true && "bg-good/10 text-good-text",
        good === false && "bg-critical/10 text-critical-text",
        good === null && "bg-muted text-muted-foreground",
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {delta.label}
      {delta.context && <span className="font-normal opacity-80">&nbsp;{delta.context}</span>}
    </span>
  );
}

export function deltaOf(current: number, previous: number | undefined, epsilon = 0.05) {
  if (previous === undefined) return undefined;
  const diff = current - previous;
  const direction: Delta["direction"] =
    Math.abs(diff) < epsilon ? "flat" : diff > 0 ? "up" : "down";
  return { diff, direction };
}
