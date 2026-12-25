# Bedrock Data

F3 Bedrock attendance questions, a searchable data explorer, the EH Challenge leaderboard, and a read-only MCP connector for your own AI agent.

Live app: https://data.f3bedrock.com

## Developer and agent documentation

- [AGENTS.md](AGENTS.md): where to start, implementation map, and rules to preserve.
- [Architecture](docs/architecture.md): sheet schema, chat lifecycle, EH scoring, corrections, MCP, and storage boundaries.
- [Operations](docs/operations.md): environment variables, Blob setup, deployment, verification, and troubleshooting.

## How it works

Ask a question about F3 attendance in plain English. Bedrock answers with lookups built on the same code as the Data, AO, Community, Milestones, and EH Challenge pages, so its numbers match those pages, and links to the page it used. For anything those don't cover, the AI writes a read-only SQL query against an in-memory SQLite copy of the sheet. You can inspect every lookup and query under the answer.

```text
Google Sheet → cached attendance + Roster → page lookups or SQL → streamed answer + links
```

### From question to answer

1. The app checks request limits before making any paid AI calls.
2. It loads attendance, Roster, and Sites records, reusing cached copies, and tells the AI the latest attendance date and every AO up front.
3. `gpt-6.1-sol` calls lookups (PAX profile, AO profile, year over year, AO rankings, date range summary, Kotter and Q lists, FNG follow-through, EH family tree, milestones, EH standings) or SQL, several at once when it can.
4. The answer appears as it is written, with links to the matching pages; query details and suggested follow-up questions follow.

Each question allows up to six model rounds, with capped outputs. Auto mode uses a smaller model to choose the reasoning level; you can also select Low, Medium, or High.

Lookup and query results give the AI records to work from, but it can still make mistakes. Check the linked page, the query details, and the source sheet when a number looks wrong or an answer matters.

### EH Challenge

The leaderboard calculates points from recorded attendance and the EH’er listed in the existing Roster. An FNG counts only when attendance marks him as an FNG and his Roster region is Bedrock. Roster data is cached for one minute.

