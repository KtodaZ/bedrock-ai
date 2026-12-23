"use client";
import styles from "./wrapped.module.css";

export default function WrappedError({ reset }: { reset: () => void }) {
  return (
    <main className={styles.failed}>
      <h1>Attendance didn’t load</h1>
      <button type="button" className={styles.primary} onClick={reset}>Try again</button>
    </main>
  );
}
