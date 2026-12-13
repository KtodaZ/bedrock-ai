/** What the "Ask about this view" sheet shows for the page the reader is on. No AI calls. */
export interface AskContext {
  /** Chip text naming the page and its filters. */
  label: string;
  /** Text the question box starts with. */
  prefix: string;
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

function periodLabel(params: URLSearchParams) {
  const period = params.get("period");
  const year = params.get("year");
  const month = params.get("month");
  if (period === "all") return "All time";
  if (period === "month" && year && month)
    return new Date(`${year}-${month}-01T00:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", year: "numeric" });
  if (period === "custom" && params.get("from") && params.get("to")) return `${params.get("from")} to ${params.get("to")}`;
  if (year) return year;
  return "";
}

const join = (...parts: string[]) => parts.filter(Boolean).join(" · ");

export function askContext(path: string, params: URLSearchParams): AskContext {
  if (path.startsWith("/data/aos")) {
    const ao = params.get("ao");
    if (ao)
      return {
        label: `AO: ${ao}`,
        prefix: `At ${ao}, `,
        suggestions: [`Who Qs most at ${ao}?`, `How does turnout at ${ao} compare with other AOs?`, `Who are the regulars at ${ao} this year?`],
      };
    return { label: "AOs", prefix: "", suggestions: ["Which AO has the best turnout lately?", "Which AOs are growing?", "Which AO had the biggest workout this year?"] };
  }
  if (path.startsWith("/data/trends"))
    return { label: "Trends", prefix: "", suggestions: ["Which AOs are growing?", "Which weekday turns out best?", "How does turnout this month compare with last year?"] };
  if (path.startsWith("/data/milestones"))
    return { label: "Milestones", prefix: "", suggestions: ["Who is closest to 500 posts?", "Who reached a milestone this month?", "Who will hit 1,000 posts next?"] };
  if (path.startsWith("/data/community"))
    return { label: "Community", prefix: "", suggestions: ["Which FNGs came back for a second workout?", "Who's ready to lead their first Q?", "Who has invited the most FNGs?"] };
  if (path.startsWith("/eh-challenge")) {
    const match = path.match(/^\/eh-challenge\/person\/([^/]+)/);
    let person: string | null = null;
    try { person = match ? decodeURIComponent(match[1]) : null; } catch { person = null; }
    if (person)
      return { label: `EH Challenge: ${person}`, prefix: `For ${person}, `, suggestions: [`How many FNGs has ${person} invited this year?`, `Which of ${person}'s FNGs came back?`] };
    return { label: "EH Challenge", prefix: "", suggestions: ["Who leads the EH Challenge?", "How many FNGs have we had in the challenge so far?", "Which FNGs from the challenge came back?"] };
  }
  if (path.startsWith("/data")) {
    const pax = params.get("pax");
    if (pax)
      return {
        label: `PAX: ${pax}`,
        prefix: `For ${pax}, `,
        suggestions: [`How often has ${pax} posted this year?`, `Who does ${pax} post with most?`, `When will ${pax} reach the next post milestone?`],
      };
    const view = VIEW_LABELS[params.get("view") ?? "pax"] ?? "Attendance";
    const site = params.get("site") ?? "";
    return {
      label: join(`Attendance: ${view}`, site, periodLabel(params)),
      prefix: site ? `At ${site}, ` : "",
      suggestions: ["Who posted the most this month?", "Who's on the Kotter list?", "Which FNGs came back for a second workout?"],
    };
  }
  return { label: "Bedrock attendance", prefix: "", suggestions: ["Who is showing up the most in the last 30 days?", "Who needs a shout out to come back?"] };
}
