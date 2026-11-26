import { PASSING_SCORE } from "../consts";
import type {
  StudentExamStats,
  StudentExamTuple,
  StudentStats,
  YearOverview,
} from "../types/types";
import { getAverage, standingInDistribution, sum } from "./statistics";

/** Expands a student's compact shard entry into results with national context. */
export function computeStudentStats(
  id: string,
  tuples: StudentExamTuple[],
  overview: YearOverview,
): StudentStats {
  const exams: StudentExamStats[] = [];

  for (const [examIndex, subjectIndex, points, grade, roundedGrade] of tuples) {
    const exam = overview.exams[examIndex];
    if (!exam) continue;
    const subject = exam.subjects[subjectIndex];

    const national = standingInDistribution(points, exam.distribution);
    const local = subject
      ? standingInDistribution(points, subject.distribution)
      : national;

    exams.push({
      examKey: exam.key,
      examTitle: exam.title,
      examShort: exam.short,
      subject: subject?.name ?? exam.title,
      points,
      grade,
      roundedGrade,
      passed: points >= PASSING_SCORE,
      rank: national.rank,
      topShare: national.topShare,
      betterThan: national.betterThan,
      subjectRank: local.rank,
      subjectTopShare: local.topShare,
      subjectCount: local.total,
      examCount: national.total,
      nationalMean: exam.mean,
      subjectMean: subject?.mean ?? exam.mean,
    });
  }

  // Keep the official D1, D2, D3, Z1 order.
  exams.sort(
    (a, b) =>
      overview.exams.findIndex((e) => e.key === a.examKey) -
      overview.exams.findIndex((e) => e.key === b.examKey),
  );

  const points = exams.map((e) => e.points);
  const totalPoints = sum(points);
  const passedExamsCount = exams.filter((e) => e.passed).length;

  // Best / worst by national standing, so a 40 in a hard exam beats a 40 in an easy one.
  const byStanding = [...exams].sort((a, b) => a.topShare - b.topShare);

  let overallRank: number | undefined;
  let overallTopShare: number | undefined;
  if (exams.length === overview.exams.length) {
    const standing = standingInDistribution(totalPoints, overview.totalDistribution);
    overallRank = standing.rank;
    overallTopShare = standing.topShare;
  }

  return {
    id,
    year: overview.year,
    averagePoints: getAverage(points),
    averageGrade: getAverage(exams.map((e) => e.grade)),
    totalPoints,
    bestExam: byStanding[0],
    worstExam: exams.length > 1 ? byStanding[byStanding.length - 1] : undefined,
    passedExamsCount,
    failedExamsCount: exams.length - passedExamsCount,
    overallRank,
    overallTopShare,
    exams,
  };
}
