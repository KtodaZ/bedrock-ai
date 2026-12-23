import { loadExplorerData } from "./dataExplorerSource";
import { computeChallenge } from "./ehChallenge";
import { fetchAttendance, fetchEhAttributions, fetchResurrectionAttributions } from "./sheet";
import { WRAPPED_YEAR, buildWrapped, wrappedNames } from "./wrapped";
import { buildRegion } from "./wrappedRegion";

/** Server-side reads of the cached sheet, so a phone gets one man's numbers instead of every row. */
export async function loadWrapped(name: string) {
  const [data, attendance, ehLog, resurrections] = await Promise.all([
    loadExplorerData(),
    fetchAttendance(),
    fetchEhAttributions(),
    fetchResurrectionAttributions(),
  ]);
  const rows = attendance.filter((r) => r.date <= `${WRAPPED_YEAR}-12-31`);
  return buildWrapped(data, computeChallenge(rows, ehLog, "year", resurrections), name);
}
export async function loadWrappedNames() {
  return wrappedNames(await loadExplorerData());
}
export async function loadRegion() {
  return buildRegion(await loadExplorerData());
}
