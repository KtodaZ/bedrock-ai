"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { findWrappedName, wrappedURL, type WrappedName } from "../../lib/wrapped";
import { INK, bandPaths, mineralOf } from "./art";
import styles from "./wrapped.module.css";

const BANDS = ["Outpost", "Divento", "Pinnacle", "Hilltop", "Rattlesnake Ridge", "Excelsior", "Spartan"];
/** The bottom of the hole: a fixed run of Bedrock's minerals, no one's data. */
const ROCK = bandPaths(BANDS.map(() => 1), 170, "bedrock", 14);
function Rock() {
  return (
    <svg className={styles.pickerRock} viewBox="0 0 390 170" preserveAspectRatio="none" aria-hidden="true">
      {ROCK.map((d, i) => <path key={BANDS[i]} d={d} fill={mineralOf(BANDS[i]).fill} stroke={INK.coal} strokeWidth="1.5" />)}
    </svg>
  );
}

export default function Picker({ names, missing }: { names: WrappedName[]; missing?: boolean }) {
  const [query, setQuery] = useState("");
  const router = useRouter();
  const q = query.trim().toLowerCase();
  const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const found = names
    .filter((n) => !q || n.name.toLowerCase().includes(q) || (plain(q) && plain(n.name).includes(plain(q))))
    .sort((a, b) => Number(plain(b.name).startsWith(plain(q))) - Number(plain(a.name).startsWith(plain(q))) || a.name.localeCompare(b.name));
  return (
    <main className={styles.picker}>
      <div className={styles.pickerHead}>
        <h1 aria-label="2026 Bedrock Wrapped">
          <span aria-hidden="true">BEDROCK</span>
          <span aria-hidden="true">WRAPPED</span>
        </h1>
        <form role="search" onSubmit={(e) => {
          e.preventDefault();
          const name = findWrappedName(names, query) ?? (q ? found[0]?.name : undefined);
          if (name) router.push(wrappedURL(name));
        }}>
          <label htmlFor="wrapped-name">{missing ? "No Wrapped under that name. Try another." : "Your F3 name"}</label>
          <input id="wrapped-name" type="search" autoComplete="off" autoCapitalize="words" spellCheck={false} enterKeyHint="go" value={query} onChange={(e) => setQuery(e.target.value)} />
        </form>
      </div>
      <Rock />
      <ul className={styles.names}>
        {found.map((n) => (
          <li key={n.name}><Link href={wrappedURL(n.name)} prefetch={false}>{n.name}</Link></li>
        ))}
        {!found.length && <li className={styles.none}>No PAX matches “{query.trim()}”</li>}
      </ul>
    </main>
  );
}
