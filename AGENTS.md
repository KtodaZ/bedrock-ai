# Working on Bedrock Data

## Read first

This is the Next.js app at https://data.f3bedrock.com. It has four separate features: attendance chat, a read-only data explorer, a deterministic EH Challenge leaderboard, and a read-only MCP connector. The leaderboard does not use AI.

Read [README.md](README.md) for the product and local setup, [docs/architecture.md](docs/architecture.md) for data flows and implementation, and [docs/operations.md](docs/operations.md) for configuration, deployment, and troubleshooting. Check the implementation before changing behavior; these docs describe the current system, not a backlog.

## Where to look

| Question or change | Start here |
| --- | --- |
| App shell: header, desktop nav, phone tabs, search, Ask about this view | `app/AppShell.tsx`, `lib/askContext.ts` |
| Home dashboard | `app/page.tsx`, `app/HomeDashboard.tsx` |
| Ask (chat) UI, saved chats, banner | `app/ask/AskChat.tsx` |
| Attendance page, filters, attendance profiles | `app/DataExplorer.tsx`, `lib/dataExplorer.ts` |
| Attendance graphs, AO comparisons and growth, weekday turnout, heatmap, last-7-days strip | `app/AttendanceTrends.tsx`, `app/RegionPulse.tsx`, `lib/attendanceTrends.ts` |
| Milestone forecasts and reached milestones | `app/Milestones.tsx`, `lib/milestones.ts` |
| FNG follow-through, EH family tree, Q leaders, run/beatdown AO types | `app/Community.tsx`, `lib/community.ts` |
| AO list and AO detail pages | `app/AoPages.tsx`, `lib/aoProfile.ts` |
| 2026 Wrapped: start page, personal, site Q and Bedrock chapters, trading card image | `app/wrapped/`, `lib/wrapped.ts`, `lib/wrappedAo.ts`, `lib/wrappedRegion.ts`, `lib/wrappedDeep.ts` (Dig deeper), `lib/wrappedQuiz.ts` |
| Profile month/year/over-time views | `app/PaxActivity.tsx`, `lib/paxActivity.ts`, `app/SwipeViews.tsx` |
| Public data snapshot and source fields | `app/api/data/route.ts`, `lib/dataExplorerSource.ts` |
| AI model, prompts, tool loop, SSE events | `app/api/chat/route.ts` |
| Chat lookup tools, name resolution, page links | `lib/chatTools.ts` |
| AI quota and paid-call rejection | `lib/aiRateLimit.ts` |
| Chat page buttons, deep-link schema (`LINK_ROUTES`), link checks | `lib/chatPages.ts`, `lib/useLinkedSection.ts` |
| Saved chats, streaming, answer recovery after dropped connections | `lib/chatSession.ts`, `app/api/chat/result/route.ts` |
| Attendance CSV, SQLite schema, SQL helpers | `lib/attendance-db.ts` |
| Roster, region eligibility, EH and return attributions | `lib/sheet.ts` |
| Point values, periods, themes, standings, Band text | `lib/ehChallenge.ts` |
| Leaderboard controls and infographic | `app/EhChallenge.tsx`, `app/PointsGuide.tsx` |
| Person profiles, milestones, badges | `app/PersonDetail.tsx`, `lib/ehProfile.ts` |
| Correction form, validation, public history | `app/EhCorrectionForm.tsx`, `lib/ehCorrections.ts`, `app/EhCorrectionHistory.tsx` |
| Durable correction storage and Discord delivery | `lib/ehCorrectionStore.ts` |
| MCP auth, methods, tools | `app/api/mcp/route.ts` |
| Connector instructions and public help | `app/connect/page.tsx`, `app/how-it-works/page.tsx` |
| SQLite WebAssembly deployment bundle | `next.config.ts` |

## Spreadsheet edits require explicit permission

The F3 Bedrock Data spreadsheet is not ours; another person owns and maintains it. Treat it as someone else's working system. Preserve the maintainer's familiar tabs and workflow, keep any approved edits narrowly scoped, and avoid unsolicited cleanup, reformatting, or restructuring. Prefer adapting the app to the existing sheet over changing the sheet for the app.

Never edit a spreadsheet without the user's explicit permission for the specific changes. This includes the F3 Bedrock Data Google Sheet, Excel workbooks, and any replacement or connected spreadsheet, whether accessed through a browser, connector, API, script, or automation.

- Reading, inspecting, and preparing proposed changes are allowed without write permission.
- Before any unapproved write, show the proposed changes and ask for explicit approval. Identify the spreadsheet, affected tabs/ranges, and what will change. If the user has already explicitly authorized those exact changes in the current task, proceed only within that scope.
- Writes include cell values, formulas, formatting, validation, rows/columns, tabs, sharing permissions, and deletions. Edit access, available credentials, or a general request to fix the app does not grant permission to change a spreadsheet.
- EH correction submissions remain review records; they are not permission to update the source sheet. Do not add automatic spreadsheet writes or a background process that bypasses this rule.
- If permission is missing or ambiguous, continue read-only work and leave the spreadsheet unchanged until the user approves.

