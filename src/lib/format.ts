const LOCALE = "sq-AL";

const cache = new Map<string, Intl.NumberFormat>();
function formatter(options: Intl.NumberFormatOptions) {
  const key = JSON.stringify(options);
  let f = cache.get(key);
  if (!f) {
    f = new Intl.NumberFormat(LOCALE, options);
    cache.set(key, f);
  }
  return f;
}

/** 25051 → "25 051" */
export const int = (n: number) => formatter({ maximumFractionDigits: 0 }).format(n);

/** Fixed decimals: 31.6 → "31,6" */
export const dec = (n: number, digits = 1) =>
  formatter({ minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);

/** Share 0–1 → "98,7%" */
export const pct = (share: number, digits = 1) =>
  formatter({
    style: "percent",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(share);

/** Signed delta: +2,1 / −0,4 */
export const signed = (n: number, digits = 1) => {
  const abs = dec(Math.abs(n), digits);
  if (Math.abs(n) < 0.5 * 10 ** -digits) return `±${dec(0, digits)}`;
  return `${n > 0 ? "+" : "−"}${abs}`;
};

/** "Top 4,2%" style label from a top-share (0–1), with sensible precision. */
export const topLabel = (topShare: number) => {
  const p = topShare * 100;
  const digits = p < 1 ? 2 : p < 10 ? 1 : 0;
  return `Top ${dec(p, digits)}%`;
};

/** Escape text before it goes into an ECharts HTML tooltip. */
export const esc = (s: string | number) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** "GJUHË SHQIPE DHE LETËRSI PËR GJIMNAZIN" → "Gjuhë shqipe dhe letërsi për gjimnazin" */
export function sentenceCase(s: string) {
  const lower = s.toLocaleLowerCase(LOCALE);
  // Keep level codes and acronyms readable: (B2), (QBNND), TIK, GIZ …
  let restored = lower.replace(/\b(b1|b2|a2|qbnnd|tik|giz)\b/g, (m) => m.toUpperCase());
  // Names in parentheses are schools or programmes: "(Harry Fultz)", "(Pilot-GIZ)".
  restored = restored.replace(/\(([^)]+)\)/g, (_, inner: string) =>
    `(${inner.replace(/(^|[\s-])(\p{L})/gu, (_m: string, sep: string, ch: string) => sep + ch.toLocaleUpperCase(LOCALE))})`,
  );
  return restored.charAt(0).toLocaleUpperCase(LOCALE) + restored.slice(1);
}
