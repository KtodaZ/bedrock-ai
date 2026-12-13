import Link from "next/link";
import styles from "./DataInsights.module.css";

/** Stats sub-tabs on phones and tablets; the desktop top bar lists every section instead. */
export default function DataSectionNav({
  active,
}: {
  active: "attendance" | "trends" | "aos" | "milestones" | "community";
}) {
  // Community has its own tab in the main navigation.
  if (active === "community") return null;
  return (
    <nav aria-label="Data pages" className={styles.dataNav}>
      {(
        [
          ["attendance", "/data", "Attendance"],
          ["trends", "/data/trends", "Trends"],
          ["aos", "/data/aos", "AOs"],
          ["milestones", "/data/milestones", "Milestones"],
        ] as const
      ).map(([key, href, label]) => (
        <Link
          key={key}
          href={href}
          aria-current={active === key ? "page" : undefined}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
