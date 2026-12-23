"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { wrappedCards, type WrappedStats } from "../../lib/wrapped";
import { aoCards, type AoStats } from "../../lib/wrappedAo";
import { guesses, regionCards, type RegionStats } from "../../lib/wrappedRegion";
import { AO_GROUNDS, AoCard, aoLabel } from "./AoCards";
import { CARD_LABEL, Card, GROUNDS } from "./Cards";
import Deck, { Icon, type DeckCard } from "./Deck";
import { ART, artURL } from "./parts";
import { loadPosterFonts } from "./poster";
import { REGION_GROUNDS, REGION_LABEL, RegionCard, type Guess } from "./Region";

/**
 * One man's year, then any AO he runs, then Bedrock's, then his card. Without a man it is
 * Bedrock's year alone.
 */
export default function Story({ stats, aos = [], region, start }: { stats?: WrappedStats; aos?: AoStats[]; region: RegionStats; start?: string }) {
  // undefined until he picks an answer or moves on; null when he moved on.
  const [twin, setTwin] = useState<string | null>();
  const [total, setTotal] = useState<Guess>();
  useEffect(() => {
    if (stats) loadPosterFonts().catch(() => {});
    // Fetched up front, so no scene is missing when its card opens.
    for (const name of [...ART, ...(stats ? [`type-${stats.type.key}`] : [])]) new Image().src = artURL(name);
  }, [stats]);

  const mine = stats
    ? wrappedCards(stats).map((key): DeckCard => ({
        key,
        chapter: key === "summary" ? "Your card" : stats.name,
        depth: key === "summary" ? 2 : 0,
        label: key === "crew" && stats.buddies ? `${CARD_LABEL.crew}: ${stats.buddies.names.join(", ")}` : CARD_LABEL[key],
        ground: GROUNDS[key],
        ask: key === "crew" && stats.lineup && twin === undefined ? { label: "Who’s your twin?", skip: () => setTwin(null) } : undefined,
        render: (still) => <Card card={key} s={stats} still={still} guess={twin} onGuess={setTwin} />,
      }))
    : [];
  const sites = aos.flatMap((ao) =>
    aoCards(ao).map((key): DeckCard => ({
      key: `${key}-${ao.site}`,
      chapter: ao.site,
      depth: 1,
      label: aoLabel(key, ao),
      ground: AO_GROUNDS[key],
      render: () => <AoCard card={key} s={ao} />,
    })),
  );
  const bedrock = regionCards(region, !!stats).map((key): DeckCard => ({
    key: `bedrock-${key}`,
    chapter: "Bedrock",
    depth: 2,
    label: REGION_LABEL[key],
    ground: REGION_GROUNDS[key],
    ask: key === "total" && total === undefined ? { label: `How many times did we post? ${guesses(region.posts).options.join(", ")}`, skip: () => setTotal(null) } : undefined,
    render: () => <RegionCard card={key} s={region} me={stats} guess={total} onGuess={setTotal} />,
  }));
  return (
    <Deck
      cards={[...mine.filter((c) => c.key !== "summary"), ...sites, ...bedrock, ...mine.filter((c) => c.key === "summary")]}
      start={start}
      seed={stats?.name ?? "bedrock"}
      heading={`${stats?.name ?? "F3 Bedrock"}: ${region.year} Bedrock Wrapped`}
      exit={<Link href="/wrapped" aria-label="Close"><Icon d="m6 6 12 12M18 6 6 18" /></Link>}
    />
  );
}
