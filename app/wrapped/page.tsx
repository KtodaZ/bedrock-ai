import { connection } from "next/server";
import { loadWrappedNames } from "@/lib/wrappedSource";
import Entrance from "./Entrance";

export default async function WrappedPage({ searchParams }: { searchParams: Promise<{ other?: string | string[] }> }) {
  await connection();
  const { other } = await searchParams;
  return <Entrance key={String(other !== undefined)} names={await loadWrappedNames()} other={other !== undefined} />;
}
