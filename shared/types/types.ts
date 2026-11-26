/** A raw row as written by scripts/extraction/main.py. */
export type ExtractedType = {
  ID: string;
  Lënda: string;
  "Pikë Totale": number;
  "Nota e Shkallëzuar": number;
  Nota: number;
};

export type ExamKey = "letersi" | "matematike" | "gjuhe_e_huaj" | "lende_me_zgjedhje";

export type FormatedData = {
  id: string;
  subject: string;
  points: number;
  /** Official grade, 4–10. */
  roundedGrade: number;
  /** Scaled (decimal) grade, 4.00–10.00. */
  grade: number;
};

export type PointBucket = {
  from: number;
  to: number;
  count: number;
};

/** Summary statistics on the 0–60 points scale. */
export type Summary = {
  count: number;
  mean: number;
  median: number;
  std: number;
  min: number;
  max: number;
  p10: number;
  p25: number;
  p75: number;
  p90: number;
  /** Share (0–1) with points ≥ PASSING_SCORE. */
  passRate: number;
  /** Share (0–1) that scored the full 60 points. */
  perfectRate: number;
  /** Mean of the scaled decimal grade. */
  gradeAverage: number;
};

export type SubjectOverview = Summary & {
  name: string;
  /** Count per point, index 0–60. */
  distribution: number[];
};

export type ExamOverview = Summary & {
  key: ExamKey;
  code: string;
  title: string;
  short: string;
  distribution: number[];
  /** Count per official grade, index 0 → grade 4 … index 6 → grade 10. */
  gradeDistribution: number[];
  /** Sub-subjects (e.g. "ANGLISHT (B2)"), largest first. */
  subjects: SubjectOverview[];
};

export type YearOverview = {
  year: number;
  /** Unique candidate IDs across all exams. */
  candidates: number;
  /** Candidates that sat all four exams. */
  fullCandidates: number;
  /** Candidates that passed every exam they sat. */
  allPassed: number;
  /** Total points over the four exams (0–240), for candidates with all four. */
  totalDistribution: number[];
  /** Mean of the four scaled grades, binned by 0.5 from 4.0 to 10.0 (13 bins). */
  averageGradeDistribution: number[];
  exams: ExamOverview[];
};

export type DataIndex = {
  years: number[];
  latest: number;
  generatedAt: string;
};

/**
 * Compact per-exam result stored in the student shards:
 * [examIndex, subjectIndex, points, scaledGrade, grade]
 * `examIndex` points into YearOverview.exams and `subjectIndex` into that exam's subjects.
 */
export type StudentExamTuple = [number, number, number, number, number];

/** students/<prefix>.json */
export type StudentShard = Record<string, StudentExamTuple[]>;

/** A student's exam result with its national context, computed in the browser. */
export type StudentExamStats = {
  examKey: ExamKey;
  examTitle: string;
  examShort: string;
  subject: string;
  points: number;
  grade: number;
  roundedGrade: number;
  passed: boolean;
  /** 1 + number of candidates with more points in the same exam. */
  rank: number;
  /** Share of candidates with the same or more points (0–1) — "top X%". */
  topShare: number;
  /** Share of candidates with strictly fewer points (0–1). */
  betterThan: number;
  /** Same three measures, but only against candidates of the same sub-subject. */
  subjectRank: number;
  subjectTopShare: number;
  subjectCount: number;
  examCount: number;
  nationalMean: number;
  subjectMean: number;
};

export type StudentStats = {
  id: string;
  year: number;
  averagePoints: number;
  averageGrade: number;
  totalPoints: number;
  bestExam?: StudentExamStats;
  worstExam?: StudentExamStats;
  passedExamsCount: number;
  failedExamsCount: number;
  /** Rank by total points among candidates that sat all four exams. */
  overallRank?: number;
  overallTopShare?: number;
  exams: StudentExamStats[];
};
