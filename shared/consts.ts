import type { ExamKey, PointBucket } from "./types/types";

/** Exams in the official order (D1, D2, D3, Z1). File stems match the extraction output. */
export const EXAMS: readonly {
  key: ExamKey;
  code: string;
  title: string;
  short: string;
}[] = [
  { key: "letersi", code: "D1", title: "Gjuhë Shqipe dhe Letërsi", short: "Letërsi" },
  { key: "matematike", code: "D2", title: "Matematikë", short: "Matematikë" },
  { key: "gjuhe_e_huaj", code: "D3", title: "Gjuhë e Huaj", short: "Gjuhë e Huaj" },
  { key: "lende_me_zgjedhje", code: "Z1", title: "Lëndë me Zgjedhje", short: "Me Zgjedhje" },
] as const;

export const MAX_POINTS = 60;

/** 15 / 60 points is the lowest score that earns grade 5 (the pass mark) in every exam. */
export const PASSING_SCORE = 15;
export const PASSING_GRADE = 5;

/** Grades run from 4 (fail) to 10. */
export const GRADES = [4, 5, 6, 7, 8, 9, 10] as const;

/** Official points → grade bands (identical for every exam in 2024–2026). */
export const GRADE_BANDS: (PointBucket & { grade: number })[] = [
  { grade: 4, from: 0, to: 14, count: 0 },
  { grade: 5, from: 15, to: 21, count: 0 },
  { grade: 6, from: 22, to: 28, count: 0 },
  { grade: 7, from: 29, to: 36, count: 0 },
  { grade: 8, from: 37, to: 44, count: 0 },
  { grade: 9, from: 45, to: 52, count: 0 },
  { grade: 10, from: 53, to: 60, count: 0 },
];

/** Lowest score that earns grade 10. */
export const TOP_GRADE_SCORE = 53;

/** Student shards are grouped by the first PREFIX digits of the 12-digit ID. */
export const PREFIX = 7;

/** Sub-subjects with fewer candidates than this are too small for rankings. */
export const MIN_SUBJECT_SIZE = 50;

export const SOURCE_URL = "https://qsha.gov.al/";

/** The first two digits of a candidate ID are the exam year (25xxxxxxxxxx → 2025). */
export function yearFromId(id: string): number {
  return 2000 + Number(id.slice(0, 2));
}
