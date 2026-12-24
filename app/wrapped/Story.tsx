"use client";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { wrappedCards, type CardKey, type WrappedStats } from "../../lib/wrapped";
import { aoCards, type AoStats } from "../../lib/wrappedAo";
import type { DeepStats } from "../../lib/wrappedDeep";
import { pairQuiz, postsQuiz, regularQuiz, totalQuiz, twinQuiz, type Quiz } from "../../lib/wrappedQuiz";
import { regionCards, type RegionStats } from "../../lib/wrappedRegion";
import { AO_GROUNDS, AoCard, aoLabel } from "./AoCards";
import { CARD_LABEL, Card, GROUNDS } from "./Cards";
import Deck, { Icon, type DeckCard } from "./Deck";
import { AosSheet, CrewSheet, DigButton, EhSheet, PostsSheet, QsSheet, Sheet, TurnoutSheet } from "./DigDeeper";
import { ART, GOLD, Question, Verdict, artURL } from "./parts";
import { loadPosterFonts } from "./poster";
import { REGION_GROUNDS, REGION_LABEL, RegionCard } from "./Region";

interface Panel {
  title: string;
  body: ReactNode;
}
/** What a card adds to the deck: a question before it, a panel under it. */
interface Extra {
  ask?: { title: string; quiz: Quiz | null };
  panel?: Panel | false;
  render: (still: boolean, verdict: ReactNode, dig: ReactNode) => ReactNode;
}

/**
 * One man's year, then any AO he runs, then Bedrock's, then his card. Without a man it is
 * Bedrock's year alone.
 */
export default function Story({ stats, deep, aos = [], region, start }: { stats?: WrappedStats; deep?: DeepStats; aos?: AoStats[]; region: RegionStats; start?: string }) {
  // By card: his answer, or null when he moved on without one.
  const [picks, setPicks] = useState<Record<string, string | null>>({});
  const [open, setOpen] = useState<Panel | null>(null);
  useEffect(() => {
    if (stats) loadPosterFonts().catch(() => {});
    // Fetched up front, so no scene is missing when its card opens.
    for (const name of [...ART, ...(stats ? [`type-${stats.type.key}`] : [])]) new Image().src = artURL(name);
  }, [stats]);
  useEffect(() => {
    const shut = () => setOpen(null);
    window.addEventListener("popstate", shut);
    return () => window.removeEventListener("popstate", shut);
  }, []);

  const card = (base: Omit<DeckCard, "ask" | "render">, { ask, panel, render }: Extra): DeckCard => {
    const { key, ground } = base;
    const quiz = ask?.quiz, pick = picks[key];
    const answer = (to: string | null) => setPicks((all) => ({ ...all, [key]: to }));
    if (ask && quiz && pick === undefined)
      return {
        ...base,
        ask: { label: `Quiz: ${ask.title} ${quiz.options.join(", ")}`, skip: () => answer(null) },
        render: () => <Question title={ask.title} options={quiz.options} over={ground === GOLD ? "gold" : "black"} onPick={answer} />,
      };
    const verdict = pick && quiz && <Verdict right={quiz.right.includes(pick)} guess={pick} />;
    const dig = panel && <DigButton onClick={() => { history.pushState(null, ""); setOpen(panel); }} />;
    return { ...base, render: (still) => render(still, verdict, dig) };
  };

  const asks: Partial<Record<CardKey, Extra["ask"]>> = stats
    ? {
        posts: { title: "How many times did you post?", quiz: postsQuiz(stats) },
        crew: { title: "Who dug beside you most?", quiz: twinQuiz(stats) },
      }
    : {};
  const panels: Partial<Record<CardKey, Panel | false>> = deep
    ? {
        posts: { title: deep.log.length > 1 ? "Your posts" : "Your post", body: <PostsSheet log={deep.log} /> },
        aos: deep.aos.length > 1 && { title: "Your AOs", body: <AosSheet aos={deep.aos} /> },
        q: deep.qs.length > 1 && { title: "Your Qs", body: <QsSheet qs={deep.qs} /> },
        eh: { title: "Men you brought out", body: <EhSheet eh={deep.eh} /> },
        crew: deep.mates.length > 0 && { title: "Your crew", body: <CrewSheet mates={deep.mates} /> },
      }
    : {};
  const mine = stats
    ? wrappedCards(stats).map((key) =>
        card({
          key,
          chapter: key === "summary" ? "Your card" : stats.name,
          depth: key === "summary" ? 2 : 0,
          label: key === "crew" && stats.buddies ? `${CARD_LABEL.crew}: ${stats.buddies.names.join(", ")}` : CARD_LABEL[key],
          ground: GROUNDS[key],
        }, {
          ask: asks[key],
          panel: panels[key],
          render: (still, verdict, dig) => <Card card={key} s={stats} still={still} verdict={verdict} dig={dig} />,
        }))
    : [];
  const sites = aos.flatMap((ao) =>
    aoCards(ao).map((key) =>
      card({ key: `${key}-${ao.site}`, chapter: ao.site, depth: 1, label: aoLabel(key, ao), ground: AO_GROUNDS[key] }, {
        ask: key === "regulars" ? { title: `Who posted most at ${ao.site}${ao.his ? ", besides you" : ""}?`, quiz: regularQuiz(ao) } : undefined,
        panel: key === "turnout" && ao.top.length > 1 && { title: "Biggest workouts", body: <TurnoutSheet top={ao.top} /> },
        render: (_, verdict, dig) => <AoCard card={key} s={ao} verdict={verdict} dig={dig} />,
      })));
  const total = totalQuiz(region, stats?.name ?? "bedrock"), pair = pairQuiz(region);
  const bedrock = regionCards(region, !!stats).map((key) =>
    card({ key: `bedrock-${key}`, chapter: "Bedrock", depth: 2, label: REGION_LABEL[key], ground: REGION_GROUNDS[key] }, {
      ask: key === "total" ? { title: "How many times did we post?", quiz: total } : key === "connected" ? { title: "Which two AOs shared the most men?", quiz: pair } : undefined,
      render: (_, verdict) => <RegionCard card={key} s={region} me={stats} verdict={verdict} />,
    }));
  return (
    <Deck
      cards={[...mine.filter((c) => c.key !== "summary"), ...sites, ...bedrock, ...mine.filter((c) => c.key === "summary")]}
      start={start}
      seed={stats?.name ?? "bedrock"}
      heading={`${stats?.name ?? "F3 Bedrock"}: ${region.year} Bedrock Wrapped`}
      exit={<Link href="/wrapped" aria-label="Close"><Icon d="m6 6 12 12M18 6 6 18" /></Link>}
      sheet={open && <Sheet title={open.title}>{open.body}</Sheet>}
    />
  );
}
