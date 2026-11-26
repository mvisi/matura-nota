/**
 * Turns the extracted PDF tables into the static files the frontend reads:
 *
 *   public/data/index.json            available years
 *   public/data/<year>.json           national aggregates for one year
 *   public/data/students/<prefix>.json  compact per-student results, sharded by ID prefix
 *
 * Run with `bun run data:prepare`.
 */
import { mkdir, readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import {
  EXAMS,
  GRADES,
  MAX_POINTS,
  MIN_SUBJECT_SIZE,
  PASSING_SCORE,
  PREFIX,
} from "@shared/consts";
import type {
  DataIndex,
  ExamOverview,
  ExtractedType,
  FormatedData,
  StudentExamTuple,
  StudentShard,
  SubjectOverview,
  YearOverview,
} from "@shared/types/types";
import {
  createPointDistribution,
  getAverage,
  summarizeDistribution,
} from "@shared/utils/statistics";
import { converToProperObject } from "@shared/utils/utils";

const INPUT_FOLDER = "./scripts/extraction/data/out";
const OUTPUT_FOLDER = "./public/data";
const STUDENTS_FOLDER = join(OUTPUT_FOLDER, "students");

async function readJson<T>(path: string): Promise<T | null> {
  const file = Bun.file(path);
  return (await file.exists()) ? ((await file.json()) as T) : null;
}

async function writeJson(path: string, data: unknown, pretty = false) {
  await Bun.write(path, JSON.stringify(data, null, pretty ? 2 : undefined));
}

function round(value: number, digits = 3) {
  const f = 10 ** digits;
  return Math.round(value * f) / f;
}

function summarize(records: FormatedData[]) {
  const distribution = createPointDistribution(
    records.map((r) => r.points),
    MAX_POINTS + 1,
  );
  const stats = summarizeDistribution(distribution, PASSING_SCORE);

  return {
    distribution,
    ...stats,
    mean: round(stats.mean),
    std: round(stats.std),
    passRate: round(stats.passRate, 5),
    perfectRate: round(stats.perfectRate, 5),
    gradeAverage: round(getAverage(records.map((r) => r.grade))),
  };
}

async function prepareYear(year: string, shards: Map<string, StudentShard>) {
  const exams: ExamOverview[] = [];
  const perStudent = new Map<string, { points: number[]; grades: number[] }>();

  for (const meta of EXAMS) {
    const raw = await readJson<ExtractedType[]>(join(INPUT_FOLDER, year, `${meta.key}.json`));
    if (!raw) {
      console.warn(`  ${year}: missing ${meta.key}.json — skipped`);
      continue;
    }

    const records = converToProperObject(raw);

    // Sub-subjects, largest first.
    const bySubject = new Map<string, FormatedData[]>();
    for (const r of records) {
      const rows = bySubject.get(r.subject);
      if (rows) rows.push(r);
      else bySubject.set(r.subject, [r]);
    }
    const subjects: SubjectOverview[] = [...bySubject]
      .map(([name, rows]) => ({ name, ...summarize(rows) }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    const subjectIndex = new Map(subjects.map((s, i) => [s.name, i]));

    const gradeDistribution = GRADES.map(
      (g) => records.filter((r) => r.roundedGrade === g).length,
    );

    const examIndex = exams.length;
    exams.push({ ...meta, ...summarize(records), gradeDistribution, subjects });

    for (const r of records) {
      const prefix = r.id.slice(0, PREFIX);
      const shard = shards.get(prefix) ?? {};
      const tuple: StudentExamTuple = [
        examIndex,
        subjectIndex.get(r.subject)!,
        r.points,
        r.grade,
        r.roundedGrade,
      ];
      (shard[r.id] ??= []).push(tuple);
      shards.set(prefix, shard);

      const entry = perStudent.get(r.id) ?? { points: [], grades: [] };
      entry.points.push(r.points);
      entry.grades.push(r.grade);
      perStudent.set(r.id, entry);
    }

    const small = subjects.filter((s) => s.count < MIN_SUBJECT_SIZE).length;
    console.log(
      `  ${year} ${meta.code} ${meta.short}: ${records.length} results, ${subjects.length} subjects (${small} small)`,
    );
  }

  const totalDistribution = Array<number>(MAX_POINTS * exams.length + 1).fill(0);
  const averageGradeDistribution = Array<number>(13).fill(0);
  let fullCandidates = 0;
  let allPassed = 0;

  for (const { points, grades } of perStudent.values()) {
    if (points.every((p) => p >= PASSING_SCORE)) allPassed++;
    if (points.length !== exams.length) continue;

    fullCandidates++;
    totalDistribution[points.reduce((a, b) => a + b, 0)]++;
    const avg = getAverage(grades);
    averageGradeDistribution[Math.min(12, Math.floor((avg - 4) / 0.5))]++;
  }

  const overview: YearOverview = {
    year: Number(year),
    candidates: perStudent.size,
    fullCandidates,
    allPassed,
    totalDistribution,
    averageGradeDistribution,
    exams,
  };

  await writeJson(join(OUTPUT_FOLDER, `${year}.json`), overview);
  console.log(
    `  ${year}: ${perStudent.size} candidates, ${fullCandidates} sat all ${exams.length} exams`,
  );
}

async function main() {
  const years = (await readdir(INPUT_FOLDER, { withFileTypes: true }))
    .filter((d) => d.isDirectory() && /^\d{4}$/.test(d.name))
    .map((d) => d.name)
    .sort();

  if (years.length === 0) throw new Error(`No year folders in ${INPUT_FOLDER}`);

  await rm(STUDENTS_FOLDER, { recursive: true, force: true });
  await rm(join(OUTPUT_FOLDER, "overview.json"), { force: true });
  await mkdir(STUDENTS_FOLDER, { recursive: true });

  const shards = new Map<string, StudentShard>();
  for (const year of years) {
    console.log(`Preparing ${year}`);
    await prepareYear(year, shards);
  }

  await Promise.all(
    [...shards].map(([prefix, shard]) => writeJson(join(STUDENTS_FOLDER, `${prefix}.json`), shard)),
  );
  console.log(`Wrote ${shards.size} student shards`);

  const index: DataIndex = {
    years: years.map(Number).sort((a, b) => b - a),
    latest: Math.max(...years.map(Number)),
    generatedAt: new Date().toISOString(),
  };
  await writeJson(join(OUTPUT_FOLDER, "index.json"), index, true);
}

await main();
