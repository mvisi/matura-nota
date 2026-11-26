import type { ExtractedType, FormatedData } from "../types/types";

export function converToProperObject(data: ExtractedType[]): FormatedData[] {
  return data.map((d) => ({
    id: d.ID,
    subject: d.Lënda,
    points: Math.round(d["Pikë Totale"]),
    roundedGrade: Math.round(d.Nota),
    grade: d["Nota e Shkallëzuar"],
  }));
}

export { formatSubject } from "./format";
