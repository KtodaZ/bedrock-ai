/** What the "Ask about this view" sheet shows for the page the reader is on. No AI calls. */
export interface AskContext {
  /** Chip text naming the page and its filters. */
  label: string;
  /** Text the question box starts with; carries the page's AO, PAX, and filters into the question. */
  prefix: string;
  /** Ready-made questions, each naming the same AO, PAX, and filters. */
  suggestions: string[];
}

const VIEW_LABELS: Record<string, string> = {
  pax: "PAX stats",
  qsource: "Qsource",
  kotter: "Kotter list",
  qkotter: "Q Kotter list",
  aos: "Monthly AOs",
  raw: "Raw attendance",
};
const FLAG_LABELS: Record<string, string> = { post: "posts", q: "Qs", fng: "FNGs", qs: "Qsource", qsq: "Qsource Qs" };
const YEAR = /^20\d{2}$/;
const MONTH = /^(0[1-9]|1[0-2])$/;
const DATE = /^20\d{2}-\d{2}-\d{2}$/;

const join = (...parts: string[]) => parts.filter(Boolean).join(" · ");
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function monthName(year: string, month: string) {
  return new Date(`${year}-${month}-01T00:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", year: "numeric" });
}

/** The attendance period as a label and as a phrase ("in November 2026"); empty for the page default. */
function attendancePeriod(params: URLSearchParams) {
  const period = params.get("period");
  const year = params.get("year") ?? "";
  const month = params.get("month") ?? "";
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  if (period === "all") return { label: "All time", phrase: "across all recorded attendance" };
  if (period === "month" && YEAR.test(year) && MONTH.test(month)) {
    const name = monthName(year, month);
    return { label: name, phrase: `in ${name}` };
  }
  if (period === "custom" && DATE.test(from) && DATE.test(to)) return { label: `${from} to ${to}`, phrase: `from ${from} to ${to}` };
  if (YEAR.test(year)) return { label: year, phrase: `in ${year}` };
  return { label: "", phrase: "" };
}

export function askContext(path: string, params: URLSearchParams): AskContext {
  if (path.startsWith("/data/aos")) {
    const ao = params.get("ao");
    const weeks = params.get("weeks");
    const span = weeks === "all" ? "across all recorded weeks" : weeks && /^\d+$/.test(weeks) ? `over the last ${weeks} weeks` : "";
    if (ao) {
      const at = [`at ${ao}`, span].filter(Boolean).join(" ");
      return {
        label: join(`AO: ${ao}`, weeks === "all" ? "All weeks" : weeks ? `Last ${weeks} weeks` : ""),
        prefix: `${capitalize(at)}, `,
        suggestions: [`Who Qs most ${at}?`, `How does turnout ${at} compare with other AOs?`, `Who are the regulars ${at}?`],
      };
    }
    return { label: "AOs", prefix: "", suggestions: ["Which AO has the best turnout lately?", "Which AOs are growing?", "Which AO had the biggest workout this year?"] };
  }
  if (path.startsWith("/data/trends")) {
    const aos = params.getAll("ao");
    const weeks = params.get("weeks");
    const span = weeks && /^\d+$/.test(weeks) ? `over the last ${weeks} weeks` : "";
    const scope = [aos.length ? `for ${aos.join(", ")}` : "", span].filter(Boolean).join(" ");
    if (scope)
      return {
        label: join("Trends", aos.join(", "), weeks ? `Last ${weeks} weeks` : ""),
        prefix: `${capitalize(scope)}, `,
        suggestions: [`How has turnout changed ${scope}?`, `Which weekday turns out best ${scope}?`, aos.length > 1 ? `Which of ${aos.join(", ")} is growing fastest?` : `Which AOs are growing ${span || "lately"}?`],
      };
    return { label: "Trends", prefix: "", suggestions: ["Which AOs are growing?", "Which weekday turns out best?", "How does turnout this month compare with last year?"] };
  }
  if (path.startsWith("/data/milestones"))
    return { label: "Milestones", prefix: "", suggestions: ["Who is closest to 500 posts?", "Who reached a milestone this month?", "Who will hit 1,000 posts next?"] };
  if (path.startsWith("/data/community"))
    return { label: "Community", prefix: "", suggestions: ["Which FNGs came back for a second workout?", "Who's ready to lead their first Q?", "Who has invited the most FNGs?"] };
  if (path.startsWith("/eh-challenge")) {
    const match = path.match(/^\/eh-challenge\/person\/([^/]+)/);
    let person: string | null = null;
    try { person = match ? decodeURIComponent(match[1]) : null; } catch { person = null; }
    const year = params.get("period") === "year";
    const when = year ? "this year" : "in the 2026 EH Challenge";
    if (person)
      return { label: join(`EH Challenge: ${person}`, year ? "This Year" : ""), prefix: `For ${person} ${when}, `, suggestions: [`How many FNGs has ${person} invited ${when}?`, `Which of ${person}'s FNGs came back ${when}?`] };
    return { label: year ? "EH Challenge · This Year" : "EH Challenge", prefix: "", suggestions: [year ? "Who has invited the most FNGs this year?" : "Who leads the 2026 EH Challenge?", `How many FNGs have we had ${when}?`, `Which FNGs ${when} came back for a second workout?`] };
  }
  if (path.startsWith("/data")) {
    const pax = params.get("pax");
    if (pax)
      return {
        label: `PAX: ${pax}`,
        prefix: `For ${pax}, `,
        suggestions: [`How often has ${pax} posted this year?`, `Who does ${pax} post with most?`, `When will ${pax} reach the next post milestone?`],
      };
    const view = VIEW_LABELS[params.get("view") ?? "pax"] ?? VIEW_LABELS.pax;
    const site = params.get("site") ?? "";
    const region = params.get("region");
    const regionText = region === "bedrock" ? "Bedrock Roster PAX" : region === "other" ? "PAX from other regions" : "";
    const flags = (params.get("flags") ?? "").split(",").map((f) => FLAG_LABELS[f]).filter(Boolean);
    const period = attendancePeriod(params);
    const search = params.get("search") ?? "";
    // One phrase carries every filter, so the question asks about the rows on screen.
    const scope = [
      site ? `at ${site}` : "",
      period.phrase,
      regionText ? `among ${regionText}` : "",
      flags.length ? `counting only ${flags.join(" and ")}` : "",
      search ? `for names matching "${search}"` : "",
    ].filter(Boolean).join(" ");
    const label = join(`Attendance: ${view}`, site, period.label, regionText, flags.join(", "), search ? `“${search}”` : "");
    if (!scope)
      return { label, prefix: "", suggestions: ["Who posted the most this month?", "Who's on the Kotter list?", "Which FNGs came back for a second workout?"] };
    return {
      label,
      prefix: `${capitalize(scope)}, `,
      suggestions: [`Who posted the most ${scope}?`, `Who led the most Qs ${scope}?`, `Which FNGs ${scope} came back for a second workout?`],
    };
  }
  return { label: "Bedrock attendance", prefix: "", suggestions: ["Who is showing up the most in the last 30 days?", "Who needs a shout out to come back?"] };
}

/**
 * Where an old chat-first home link (/?tab=eh or /?tab=data) now lives, keeping its other
 * parameters and section so a bookmark opens the same filtered view. Null for anything else.
 */
export function legacyTabTarget(params: URLSearchParams, hash = ""): string | null {
  const tab = params.get("tab");
  const path = tab === "eh" ? "/eh-challenge" : tab === "data" ? "/data" : null;
  if (!path) return null;
  const rest = new URLSearchParams(params);
  rest.delete("tab");
  const query = rest.toString();
  return path + (query ? `?${query}` : "") + hash;
}
