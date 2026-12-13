import type { Metadata } from "next";
import EhCorrectionHistory from "../../EhCorrectionHistory";
import AppShell from "../../AppShell";

export const metadata: Metadata = { title: "EH corrections · Bedrock", description: "Community EH attribution corrections for sheet maintainer review." };
export default function CorrectionsPage() { return <AppShell><EhCorrectionHistory /></AppShell>; }
