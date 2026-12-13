import type { ReactNode } from "react";
import AppShell from "./AppShell";

/** Stats and Community pages scroll inside their own <main>, and offer "Ask about this view". */
export default function DataPageShell({ children }: { children: ReactNode }) {
  return (
    <AppShell scroll={false} askAboutView>
      {children}
    </AppShell>
  );
}
