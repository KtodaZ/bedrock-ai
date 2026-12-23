"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { shortDay, wrappedCards, type WrappedStats } from "../../lib/wrapped";
import { CARD_LABEL, Card, groundOf } from "./Cards";
import Deck, { Icon } from "./Deck";
import { loadPosterFonts } from "./poster";

/** One man's year. */
export default function Story({ stats, start }: { stats: WrappedStats; start?: string }) {
  // undefined until he picks a name or moves on; null when he moved on.
  const [guess, setGuess] = useState<string | null>();
  useEffect(() => { loadPosterFonts().catch(() => {}); }, []);
  const cards = wrappedCards(stats).map((key) => ({
    key,
    label: key === "crew" && stats.buddies ? `${CARD_LABEL.crew}: ${stats.buddies.names.join(", ")}` : CARD_LABEL[key],
    ground: groundOf(key, stats),
    ask: key === "crew" && stats.lineup && guess === undefined ? { label: "Who’s your twin?", skip: () => setGuess(null) } : undefined,
    render: (still: boolean) => <Card card={key} s={stats} still={still} guess={guess} onGuess={setGuess} />,
  }));
  return (
    <Deck
      cards={cards}
      start={start}
      seed={stats.name}
      heading={`${stats.name}: ${stats.year} Bedrock Wrapped`}
      title={`${stats.name}, through ${shortDay(stats.asOf)}`}
      exit={<Link href="/wrapped/find" aria-label="Close and pick another PAX"><Icon d="m6 6 12 12M18 6 6 18" /></Link>}
    />
  );
}
