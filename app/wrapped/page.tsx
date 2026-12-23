import { connection } from "next/server";
import { loadRegion, loadWrappedNames } from "@/lib/wrappedSource";
import { RECAP_VIDEO } from "@/lib/wrappedRegion";
import Picker from "./Picker";
import Region from "./Region";

export default async function WrappedPage({ searchParams }: { searchParams: Promise<{ card?: string | string[] }> }) {
  await connection();
  const stats = await loadRegion();
  if (!stats) return <Picker names={await loadWrappedNames()} />;
  const { card } = await searchParams;
  return <Region stats={stats} recap={RECAP_VIDEO} start={typeof card === "string" ? card : undefined} />;
}
