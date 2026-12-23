import type { Metadata } from "next";
import { cache } from "react";
import { loadWrapped, loadWrappedNames } from "@/lib/wrappedSource";
import Entrance from "../Entrance";
import Story from "../Story";

type Props = { params: Promise<{ name: string }>; searchParams: Promise<{ card?: string | string[] }> };

const wrapped = cache(async (raw: string) => {
  let name = raw;
  try { name = decodeURIComponent(raw); } catch {}
  return loadWrapped(name);
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const stats = (await wrapped((await params).name))?.stats;
  // An unknown, under-18 or archived name gets the plain title, never an echo of the name.
  return stats ? { title: `${stats.name} · 2026 Bedrock Wrapped` } : {};
}

export default async function PersonWrapped({ params, searchParams }: Props) {
  const found = await wrapped((await params).name);
  if (!found) return <Entrance names={await loadWrappedNames()} missing />;
  const { card } = await searchParams;
  return <Story key={found.stats.name} {...found} start={typeof card === "string" ? card : undefined} />;
}
