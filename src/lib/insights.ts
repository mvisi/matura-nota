import { MIN_SUBJECT_SIZE } from "@shared/consts";
import type { ExamKey, ExamOverview, YearOverview } from "@shared/types/types";
import { dec, int, pct, sentenceCase, signed } from "./format";

export type Insight = {
  id: string;
  /** Short headline, e.g. "+2,9 pikë". */
  figure: string;
  text: string;
  tone?: "up" | "down" | "neutral";
  examKey?: ExamKey;
};

const findExam = (y: YearOverview | undefined, key: ExamKey) => y?.exams.find((e) => e.key === key);

function subjectGap(exam: ExamOverview, a: string, b: string) {
  const sa = exam.subjects.find((s) => s.name.includes(a));
  const sb = exam.subjects.find((s) => s.name.includes(b));
  return sa && sb ? { a: sa, b: sb, gap: sa.mean - sb.mean } : undefined;
}

/** Plain-language findings for the national view of one year (and optionally one exam). */
export function buildInsights(
  current: YearOverview,
  previous: YearOverview | undefined,
  examKey: ExamKey | "all",
): Insight[] {
  const out: Insight[] = [];

  if (examKey === "all") {
    const byMean = [...current.exams].sort((a, b) => a.mean - b.mean);
    const hardest = byMean[0];
    const easiest = byMean[byMean.length - 1];
    out.push({
      id: "hardest",
      figure: `${dec(hardest.mean)} pikë`,
      text: `${hardest.title} ishte provimi më i vështirë, ${dec(easiest.mean - hardest.mean)} pikë nën ${easiest.short.toLowerCase()} (${dec(easiest.mean)}).`,
      tone: "neutral",
      examKey: hardest.key,
    });

    if (previous) {
      const changes = current.exams
        .map((e) => ({ e, diff: e.mean - (findExam(previous, e.key)?.mean ?? e.mean) }))
        .sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));
      const top = changes[0];
      if (top && Math.abs(top.diff) >= 0.3) {
        out.push({
          id: "yoy",
          figure: `${signed(top.diff)} pikë`,
          text: `Ndryshimi më i madh nga ${previous.year}: mesatarja në ${top.e.short.toLowerCase()} ${top.diff > 0 ? "u rrit" : "ra"} nga ${dec(top.e.mean - top.diff)} në ${dec(top.e.mean)}.`,
          tone: top.diff > 0 ? "up" : "down",
          examKey: top.e.key,
        });
      }
    }

    out.push({
      id: "all-passed",
      figure: pct(current.allPassed / current.candidates),
      text: `e ${int(current.candidates)} kandidatëve kaluan çdo provim që dhanë; ${int(current.candidates - current.allPassed)} mbetën në të paktën një.`,
      tone: "neutral",
    });

    const math = findExam(current, "matematike");
    const gap = math && subjectGap(math, "GJIMNAZ", "PROFESIONAL");
    if (gap && gap.gap > 1) {
      out.push({
        id: "math-gap",
        figure: `${dec(gap.gap)} pikë`,
        text: `diferencë në matematikë mes gjimnazit (${dec(gap.a.mean)}) dhe arsimit profesional (${dec(gap.b.mean)}).`,
        tone: "neutral",
        examKey: "matematike",
      });
    }

    const elective = findExam(current, "lende_me_zgjedhje");
    if (elective && elective.subjects[0]) {
      const popular = elective.subjects[0];
      out.push({
        id: "popular",
        figure: pct(popular.count / elective.count, 0),
        text: `e nxënësve zgjodhën ${sentenceCase(popular.name).toLowerCase()}, lënda me zgjedhje më e preferuar.`,
        tone: "neutral",
        examKey: "lende_me_zgjedhje",
      });
    }

    return out;
  }

  const exam = findExam(current, examKey);
  if (!exam) return out;
  const prev = findExam(previous, examKey);

  if (prev) {
    const diff = exam.mean - prev.mean;
    out.push({
      id: "yoy",
      figure: `${signed(diff)} pikë`,
      text: `ndryshim i mesatares krahasuar me ${previous!.year} (${dec(prev.mean)} → ${dec(exam.mean)}).`,
      tone: Math.abs(diff) < 0.3 ? "neutral" : diff > 0 ? "up" : "down",
    });
  }

  out.push({
    id: "middle",
    figure: `${exam.p25}–${exam.p75}`,
    text: `pikë: kaq morën gjysma e mesme e nxënësve; mediana ishte ${dec(exam.median, exam.median % 1 ? 1 : 0)}.`,
  });

  const tens = exam.gradeDistribution[6];
  out.push({
    id: "tens",
    figure: int(tens),
    text: `nxënës (${pct(tens / exam.count)}) morën notën 10; ${int(Math.round(exam.perfectRate * exam.count))} prej tyre me 60/60 pikë.`,
  });

  const eligible = exam.subjects.filter((s) => s.count >= MIN_SUBJECT_SIZE);
  if (eligible.length >= 2) {
    const best = [...eligible].sort((a, b) => b.mean - a.mean)[0];
    const worst = [...eligible].sort((a, b) => a.mean - b.mean)[0];
    out.push({
      id: "subjects",
      figure: `${dec(best.mean)} pikë`,
      text: `${sentenceCase(best.name)} kishte mesataren më të lartë; ${sentenceCase(worst.name).toLowerCase()} më të ulëtën (${dec(worst.mean)}).`,
    });
  }

  return out;
}