## Rules to preserve

- The existing Google Sheet is authoritative. Read its attendance and Roster tabs; do not introduce an EH Log dependency or a separate source for standings.
- An FNG counts for the challenge only when attendance marks him as an FNG and his Roster `Region` is Bedrock. A visitor or first Bedrock post alone does not qualify.
- Treat a nonblank Roster `EH'er` as confirmed. Do not add approval status, Band inference, or a separate confirmation gate to existing attributions.
- Correction submissions are saved for review. They never update the sheet or standings automatically. Resolve submitted names to existing Roster spellings; keep the public-history/Discord disclosure.
- Resurrection credit goes to `Brought back by`, not the original EH'er. Require `Return date` in The Resurrection week (Oct 25–31) and a matching post whose previous recorded post is on or before Jul 25, 2026. Family Tree credits the person inviting his first recorded FNG; upstream referral points are separate.
- Default to 2026 Challenge and list it first. This Year has a 100-FNG annual goal, invitation stats, and no competition points. The `challenge` view scores the Oct 15–Dec 31, 2026 cohort toward a separate 50-FNG goal and stops counting workouts at Dec 31. Only This Year and 2026 Challenge are available; removed month/all preferences and links fall back to challenge. Annual stats and theme status follow attendance dates, not the computer's calendar date. Preserve the point schedule in the architecture guide.
- Follow Clove’s 2026 theme calendar in the architecture guide. Double Down Week (Nov 1–7) adds +5 per FNG first post, so two FNGs earn 20 points. Cold Call, Wild Card, Office Space, and Neighborly Nudge can't be checked from the sheet, so they display with regular scoring and no bonus. Upstream referral credit remains +5.
- Under-18 and archived names never appear in public EH results or the correction form's names. They show as `Hidden PAX`; their points and FNG counts still stand.
- Badges and suggested next steps do not award points.
- Keep chat on `gpt-6.1-sol` unless the user requests a change. The user explicitly chose Sol over Astra.
- Keep paid calls behind the durable AI quota. Page loads, Ask page suggestions, Ask about this view, leaderboard views, and correction submissions must not trigger OpenAI calls. Do not replace Blob counters with process-local counters or bypass failures.
- The app is public without a password. MCP still requires its own private token. Never render real tokens on `/connect`, commit credentials, or put server secrets in client code.
- SQL-backed answers can still be wrong. Do not describe the AI as unable to hallucinate, and do not claim chat content never leaves the device.
- Keep F3 terms and concrete copy. Avoid promotional filler and unsupported accuracy claims. Preserve scoring quantities and privacy disclosures when editing wording.

## Worktrees and shipping

- Use a dedicated Git worktree and task branch for each task, starting from the latest `origin/main`. Preserve unrelated changes and other agents' worktrees.
- After completing the task and passing the appropriate checks, commit only the task's changes, push the task branch, merge it into the latest `main`, and push `main`. Do this without asking for another confirmation unless the user explicitly requests otherwise.
- Resolve conflicts within the task's scope; never overwrite unrelated work or force-push `main`. If a blocker prevents shipping, report it clearly.
- Pushing `main` triggers Vercel production. Verify the resulting deployment and affected published behavior before reporting it as live.
- Remove the task's worktree after shipping, preserving source and review media needed for the handoff.

## Working and verification

Use npm and the committed `package-lock.json`. Install with `npm ci`; copy `.env.example` to ignored `.env.local` and fill in your own credentials. See the operations guide before creating Blob documents. Never replace existing production counters or correction history with empty test data.

For implementation changes, run the checks appropriate to the affected behavior:

```sh
npx tsc --noEmit
node --test scripts/test-*.cjs
npm run build
```

The test scripts mock external services. Do not submit test corrections to production or send Discord test messages. Asking the real AI a few questions to check a chat change is approved and needs no confirmation (2026-12-25; the cost is negligible). The live site posts every question to Discord, so ask a local production build with `DISCORD_WEBHOOK_URL=` set empty. These questions count toward the daily limit and are saved in the chat history. For storage integration tests, use isolated Blob paths and mock notifications. Documentation-only changes need link/source review rather than paid calls or a full rebuild.

Inspect the working tree before editing and preserve unrelated changes. Keep source and review screenshots; remove only your own disposable files. For UI changes, inspect the actual updated page and include screenshots in the handoff. Prefer T3 preview tools when available.

`main` is connected to Vercel production: pushing commits there starts a production deployment. Keep deployment claims separate from local checks and verify the published change when shipping. Credentials and a logged-in CLI do not authorize unrelated infrastructure or data changes.

Keep this file as the agent entry point. Update the linked guides alongside changes to scoring, data columns, endpoints, limits, storage, or deployment. Do not recreate a competing CLAUDE.md.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
