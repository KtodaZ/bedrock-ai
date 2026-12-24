import { loadExplorerData } from "./dataExplorerSource";
import { computeChallenge } from "./ehChallenge";
import { fetchAttendance, fetchEhAttributions, fetchResurrectionAttributions } from "./sheet";
import { WRAPPED_YEAR, buildWrapped, wrappedNames } from "./wrapped";
import { buildDeep } from "./wrappedDeep";
import { buildAos } from "./wrappedAo";
import { buildRegion } from "./wrappedRegion";

/**
 * One man's whole story: him, any AO he runs, and Bedrock. Read on the server from the
 * cached sheet, so a phone gets his numbers instead of every row.
 */
export async function loadWrapped(name: string) {
  const [data, attendance, ehLog, resurrections] = await Promise.all([
    loadExplorerData(),
    fetchAttendance(),
    fetchEhAttributions(),
    fetchResurrectionAttributions(),
  ]);
  const rows = attendance.filter((r) => r.date <= `${WRAPPED_YEAR}-12-31`);
  const challenge = computeChallenge(rows, ehLog, "year", resurrections);
  const stats = buildWrapped(data, challenge, name);
  const region = buildRegion(data);
  return stats && region ? { stats, deep: buildDeep(data, challenge, stats), region, aos: buildAos(data, stats.name) } : null;
}
export async function loadWrappedNames() {
  return wrappedNames(await loadExplorerData());
}
export async function loadRegion() {
  return buildRegion(await loadExplorerData());
}
