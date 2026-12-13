"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { useChatSession } from "./ChatSessionProvider";
import { useExplorerData } from "../lib/useExplorerData";
import { isPublicDataName } from "../lib/dataExplorer";
import { aoURL } from "../lib/aoProfile";
import { askContext } from "../lib/askContext";

// Direction A "Night Shift" tokens (docs/design/data-first-claude-brief.md).
export const T = {
  bg: "#07070f",
  surface: "#11101e",
  raised: "#191730",
  border: "#343043",
  text: "#ECEBF5",
  muted: "#B4B0C8",
  link: "#A78BFA",
  up: "#86EFAC",
  down: "#FDBA74",
  gradient: "linear-gradient(135deg, #7c3aed, #2563eb)",
};

type Section = "home" | "stats" | "eh" | "community" | "ask";

function sectionOf(path: string): Section | null {
  if (path === "/") return "home";
  if (path.startsWith("/ask")) return "ask";
  if (path.startsWith("/eh-challenge")) return "eh";
  if (path.startsWith("/data/community")) return "community";
  if (path.startsWith("/data")) return "stats";
  return null;
}

const ICON: Record<string, ReactNode> = {
  home: <path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z" />,
  stats: <path d="M4 20V10m6 10V4m6 16v-7m6 7H2" />,
  eh: <path d="M8 21h8m-4-4v4M7 4h10v4a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4m10-4h3a3 3 0 0 1-3 4" />,
  community: <path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 10a7 7 0 0 1 14 0m1-10a3 3 0 1 0 0-6m3 16a6 6 0 0 0-3-5.2" />,
  ask: <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />,
  search: <path d="m21 21-4.3-4.3M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14z" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  send: <path d="m22 2-7 20-4-9-9-4zM22 2 11 13" />,
  pin: <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zm0-8a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" />,
  person: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9a8 8 0 0 1 16 0" />,
};
export function Icon({ name, size = 20 }: { name: keyof typeof ICON | string; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {ICON[name]}
    </svg>
  );
}

const TABS: { key: Section; href: string; label: string }[] = [
  { key: "home", href: "/", label: "Home" },
  { key: "stats", href: "/data", label: "Stats" },
  { key: "eh", href: "/eh-challenge", label: "EH" },
  { key: "community", href: "/data/community", label: "Community" },
  { key: "ask", href: "/ask", label: "Ask" },
];
const DESKTOP_NAV = [
  { href: "/", label: "Home", match: (p: string) => p === "/" },
  { href: "/data", label: "Attendance", match: (p: string) => p === "/data" },
  { href: "/data/trends", label: "Trends", match: (p: string) => p.startsWith("/data/trends") },
  { href: "/data/aos", label: "AOs", match: (p: string) => p.startsWith("/data/aos") },
  { href: "/data/milestones", label: "Milestones", match: (p: string) => p.startsWith("/data/milestones") },
  { href: "/data/community", label: "Community", match: (p: string) => p.startsWith("/data/community") },
  { href: "/eh-challenge", label: "EH Challenge", match: (p: string) => p.startsWith("/eh-challenge") },
];

const focus = "focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#c4b5fd]";

/**
 * One frame for every public page: header with search and Ask, desktop top nav,
 * phone bottom tabs, and the "Ask about this view" sheet on data pages.
 * `scroll` wraps children in a scrolling region; pages that scroll themselves pass false.
 */
