"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { findWrappedName, wrappedURL, type WrappedName } from "../../lib/wrapped";
import { artURL } from "./parts";
import { wake } from "./sound";
import styles from "./wrapped.module.css";

const KEY = "wrapped-name";
const saved = () => { try { return localStorage.getItem(KEY) ?? ""; } catch { return ""; } };
const never = () => () => {};
const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * The mine entrance: he types his name and goes in. `other` is for looking up someone
 * else, so it starts empty and leaves the remembered name alone.
 */
export default function Entrance({ names, missing, other }: { names: WrappedName[]; missing?: boolean; other?: boolean }) {
  const remembered = useSyncExternalStore(never, saved, () => "");
  const [typed, setTyped] = useState<string>();
  const router = useRouter();
  const query = typed ?? (other || missing ? "" : remembered);
  const q = plain(query);
  const exact = q ? findWrappedName(names, query) : null;
  const found = q
    ? names
        .filter((n) => plain(n.name).includes(q))
        .sort((a, b) => Number(plain(b.name).startsWith(q)) - Number(plain(a.name).startsWith(q)) || a.name.localeCompare(b.name))
        .slice(0, 5)
    : [];
  const remember = (name: string) => { if (!other) try { localStorage.setItem(KEY, name); } catch {} };
  const enter = (name?: string | null) => {
    if (!name) return;
    wake();
    remember(name);
    router.push(wrappedURL(name));
  };
  return (
    <main className={styles.entrance}>
      <h1 aria-label="2026 Bedrock Wrapped">
        <span aria-hidden="true">BEDROCK</span>
        <span aria-hidden="true">WRAPPED</span>
      </h1>
      <div className={styles.mouth} style={{ backgroundImage: `url(${artURL("entrance")})` }}>
        <form role="search" onSubmit={(e) => { e.preventDefault(); enter(exact ?? found[0]?.name); }}>
          <label htmlFor="wrapped-name">{missing ? "Name not found" : other ? "His F3 name" : "Your F3 name"}</label>
          <input id="wrapped-name" type="text" autoComplete="off" autoCapitalize="words" spellCheck={false} enterKeyHint="go" value={query} onChange={(e) => setTyped(e.target.value)} />
          <button type="submit" className={styles.primary}>Dig in</button>
          {q && !exact && (
            <ul className={styles.matches}>
              {found.map((n) => (
                <li key={n.name}><Link href={wrappedURL(n.name)} prefetch={false} onClick={() => { wake(); remember(n.name); }}>{n.name}</Link></li>
              ))}
              {!found.length && <li>No PAX by that name</li>}
            </ul>
          )}
        </form>
      </div>
      <Link className={styles.another} href="/wrapped/bedrock" onClick={wake}>Just Bedrock’s year</Link>
    </main>
  );
}
