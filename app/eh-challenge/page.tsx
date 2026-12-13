import type { Metadata } from "next";
import AppShell from "../AppShell";
import EhChallenge from "../EhChallenge";

export const metadata: Metadata = {
  title: "EH Challenge · Bedrock",
  description: "Follow the Bedrock EH Challenge standings, FNG milestones, and weekly themes.",
};

export default function EhChallengePage() {
  return (
    <AppShell askAboutView>
      <EhChallenge />
    </AppShell>
  );
}
