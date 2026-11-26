import { useId, useState, type ReactNode } from "react";
import { BarChart3, Table2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type TableView = {
  columns: string[];
  rows: (string | number)[][];
  /** Column indexes that hold numbers (right-aligned, tabular). */
  numeric?: number[];
};

type ChartCardProps = {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  legend?: ReactNode;
  footer?: ReactNode;
  table?: TableView;
  className?: string;
  /** Minimum height of the plot area (header excluded); the plot grows to fill stretched cards. */
  height?: string;
  children: ReactNode;
};

export function ChartCard({
  title,
  description,
  actions,
  legend,
  footer,
  table,
  className,
  height = "min-h-72",
  children,
}: ChartCardProps) {
  const [showTable, setShowTable] = useState(false);
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className={cn("card flex flex-col p-4 sm:p-5", className)}>
      <header className="mb-3 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1 basis-56">
          <h3 id={headingId} className="text-[0.9375rem] font-semibold tracking-tight text-foreground">
            {title}
          </h3>
          {description && (
            <p className="mt-0.5 text-[0.8125rem] leading-snug text-muted-foreground">{description}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {actions}
          {table && (
            <button
              type="button"
              onClick={() => setShowTable((s) => !s)}
              aria-pressed={showTable}
              title={showTable ? "Shfaq grafikun" : "Shfaq si tabelë"}
              className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              {showTable ? <BarChart3 className="size-4" /> : <Table2 className="size-4" />}
              <span className="sr-only">{showTable ? "Shfaq grafikun" : "Shfaq si tabelë"}</span>
            </button>
          )}
        </div>
      </header>

      {legend && !showTable && <div className="mb-2">{legend}</div>}

      {/* The chart stays mounted so toggling back is instant. */}
      <div className={cn("relative w-full flex-1", height, showTable && "hidden")}>
        <div className="absolute inset-0">{children}</div>
      </div>

      {showTable && table && (
        <div className={cn(height, "max-h-96 overflow-auto rounded-lg border border-border")}>
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-muted">
              <tr>
                {table.columns.map((c, i) => (
                  <th
                    key={c}
                    scope="col"
                    className={cn(
                      "px-3 py-2 font-medium text-muted-foreground",
                      table.numeric?.includes(i) && "text-right",
                    )}
                  >
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, r) => (
                <tr key={r} className="border-t border-border">
                  {row.map((cell, i) => (
                    <td
                      key={i}
                      className={cn(
                        "px-3 py-1.5 text-foreground",
                        table.numeric?.includes(i) && "tabular text-right",
                      )}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {footer && <div className="mt-3 text-xs leading-relaxed text-muted-foreground">{footer}</div>}
    </section>
  );
}

/** Legend row: swatches mirror the mark (line for lines, rect for bars). */
export function Legend({
  items,
}: {
  items: { label: string; color: string; shape?: "line" | "rect" | "dash"; muted?: boolean }[];
}) {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {items.map((it) => (
        <li key={it.label} className={cn("flex items-center gap-1.5", it.muted && "opacity-60")}>
          {it.shape === "rect" ? (
            <span className="size-2.5 rounded-[3px]" style={{ background: it.color }} />
          ) : it.shape === "dash" ? (
            <span
              className="h-0 w-3.5 border-t-2 border-dashed"
              style={{ borderColor: it.color }}
            />
          ) : (
            <span className="h-[3px] w-3.5 rounded-full" style={{ background: it.color }} />
          )}
          {it.label}
        </li>
      ))}
    </ul>
  );
}
