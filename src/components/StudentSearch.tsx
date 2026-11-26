import { useEffect, useState, type FormEvent } from "react";
import { Loader2, Search, X } from "lucide-react";
import { ID_PATTERN } from "@/lib/data";
import { cn } from "@/lib/utils";

type Props = {
  initial?: string;
  loading: boolean;
  error: string | null;
  years: number[];
  onSearch: (id: string) => void;
  compact?: boolean;
};

export function StudentSearch({ initial = "", loading, error, years, onSearch, compact }: Props) {
  const [value, setValue] = useState(initial);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => setValue(initial), [initial]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const id = value.replace(/\s+/g, "");
    if (!id) return;
    if (!ID_PATTERN.test(id)) {
      setLocalError("ID-ja e kandidatit ka 12 shifra (p.sh. 260100100001).");
      return;
    }
    setLocalError(null);
    onSearch(id);
  };

  const shownError = localError ?? error;
  const range = `${Math.min(...years)}–${Math.max(...years)}`;

  return (
    <form onSubmit={submit} className={cn("card p-4 sm:p-5", compact && "p-3 sm:p-4")} role="search">
      <label htmlFor="student-id" className="text-sm font-semibold">
        Gjej rezultatet e tua
      </label>
      <p id="student-id-help" className="mt-0.5 mb-3 text-[0.8125rem] text-muted-foreground">
        Shkruaj ID-në me 12 shifra të fletës së provimit ({range}). Viti njihet automatikisht.
      </p>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            id="student-id"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            spellCheck={false}
            maxLength={16}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setLocalError(null);
            }}
            placeholder="260100100001"
            aria-describedby="student-id-help"
            aria-invalid={!!shownError}
            disabled={loading}
            className="h-10 w-full rounded-lg border border-input bg-background pr-9 pl-9 font-mono text-sm tracking-wider outline-none placeholder:text-muted-foreground/60 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20 aria-invalid:border-critical"
          />
          {value && !loading && (
            <button
              type="button"
              onClick={() => setValue("")}
              className="absolute top-1/2 right-2 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="size-3.5" />
              <span className="sr-only">Pastro</span>
            </button>
          )}
        </div>
        <button
          type="submit"
          disabled={loading || !value.trim()}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground outline-none transition-opacity hover:opacity-90 focus-visible:ring-3 focus-visible:ring-ring/40 disabled:opacity-40"
        >
          {loading && <Loader2 className="size-4 animate-spin" />}
          Kërko
        </button>
      </div>
      <p role="alert" className="mt-2 min-h-4 text-xs font-medium text-critical-text">
        {shownError}
      </p>
    </form>
  );
}
