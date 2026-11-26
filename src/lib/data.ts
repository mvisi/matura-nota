import { PREFIX, yearFromId } from "@shared/consts";
import type {
  DataIndex,
  StudentShard,
  StudentStats,
  YearOverview,
} from "@shared/types/types";
import { computeStudentStats } from "@shared/utils/student";

const BASE = `${import.meta.env.BASE_URL}data`;

const requests = new Map<string, Promise<unknown>>();

/** Fetches JSON once per URL; failed requests are evicted so they can be retried. */
function getJson<T>(url: string): Promise<T> {
  let req = requests.get(url) as Promise<T> | undefined;
  if (!req) {
    req = fetch(url).then((res) => {
      if (!res.ok) throw new Error(`Kërkesa dështoi (${res.status})`);
      return res.json() as Promise<T>;
    });
    req.catch(() => requests.delete(url));
    requests.set(url, req);
  }
  return req;
}

export const loadIndex = () => getJson<DataIndex>(`${BASE}/index.json`);

export const loadYear = (year: number) => getJson<YearOverview>(`${BASE}/${year}.json`);

export async function loadAllYears(index: DataIndex): Promise<YearOverview[]> {
  const years = await Promise.all(index.years.map(loadYear));
  return years.sort((a, b) => a.year - b.year);
}

export class StudentNotFoundError extends Error {}

export const ID_PATTERN = /^\d{12,13}$/;

export async function loadStudent(id: string, index: DataIndex): Promise<StudentStats> {
  const year = yearFromId(id);
  if (!index.years.includes(year)) {
    throw new StudentNotFoundError(
      `Nuk ka të dhëna për vitin ${year}. Vitet e disponueshme: ${index.years.join(", ")}.`,
    );
  }

  let shard: StudentShard;
  try {
    shard = await getJson<StudentShard>(`${BASE}/students/${id.slice(0, PREFIX)}.json`);
  } catch {
    throw new StudentNotFoundError("Kandidati me këtë ID nuk u gjet. Kontrolloni ID-në.");
  }

  const tuples = shard[id];
  if (!tuples) {
    throw new StudentNotFoundError("Kandidati me këtë ID nuk u gjet. Kontrolloni ID-në.");
  }

  return computeStudentStats(id, tuples, await loadYear(year));
}
