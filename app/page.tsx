import type { Metadata } from "next";
import AppShell from "./AppShell";
import HomeDashboard from "./HomeDashboard";

export const metadata: Metadata = {
  title: "Bedrock Data",
  description: "F3 Bedrock attendance: the last 7 days, EH Challenge standings, PAX and AO stats, and answers to attendance questions.",
};

export default function Home() {
  return (
    <AppShell>
      <HomeDashboard />
    </AppShell>
  );
}
