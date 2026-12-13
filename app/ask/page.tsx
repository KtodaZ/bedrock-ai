import type { Metadata } from "next";
import AppShell from "../AppShell";
import AskChat from "./AskChat";

export const metadata: Metadata = {
  title: "Ask | Bedrock Data",
  description: "Ask a question about F3 Bedrock attendance. Answers link to the matching Stats page.",
};

export default function AskPage() {
  return (
    <AppShell scroll={false}>
      <AskChat />
    </AppShell>
  );
}