export default function AppShell({ children, scroll = true, askAboutView = false }: { children: ReactNode; scroll?: boolean; askAboutView?: boolean }) {
  const path = usePathname() ?? "/";
  const section = sectionOf(path);
  const [searchOpen, setSearchOpen] = useState(false);
  const [askOpen, setAskOpen] = useState(false);
  useEffect(() => {
    const open = () => setSearchOpen(true);
    window.addEventListener("bedrock-open-search", open);
    return () => window.removeEventListener("bedrock-open-search", open);
  }, []);
  return (
    <div className="flex h-dvh flex-col" style={{ background: T.bg, color: T.text }}>
      <header className="flex shrink-0 items-center gap-3 px-3.5 py-2.5 lg:px-6" style={{ borderBottom: `1px solid ${T.border}` }}>
        <Link href="/" className={`mr-auto text-[17px] font-extrabold tracking-tight rounded-md lg:mr-4 ${focus}`}>Bedrock Data</Link>
        <nav aria-label="Main" className="hidden lg:flex items-center gap-1 mr-auto">
          {DESKTOP_NAV.map((item) => {
            const active = item.match(path);
            return (
              <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}
                className={`rounded-full px-3 py-2 text-[13px] ${active ? "font-bold text-white" : "hover:bg-white/5"} ${focus}`}
                style={active ? { background: T.gradient } : { color: T.muted }}>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <button type="button" onClick={() => setSearchOpen(true)} aria-label="Search PAX and AOs"
          className={`flex h-11 w-11 items-center justify-center gap-2 rounded-[10px] cursor-pointer lg:w-44 lg:justify-start lg:px-3 ${focus}`}
          style={{ background: T.surface, border: `1px solid ${T.border}`, color: T.muted }}>
          <Icon name="search" size={18} />
          <span className="hidden lg:inline text-sm">PAX or AO</span>
        </button>
        {askAboutView ? (
          <button type="button" onClick={() => setAskOpen(true)}
            className={`inline-flex h-11 items-center gap-2 rounded-[10px] px-3 text-[13px] font-bold text-white cursor-pointer lg:px-4 lg:text-sm ${focus}`}
            style={{ background: T.gradient }}>
            <Icon name="ask" size={16} /><span>Ask about this<span className="hidden sm:inline"> view</span></span>
          </button>
        ) : (
          <Link href="/ask" aria-current={section === "ask" ? "page" : undefined}
            className={`hidden lg:inline-flex h-11 items-center gap-2 rounded-[10px] px-4 text-sm font-bold text-white ${focus}`}
            style={{ background: T.gradient }}>
            <Icon name="ask" size={16} /> Ask
          </Link>
        )}
      </header>

      <div className="relative flex min-h-0 flex-1 flex-col">
        {scroll ? <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain" data-scroll-memory>{children}</div> : children}
      </div>

      <nav aria-label="Primary" className="flex shrink-0 gap-1 px-2 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden" style={{ background: T.surface, borderTop: `1px solid ${T.border}` }}>
        {TABS.map((tab) => {
          const active = section === tab.key;
          return (
            <Link key={tab.key} href={tab.href} aria-current={active ? "page" : undefined}
              className={`flex min-h-[52px] flex-1 flex-col items-center justify-center gap-[3px] rounded-xl text-[11px] ${active ? "font-bold text-white" : ""} ${focus}`}
              style={active ? { background: T.gradient } : { color: T.muted }}>
              <Icon name={tab.key} size={20} />
              {tab.label}
            </Link>
          );
        })}
      </nav>

      {searchOpen && <SearchSheet onClose={() => setSearchOpen(false)} />}
      {askOpen && <AskSheet onClose={() => setAskOpen(false)} />}
    </div>
  );
}

/**
 * Asks in a new chat and opens /ask. Returns false (and stays put) when the question
 * can't be sent. A lock stops a double tap from sending, and paying for, the question twice.
 */
export function useAskQuestion() {
  const { session } = useChatSession();
  const router = useRouter();
  const busy = useRef(false);
  const [error, setError] = useState("");
  const ask = (question: string): boolean => {
    if (busy.current) return false;
    const q = question.trim();
    if (!q) return false;
    if (q.length > MAX_QUESTION) { setError(`Questions can be up to ${MAX_QUESTION.toLocaleString("en-US")} characters.`); return false; }
    busy.current = true;
    if (!session.askInNewChat(q)) {
      busy.current = false;
      setError("Chat isn’t ready yet. Try again in a moment.");
      return false;
    }
    setError("");
    router.push("/ask");
    return true;
  };
  return { ask, error };
}
export const MAX_QUESTION = 2000;

/** A native modal dialog: the page behind it is inert, Escape closes it, and focus returns to the opener. */
function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const id = useId();
  const ref = useRef<HTMLDialogElement>(null);
  // Read before the dialog moves focus, so closing returns to the control that opened it.
  const [opener] = useState(() => (typeof document === "undefined" ? null : (document.activeElement as HTMLElement | null)));
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    const first = dialog.querySelector<HTMLInputElement>("[data-autofocus]");
    if (first) {
      first.focus();
      first.setSelectionRange?.(first.value.length, first.value.length);
    }
    return () => {
      if (dialog.open) dialog.close();
      if (opener?.isConnected) opener.focus();
    };
  }, [opener]);
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose(); }}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none bg-transparent p-0 text-inherit backdrop:bg-black/60"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="flex h-full items-end justify-center lg:items-start lg:pt-24" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
        <div className="flex max-h-[85dvh] w-full flex-col rounded-t-[18px] p-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:max-w-lg lg:rounded-[18px]"
          style={{ background: T.surface, border: `1px solid ${T.border}`, color: T.text }}>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id={id} className="text-[15px] font-bold">{title}</h2>
            <button type="button" onClick={onClose} aria-label="Close" className={`flex h-11 w-11 items-center justify-center rounded-[10px] cursor-pointer ${focus}`} style={{ border: `1px solid ${T.border}`, color: T.muted }}>
              <Icon name="close" size={18} />
            </button>
          </div>
          {children}
        </div>
      </div>
    </dialog>
  );
}

