"use client";

import { PrizeBanner } from "@/components/prize/PrizeBanner";
import { PrizeSection } from "@/components/prize/PrizeSection";
import { WinnerBanner } from "@/components/prize/WinnerBanner";
import { KJAPPEN_ENABLED } from "@/lib/features";
import Image from "next/image";
import { ReferenceArt } from "@/components/layout/ReferenceArt";
import Link from "next/link";
import { useEffect, useState } from "react";
import { apiGet } from "@/lib/api";
import { BASE_PATH, type GameSlug } from "@/lib/site";
import { formatDateNo } from "@/lib/dates";
import { isNewYear } from "@/lib/nyttarsquiz";
import { useOsloDay } from "./useOsloDay";
import { NewYearHero } from "./NewYearHero";
import { isJuleOpen } from "@/lib/julespesial";
import { SeasonEyebrow, SeasonHeroDecor, useJuleSesong } from "@/components/layout/JuleSesong";
import { loadRecords } from "@/lib/storage";
import { computeStreak } from "@/lib/streaks";
import { TopPlayers } from "./TopPlayers";
import { AccountNudge } from "./AccountNudge";
import s from "./StadiumHome.module.css";

type DailySlug = GameSlug | "trener-genius" | "julespesial";
type HomeGame = {
  slug: string;
  recordSlug?: DailySlug;
  name: string;
  description: string;
  art: "xi" | "goal" | "mystery" | "penalty" | "kjappen" | "trainer" | "word";
  image?: string;
};

const allGames: HomeGame[] = [
  { slug: "mangler-xi", recordSlug: "mangler-xi", name: "Mangler XI", description: "Hvilke spillere mangler i lagoppstillingen?", art: "xi", image: "/design/xi.webp" },
  { slug: "maalloes", recordSlug: "maalloes", name: "Målløs", description: "Fem svar på et spørsmål om norsk fotball. Jo færre som svarer det samme, jo bedre.", art: "goal", image: "/design/goal.webp" },
  { slug: "finn-spilleren", recordSlug: "finn-spilleren", name: "Finn spilleren", description: "Hvem er spilleren vi er på jakt etter?", art: "mystery", image: "/design/mystery.webp" },
  { slug: "straffespark", name: "Straffespark", description: "Fem nye spørsmål hver dag.", art: "penalty", image: "/design/penalty.webp" },
  { slug: "gullordet", recordSlug: "gullordet", name: "Gullordet", description: "Fem bokstaver. Seks forsøk.", art: "word" },
  { slug: "trener-genius", recordSlug: "trener-genius", name: "Trener Genius", description: "Fire spørsmål. Ett taktisk valg.", art: "trainer", image: "/trener-genius/card-retro.webp" },
  { slug: "kjappen", name: "Kjappen", description: "2–4 spillere · 5 spørsmål", art: "kjappen" },
];

/** Kjappen er satt på vent: koden og /kjappen finnes fortsatt, men vises ikke på forsiden. */
const games = KJAPPEN_ENABLED ? allGames : allGames.filter((g) => g.slug !== "kjappen");

