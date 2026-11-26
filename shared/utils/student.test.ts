import { describe, expect, it } from "vitest";
import type { ExamOverview, YearOverview } from "../types/types";
import { computeStudentStats } from "./student";
import { summarizeDistribution } from "./statistics";

function exam(key: ExamOverview["key"], scores: number[], subjects: Record<string, number[]>): ExamOverview {
  const dist = (xs: number[]) => {
    const d = Array(61).fill(0);
    xs.forEach((x) => d[x]++);
    return d;
  };
  const all = dist(scores);
  return {
    key,
    code: key,
    title: key,
    short: key,
    ...summarizeDistribution(all),
    gradeAverage: 0,
    distribution: all,
    gradeDistribution: [0, 0, 0, 0, 0, 0, 0],
    subjects: Object.entries(subjects).map(([name, xs]) => ({
      name,
      ...summarizeDistribution(dist(xs)),
      gradeAverage: 0,
      distribution: dist(xs),
    })),
  };
}

// Two exams with very different distributions: 30 points is the top in maths but the bottom in literature.
const overview: YearOverview = {
  year: 2026,
  candidates: 4,
  fullCandidates: 4,
  allPassed: 3,
  totalDistribution: (() => {
    const d = Array(121).fill(0);
    [40, 60, 80, 90].forEach((t) => d[t]++);
    return d;
  })(),
  averageGradeDistribution: [],
  exams: [
    exam("letersi", [30, 40, 50, 60], { "LETËRSI A": [30, 40, 50, 60] }),
    exam("matematike", [10, 20, 30, 30], { "MAT A": [10, 30], "MAT B": [20, 30] }),
  ],
};

describe("computeStudentStats", () => {
  // Listed out of the official order on purpose.
  const s = computeStudentStats(
    "261234567890",
    [
      [1, 1, 30, 6.6, 7],
      [0, 0, 30, 6.6, 7],
    ],
    overview,
  );

  it("ranks every exam against its own distribution", () => {
    const [lit, math] = s.exams;
    expect(lit.examKey).toBe("letersi");
    expect(lit.rank).toBe(4);
    expect(lit.topShare).toBe(1);
    expect(math.examKey).toBe("matematike");
    expect(math.rank).toBe(1);
    expect(math.topShare).toBe(0.5);
    expect(math.betterThan).toBe(0.5);
  });

  it("ranks against the student's own sub-subject", () => {
    const math = s.exams[1];
    expect(math.subject).toBe("MAT B");
    expect(math.subjectCount).toBe(2);
    expect(math.subjectRank).toBe(1);
  });

  it("summarises totals, best exam and overall rank", () => {
    expect(s.totalPoints).toBe(60);
    expect(s.passedExamsCount).toBe(2);
    expect(s.bestExam?.examKey).toBe("matematike");
    expect(s.worstExam?.examKey).toBe("letersi");
    expect(s.overallRank).toBe(3);
    expect(s.overallTopShare).toBe(0.75);
  });

  it("skips the overall rank when not every exam was taken", () => {
    const partial = computeStudentStats("261234567890", [[1, 0, 15, 4.5, 5]], overview);
    expect(partial.overallRank).toBeUndefined();
    expect(partial.worstExam).toBeUndefined();
    expect(partial.exams[0].passed).toBe(true);
  });
});