function SearchSheet({ onClose }: { onClose: () => void }) {
  const { data, isPending, isError } = useExplorerData();
  const [query, setQuery] = useState("");
  const router = useRouter();
  const results = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    const aos = data.sites.filter((s) => s.active).map((s) => s.name);
    const people = [...new Set(data.rows.filter((r) => r.post && isPublicDataName(r.pax)).map((r) => r.pax))];
    const match = (name: string) => !q || name.toLowerCase().includes(q);
    const rank = (name: string) => (name.toLowerCase().startsWith(q) ? 0 : 1);
    const pick = (names: string[], kind: "AO" | "PAX") => names.filter(match).sort((a, b) => rank(a) - rank(b) || a.localeCompare(b)).map((name) => ({ name, kind }));
    return [...pick(aos, "AO"), ...pick(people, "PAX")].slice(0, q ? 30 : 12);
  }, [data, query]);
  const href = (r: { name: string; kind: string }) =>
    r.kind === "AO" ? aoURL(r.name) : "/data?" + new URLSearchParams({ period: "all", pax: r.name });
  function go(r: { name: string; kind: string }) {
    onClose();
    router.push(href(r));
  }
  return (
    <Sheet title="Find a PAX or AO" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (results[0]) go(results[0]); }}>
        <label className="sr-only" htmlFor="app-search">F3 name or AO</label>
        <input id="app-search" type="search" data-autofocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="F3 name or AO…" autoComplete="off"
          className={`h-12 w-full rounded-[10px] px-3.5 text-base outline-none ${focus}`} style={{ background: T.bg, border: `1px solid ${T.border}`, color: T.text }} />
      </form>
      <div className="mt-3 min-h-0 flex-1 overflow-y-auto" aria-live="polite">
        {isPending ? <p className="py-4 text-sm" style={{ color: T.muted }}>Loading names…</p>
          : isError ? <p className="py-4 text-sm" style={{ color: T.muted }}>Couldn’t load names. Try again later.</p>
          : results.length === 0 ? <p className="py-4 text-sm" style={{ color: T.muted }}>No PAX or AO matches “{query}”.</p>
          : (
            <ul>
              {results.map((r) => (
                <li key={r.kind + r.name}>
                  <Link href={href(r)} onClick={onClose} className={`flex min-h-11 items-center gap-3 rounded-[10px] px-2 text-sm hover:bg-white/5 ${focus}`}>
                    <span style={{ color: T.link }}><Icon name={r.kind === "AO" ? "pin" : "person"} size={16} /></span>
                    <span className="flex-1 font-semibold">{r.name}</span>
                    <span className="text-xs" style={{ color: T.muted }}>{r.kind}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
      </div>
    </Sheet>
  );
}

function AskSheet({ onClose }: { onClose: () => void }) {
  const path = usePathname() ?? "/";
  const [context] = useState(() => askContext(path, new URLSearchParams(window.location.search)));
  const [question, setQuestion] = useState(context.prefix);
  const [sent, setSent] = useState(false);
  const { ask, error } = useAskQuestion();
  const submit = (q: string) => {
    if (ask(q)) setSent(true);
  };
  return (
    <Sheet title="Ask about this page" onClose={onClose}>
      <p className="mb-3 inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs" style={{ border: `1px solid ${T.link}`, color: T.text }}>
        <Icon name="pin" size={14} /> {context.label}
      </p>
      <ul className="flex flex-col gap-2">
        {context.suggestions.map((s) => (
          <li key={s}>
            <button type="button" disabled={sent} onClick={() => submit(s)} className={`min-h-11 w-full rounded-[10px] px-3.5 py-2 text-left text-sm cursor-pointer hover:bg-white/5 disabled:opacity-50 ${focus}`} style={{ background: T.bg, border: `1px solid ${T.border}` }}>
              {s}
            </button>
          </li>
        ))}
      </ul>
      <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); submit(question); }}>
        <label className="sr-only" htmlFor="ask-view">Your question</label>
        <input id="ask-view" data-autofocus value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask about attendance…" maxLength={MAX_QUESTION}
          className={`h-12 min-w-0 flex-1 rounded-[10px] px-3.5 text-base outline-none ${focus}`} style={{ background: T.bg, border: `1px solid ${T.border}`, color: T.text }} />
        <button type="submit" aria-label="Ask" disabled={sent || !question.trim()} className={`flex h-12 w-12 items-center justify-center rounded-[10px] text-white cursor-pointer disabled:opacity-40 ${focus}`} style={{ background: T.gradient }}>
          <Icon name="send" size={18} />
        </button>
      </form>
      {error && <p role="alert" className="mt-2 text-xs" style={{ color: T.down }}>{error}</p>}
      <p className="mt-2 text-xs" style={{ color: T.muted }}>
        {sent ? "Opening Ask…" : <>Answers come from lookups and SQL queries on the attendance sheet. They can be wrong. Check the linked page.{" "}
        <Link href="/ask" onClick={onClose} className={`rounded underline underline-offset-2 ${focus}`} style={{ color: T.link }}>Saved chats</Link></>}
      </p>
    </Sheet>
  );
}
