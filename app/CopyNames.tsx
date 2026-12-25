"use client";
import { useEffect, useState } from "react";
import { mentionList } from "../lib/dataExplorer";
import styles from "./DataInsights.module.css";

/** Copies every name in a list as "@Name" lines for a group chat, including rows not shown yet. */
export default function CopyNames({
  names,
  list,
}: {
  names: string[];
  /** Names the list for screen readers, e.g. "Kotter". */
  list: string;
}) {
  const text = mentionList(names);
  // Tied to the copied text, so a changed list goes back to "Copy".
  const [result, setResult] = useState({ text: "", state: "" });
  const state = result.text === text ? result.state : "";
  useEffect(() => {
    if (state !== "copied") return;
    const timer = setTimeout(() => setResult({ text: "", state: "" }), 2000);
    return () => clearTimeout(timer);
  }, [state]);
  if (!names.length) return null;
  return (
    <div className={styles.copyNames}>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setResult({ text, state: "copied" });
          } catch {
            setResult({ text, state: "manual" });
          }
        }}
      >
        {state === "copied"
          ? "Copied"
          : `Copy ${names.length} ${names.length === 1 ? "name" : "names"}`}
        <span className={styles.copyNamesList}> from {list}</span>
      </button>
      <span role="status" className={styles.copyNamesList}>
        {state === "copied" ? "Names copied" : ""}
      </span>
      {state === "manual" && (
        <label>
          Couldn’t copy automatically. Select and copy these names:
          <textarea
            readOnly
            value={text}
            rows={Math.min(8, names.length)}
            onFocus={(e) => e.target.select()}
          />
        </label>
      )}
    </div>
  );
}