export function TodayCards() {
  const [done, setDone] = useState<Partial<Record<DailySlug, boolean>>>({});
  const [streak, setStreak] = useState<number | null>(null);
  const today = useOsloDay();
  const newYear = isNewYear(today);
  const xmas = useJuleSesong();

  useEffect(() => {
    let active = true;
    apiGet<{ ok: boolean; today?: string }>("/today?game=mangler-xi")
      .then((response) => {
        if (!active || !response.today) return;
        const tracked: DailySlug[] = ["mangler-xi", "maalloes", "finn-spilleren", "gullordet", "trener-genius", "julespesial"];
        setStreak(computeStreak(tracked.flatMap((slug) => loadRecords(slug)), response.today).current);
        setDone(Object.fromEntries(tracked.map((slug) => [slug, loadRecords(slug).some((record) => record.date === response.today && !record.archive)])));
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  return (
    <div className={s.page}>
      {newYear ? <NewYearHero /> : <section className={`${s.hero} season-surface`}>
        <SeasonHeroDecor />
        <div className={s.heroCopy}>
          <SeasonEyebrow className={s.eyebrow} tail="For alle" />
          <h1>Dagens fotballspill — nye oppgaver hver dag<span className="sr-only"> Hvor godt kjenner du norsk fotball?</span></h1>
          <p className={s.lead}>Tippetuppen er stedet for deg som elsker fotball og gode hodebry. Seks daglige spill, nye utfordringer og en liga med venner og andre fotballnerder.</p>
          <div className={s.heroActions}>
            <Link href="#spill" className={s.primary}>Start dagens spill <span aria-hidden="true">→</span></Link>
            {streak ? <span className={s.streak}><b>{streak}</b> {streak === 1 ? "dag" : "dager"} på rad</span> : null}
          </div>
          <AccountNudge />
          <PrizeBanner />
          <WinnerBanner />
        </div>

        <div className={s.heroArt} aria-hidden="true">
          <ReferenceArt name="homeHero" />
        </div>
      </section>}
      {newYear && <div className={s.matchNotes}><AccountNudge />{streak ? <span>{streak} {streak === 1 ? "dag" : "dager"} på rad</span> : null}{isJuleOpen(today) && <Link href="/julespesial/">Siste julerunde: spill om ligapoeng →</Link>}</div>}

      <PrizeSection />

      <section id="spill" className={s.gamesSection} aria-label="Dagens spill">
        <div className={s.sectionHeading}>
          <div>
            <h2>{newYear ? "Dagens kampprogram" : "Våre spill"}</h2>
            <p>Seks fotballspill. Velg din favoritt, eller prøv en du ikke har spilt før.</p>
          </div>
          <Link href="/arkiv/">Se alle spill <span aria-hidden="true">→</span></Link>
        </div>

        {!newYear && isJuleOpen(today) && (
          <Link
            href="/julespesial/"
            className={s.xmasBanner}
            aria-label={done.julespesial ? "Se resultat for Julespesialen" : "Spill Julespesialen"}
          >
            <div className={s.xmasCopy}>
              <p className={s.xmasKicker}>Julespesial · {formatDateNo(today)}</p>
              <h2>Jule<span>spesial</span></h2>
              <p>Fem lette, fem middels og fem vanskelige spørsmål. Poengene teller i ligaen — helt til 30. desember.</p>
            </div>
            <span className={s.xmasCta}>
              {done.julespesial ? "Se resultat" : "Spill Julespesialen"} <span aria-hidden="true">→</span>
            </span>
          </Link>
        )}

        <div className={s.gameGrid}>
          {games.map((game, index) => {
            const completed = game.recordSlug ? done[game.recordSlug] : false;
            return (
              <Link
                key={game.slug}
                href={`/${game.slug}/`}
                className={`${s.gameCard} ${s[game.art]}`}
                aria-label={
                  game.slug === "mangler-xi" ? (completed ? "Se resultat for Mangler XI" : "Spill dagens XI") :
                  game.slug === "maalloes" ? (completed ? "Se resultat for Målløs" : "Spill Målløs") :
                  game.slug === "finn-spilleren" ? (completed ? "Se resultat for Finn spilleren" : "Spill Finn spilleren") :
                  game.slug === "straffespark" ? "Spill Straffespark, dagens 5" :
                  game.slug === "gullordet" ? (completed ? "Se resultat for Gullordet" : "Spill Gullordet") :
                  game.slug === "trener-genius" ? (completed ? "Se resultat for Trener Genius" : "Spill Trener Genius") :
                  "Spill Kjappen quizshow med venner"
                }
              >
                <div className={s.gameArt}>
                  <span aria-hidden="true" className={s.cardNo}>{String(index + 1).padStart(2, "0")}</span>
                  {game.art === "trainer"
                    ? <Image src={BASE_PATH + game.image!} alt="" fill sizes="(max-width: 760px) 50vw, 20vw" />
                    : game.art === "word"
                      ? <Image src={BASE_PATH + "/gullordet/logo.webp"} alt="" fill sizes="(max-width: 760px) 50vw, (max-width: 1100px) 33vw, 17vw" className={s.wordLogo} />
                      : <ReferenceArt name={game.art} />}
                </div>
                <div className={s.gameCopy}>
                  <div>
                    {game.slug === "kjappen"
                      ? <h3>{game.name}</h3>
                      : <h2>{game.slug === "straffespark" ? "Straffespark" : game.name}</h2>}
                    <p>{game.description}</p>
                  </div>
                  <span className={s.gameArrow} aria-hidden="true">→</span>
                  <small>{completed ? "✓ Fullført" : game.slug === "kjappen" ? "Spill Kjappen →" : xmas ? "I JULETIDEN" : "DAGENS RUNDE"}</small>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className={s.communityGrid}>
        <TopPlayers />

        <Link href="/liga/" className={s.friendCard}>
          <div className={s.friendCopy}>
            <p className={s.smallKicker}>Liga og venner</p>
            <h2>Lag din egen venneliga</h2>
            <p>Spill mot venner, kollegaer eller hele fotballgjengen. Hvem kan mest?</p>
            <span>Opprett liga <b aria-hidden="true">→</b></span>
          </div>
          <div className={s.friendArt}><ReferenceArt name="friends" /></div>
          
        </Link>

        <div className={s.sideStack}>
          <aside className={s.factCard}>
            <p className={s.factKicker}>★ Dagens fakta</p>
            <p>Rosenborg er den norske klubben med flest europacupkamper, med over 200 kamper i UEFA-turneringene.</p>
            <div className={s.factArt}><ReferenceArt name="trophy" /></div>
          </aside>


        </div>
      </section>
    </div>
  );
}
