import { connection } from "next/server";
import { loadRegion, loadWrappedNames } from "@/lib/wrappedSource";
import Entrance from "../Entrance";
import Story from "../Story";

export default async function BedrockWrapped({ searchParams }: { searchParams: Promise<{ card?: string | string[] }> }) {
  await connection();
  const region = await loadRegion();
  if (!region) return <Entrance names={await loadWrappedNames()} />;
  const { card } = await searchParams;
  return <Story region={region} start={typeof card === "string" ? card : undefined} />;
}
