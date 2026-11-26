import { Lightbulb, TrendingDown, TrendingUp } from "lucide-react";
import { useChartTokens } from "@/lib/chart";
import type { Insight } from "@/lib/insights";
import { cn } from "@/lib/utils";

export function InsightStrip({ insights }: { insights: Insight[] }) {
  const t = useChartTokens();
  if (insights.length === 0) return null;

  return (
    <section aria-label="Gjetje kryesore" className="card p-4 sm:p-5">
      <h2 className="mb-3 flex items-center gap-2 text-[0.8125rem] font-medium text-muted-foreground">
        <Lightbulb className="size-4" aria-hidden />
        Gjetje kryesore
      </h2>
      <ul className="grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-4">
        {insights.slice(0, 4).map((i) => (
          <li key={i.id} className="flex gap-3">
            <span
              aria-hidden
              className="mt-1 w-[3px] shrink-0 self-stretch rounded-full"
              style={{ background: i.examKey ? t.series[i.examKey] : t.axis }}
            />
            <div className="min-w-0">
              <p
                className={cn(
                  "flex items-center gap-1 text-lg leading-tight font-semibold tracking-tight",
                  i.tone === "up" && "text-good-text",
                  i.tone === "down" && "text-critical-text",
                )}
              >
                {i.tone === "up" && <TrendingUp className="size-4" aria-label="rritje" />}
                {i.tone === "down" && <TrendingDown className="size-4" aria-label="rënie" />}
                {i.figure}
              </p>
              <p className="mt-0.5 text-[0.8125rem] leading-snug text-muted-foreground">{i.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