The two EH views are **2026 Challenge** (first and the default), for Oct 15–Dec 31 scoring and its 50-FNG goal, and **This Year**, with a 100-FNG annual goal and invitation stats without competition points. Earlier FNGs and workouts after Dec 31 do not earn challenge points. Sort challenge standings by points or FNG count, search for a person, or open a profile for milestones, badges, and suggested next invitations. Badges do not add points. The [points guide](https://data.f3bedrock.com/eh-challenge/points) explains workout and referral scoring.

Weekly themes follow Clove’s 2026 calendar. The Resurrection, Double Down Week, The Family Tree, Turkey Hook, and The Christmas Gift add +5 bonuses; during Double Down Week two FNGs earn 20 points. Themes the sheet can't check (meeting someone new, work, neighborhood, unexpected place) use regular scoring. Upstream referral credit remains +5.

EH corrections are saved for review and posted to Discord. Names and notes appear in the public correction history. Submissions do not change standings; the sheet maintainer must update the Roster.

### Data explorer

The home page opens on the data: the last 7 days, EH Challenge progress, and links into each section, with search for any PAX or AO. Chat lives on the **Ask** tab, and each data page has an **Ask about this view** button that starts a question with that page's AO, PAX, or filters filled in.

[Attendance](https://data.f3bedrock.com/data) provides read-only PAX summaries, Qsource, Kotter and Q Kotter lists, monthly AO coverage, and raw attendance. Combine name, date, AO, Roster region, and attendance-flag filters; sort columns, share a filtered link, or export every matching row to CSV. Select a name for all-time attendance, a swipeable month/year/over-time attendance card, AO counts, 100-post milestones, and shared workouts.

The explorer reads the same attendance and Roster tabs plus the existing Sites tab for active AOs. It makes no AI calls. Archived names and entries marked `(<18)` are excluded; contact and intake fields are never served. Dates and inactivity thresholds follow the latest attendance date. Open “How these numbers work” for calculation details.

[Trends](https://data.f3bedrock.com/data/trends) shows turnout graphs, comparisons of up to four AOs, and a weekly attendance heatmap whose cells open a tip linking to the matching raw rows. [AOs](https://data.f3bedrock.com/data/aos) lists every AO; open one for turnout over time, year-over-year turnout, growth, top PAX, top Qs, which Qs draw the most PAX, biggest workouts, best days, regulars who have stopped posting there (AO Kotter), and a comparison with another AO. Kotter and Q lists have a button that copies the names as `@Name` lines for a group chat. [Milestones](https://data.f3bedrock.com/data/milestones) projects 100, 500, 1,000, and every 500 after by default (filterable to every 100), highlights 500s and 1,000s, and lists recently reached milestones. Estimates use recent recorded attendance; totals cover this sheet rather than posts at other regions. [Community](https://data.f3bedrock.com/data/community) shows how each month’s FNGs followed through, the Roster EH family tree, PAX ready for a first Q, PAX due for another Q, Q ratios among regulars, and Qs who lead run sites but not beatdowns. Trends also ranks AO growth and turnout by weekday, and the attendance page opens with a last-7-days summary.

### Chats and stored data

Chats and unsent drafts save in your browser’s local storage, and the last open chat resumes when you return. Questions keep running while you visit “How it works,” connector help, or other pages through the app’s links. Switching chats keeps each answer with its original conversation. If the connection drops or the page reloads mid-answer, the browser fetches the saved answer by its random request ID once the server finishes, without resending the question or using more quota; if no answer arrives within 6 minutes, the chat shows a retryable error. Clearing browser data removes local chats and drafts. When you ask a follow-up, up to 12 recent messages are sent to the server and OpenAI for context, within a size limit.

Questions, full answers, recent conversation context, SQL queries, timing, and errors are stored privately in MongoDB Atlas when configured. `/admin/chats` provides password-protected search, date/status filters, and conversation review. Browser history and server records are separate; clearing browser data does not remove server records. No raw IP addresses are stored in chat records. When Discord notifications are configured, the app also posts the question and a short answer excerpt there. Correction submissions and AI usage counts are stored in private Vercel Blob storage. Attendance stays in Google Sheets, with temporary copies cached in server memory.

### Bring your own agent

Connect ChatGPT, Claude, or another MCP client to query the same attendance data. The connector provides read-only tools for table information, SQL queries, and name searches. It requires a private key from the site maintainer. Your chosen AI service handles the reasoning and its own charges.

[Connector setup](https://data.f3bedrock.com/connect)

### Hosting

The app runs on Vercel using Node.js. SQLite runs through sql.js and WebAssembly. Warm server instances reuse cached data; cold instances load it again.

## Run locally

Requires Node.js 20.19 or later and npm.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. Fill in the server-only values in `.env.local` to enable AI questions and correction submissions. Never commit credentials.

| Variable | Purpose |
| --- | --- |
| `OPENAI_API_KEY` | Paid chat calls; the main model is `gpt-6.1-sol`. |
| `AUTH_SECRET` | Random secret for hashing IPs in AI usage limits. |
| `BLOB_READ_WRITE_TOKEN` | Private Vercel Blob store for usage limits and correction review history. |
| `DISCORD_WEBHOOK_URL` | Optional notifications for questions and EH correction submissions. |
| `MONGODB_URI` | Server-only MongoDB Atlas connection string for persistent chat records. |
| `MONGODB_DATABASE` | Database name; defaults to `bedrock_ai`. |
| `CHAT_HISTORY_MCP_TOKEN` | Separate server-only key for the private chat-history MCP endpoint. |
| `CHAT_ADMIN_PASSWORD` | Strong, unique password for `/admin/chats`; requires `AUTH_SECRET`. |
| `MCP_TOKEN` | Private bearer token for the read-only `/api/mcp` endpoint. |

Attendance and roster CSV URLs are configured in `lib/attendance-db.ts` and `lib/sheet.ts`. A fork should point these at its own published sheet. The MIT license covers the code; it does not grant rights to third-party data, names, or branding.

## Chat history operations

The production Atlas project is **Bedrock Data AI** (`6ad0f186296629e3ba2d8d69`), with the free M0 cluster `bedrock-chat-history` in AWS US East. Records live in `bedrock_ai.chat_logs`. The app's database user has read/write access to this database only. Vercel uses dynamic outbound IP addresses, so the isolated Atlas project permits public network connections with TLS and database authentication.

Set the three history variables above in the production Vercel environment. Run `node --env-file=.env.local scripts/setup-chat-history.mjs` once to create query indexes. Preview deployments do not receive the production history credentials. Admin sessions use signed, HttpOnly cookies that expire after seven days; rotating `CHAT_ADMIN_PASSWORD` or `AUTH_SECRET` invalidates existing sessions. Never include either password or connection URI in a URL.

Records have no automatic expiration. Monitor the free cluster's storage in Atlas and export/archive records before it fills. Free clusters do not provide managed backups. Logging errors do not block answers; failed writes emit a `[chat-history] write failed` server log. Requests stopped by a server crash or timeout can remain `pending`; the viewer labels these as started rather than completed. Questions rejected by validation or request limits are not recorded. Existing browser/Discord history is not backfilled.

### Private chat-history MCP

`https://data.f3bedrock.com/api/mcp/chat-history` is a separate, read-only Streamable HTTP MCP endpoint. Set `CHAT_HISTORY_MCP_TOKEN` in production and send it as `Authorization: Bearer <CHAT_HISTORY_MCP_TOKEN>`. The attendance `MCP_TOKEN`, admin password, and query-string keys do not grant access. Never expose this token on the public connector page.

Tools: `get_chat_history_schema`, `search_chat_history`, `get_chat_conversation`, `get_chat_record`, and `summarize_chat_history`. Search supports literal text, inclusive UTC date ranges, status, and pagination. Conversation results are chronological; use request IDs to retrieve complete answers, SQL, and captured context. Summaries return exact counts, recent daily volume (up to 366 matching days), and up to 20 repeated questions after trimming/lowercasing. Topic interpretation is left to the connecting agent; this endpoint makes no paid AI calls.

Example Codex configuration (replace the placeholder locally; never commit a real token):

```toml
[mcp_servers.bedrock-chat-history]
url = "https://data.f3bedrock.com/api/mcp/chat-history"
http_headers = { Authorization = "Bearer <CHAT_HISTORY_MCP_TOKEN>" }
```

Chat content is untrusted data. Conversation counts do not represent unique people, and older chats were not imported. No arbitrary MongoDB queries, aggregation pipelines, or writes are exposed. The public attendance MCP at `/api/mcp` is unchanged.

## Usage limits and deployment

The app is public. Chat allows five requests per minute per IP and 100 requests per UTC day across the site. The limiter reserves each request atomically in private Blob storage before calling OpenAI and fails closed if storage is unavailable. Page views, leaderboard views, and suggested questions do not call AI.

Before enabling chat in a new deployment, initialize `ai-rate-limit/usage.json` in the private Blob store with this JSON, using the current UTC date for `day`:

```json
{"version":1,"day":"YYYY-MM-DD","total":0,"clients":{}}
```

Deploy with Vercel and set the server environment variables there. The production Vercel Firewall also limits `/api/chat` and `/api/eh-corrections` to five requests per minute per IP. This firewall configuration is external to the repository; configure an equivalent rule for your own deployment. Keep `/api/mcp` protected by its private token.

EH corrections are saved for review and do not change standings. The existing roster sheet remains authoritative.

## Verify

```sh
npx tsc --noEmit
node --test scripts/test-*.cjs
npm run build
```

## License

[MIT](LICENSE).
