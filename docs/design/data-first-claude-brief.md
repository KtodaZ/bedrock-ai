Bedrock Data — data-first redesign

Product: Bedrock Data (data.f3bedrock.com), a public Next.js web app for F3 Bedrock, a men's workout group. PAX (members) mostly open it on phones. It reads attendance from a Google Sheet. Target widths: phone 390px first, plus one desktop frame at 1280px.

Today the app opens on an AI chat ("Ask about your F3 workout attendance"), with a pill toggle in the header: Chat | EH Challenge | Data. The Data area has its own sub-nav: Attendance, Trends, AOs, Milestones, Community. Chat has a sidebar of saved chats. Most visitors want to look up numbers, so we want to rearrange the site: data first, chat secondary.

Please place each attached screenshot on its own artboard labeled "Current" as the baseline.

This is a complete redesign: both the information architecture and the visual style are open. The current look is dark near-black purple (#07070f background, #11101e fields, #343043 borders), pale text, a violet-to-blue gradient (#7c3aed → #2563eb) for active navigation, lavender #a78bfa links, and the system font. You may keep, evolve, or replace it. At least one direction should evolve the current dark purple identity; at least one should try a clearly different visual style that suits a fitness group's stats site (think sports-stats app, not generic SaaS). Whatever the style: readable on a phone outdoors, compact data tables with a sticky name column that scroll horizontally on phones, tabular right-aligned numbers, tap targets at least 40px, visible focus states, and color never the only signal.

What exists (all of it stays; nothing new is added):
1. Home today = AI chat with suggested questions, saved-chat sidebar, streamed answers with links to matching Data pages and "query details" under each answer. Paid, rate-limited.
2. Attendance (/data): last-7-days summary strip, PAX summary table with search and filters (name, date range, AO, region, attendance flags), views for Qsource, Kotter, Q Kotter, monthly AO coverage, raw attendance; share link, CSV export. Tap a name → PAX profile (all-time posts, swipeable month/year/over-time calendar, AO counts, milestones, shared workouts).
3. Trends: turnout graphs, compare up to 4 AOs, AO growth ranking, weekday turnout, weekly heatmap.
4. AOs: list of AOs; AO detail page (turnout over time, year over year, top PAX, top Qs, biggest workouts, best days, compare with another AO).
5. Milestones: forecasts for 100/500/1,000-post milestones and recently reached ones.
6. Community: FNG follow-through by month, EH family tree, PAX ready for a first Q, Q ratios, run vs beatdown Q leaders.
7. EH Challenge: deterministic leaderboard (2026 Challenge Oct 15–Dec 31 with 50-FNG goal, default; This Year with 100-FNG goal), points guide, person profiles, correction form. No AI.
8. Secondary pages: How it works, Connect (MCP connector for your own AI agent).

Design goals:
- Landing page is a data home/dashboard: region pulse (last 7 days), quick PAX/AO search, entry points to Attendance, Trends, AOs, Milestones, Community, and the EH Challenge standing (goal progress, top 3). Real F3 terms, concrete copy, no marketing filler.
- One primary navigation across the whole app (bottom tab bar on phones is fine to explore; desktop top nav or left rail). EH Challenge stays a first-class destination.
- Chat becomes secondary but easy to reach: e.g. an "Ask" entry in nav, a compact "Ask a question" box on the dashboard, and/or an ask button on data pages that pre-fills context. Chat must still show that answers come from lookups/SQL and can be wrong — don't claim it can't make mistakes.
- Search (people and AOs) should be reachable from everywhere.

Use placeholder names like "PAX Name", "Hammer", "Gravel" and AO names like "The Quarry", "Bedrock Ridge" — no real people.

Deliverables, phone frames (390px) unless noted:
- 3 distinct directions (navigation/IA plus visual style). For each, include a short token sheet (colors, type scale, radii) and: Home dashboard, Attendance list, PAX profile, the Ask/chat screen, and how you reach chat from a data page. One-line rationale per direction.
- One 1280px desktop Home frame for each direction.
- Next to them, the attached current screens as the baseline.

Start writing files now; don't do further research or planning.
