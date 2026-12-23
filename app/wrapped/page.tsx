import { connection } from "next/server";
import { loadRegion, loadWrappedNames } from "@/lib/wrappedSource";
import { WRAPPED_FILM } from "@/lib/wrappedRegion";
import Picker from "./Picker";
import Region from "./Region";

export default async function WrappedPage({ searchParams }: { searchParams: Promise<{ card?: string | string[] }> }) {
  await connection();
  const stats = await loadRegion();
  if (!stats) return <Picker names={await loadWrappedNames()} />;
  const { card } = await searchParams;
  return <Region stats={stats} film={WRAPPED_FILM} start={typeof card === "string" ? card : undefined} />;
}
