"use client";

import { useEffect, useState, type ReactNode } from "react";
import { msUntilNextOsloMidnight, osloDateKey } from "@/lib/dates";
import { isJuleSeason } from "@/lib/julespesial";

/** Client-only: the static export cannot know the visitor’s Oslo date at build time. */
export function useJuleSesong(): boolean {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let timer: number | undefined;
    const sync = () => {
      setOpen(isJuleSeason(osloDateKey()));
      timer = window.setTimeout(sync, msUntilNextOsloMidnight() + 50);
    };
    sync();
    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  return open;
}

/** Toggles `html.xmas-season` for the season window 6–31 Dec (Europe/Oslo); gone automatically from 1 January. */
export function JuleSesongRoot() {
  const open = useJuleSesong();

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("xmas-season", open);
    return () => root.classList.remove("xmas-season");
  }, [open]);

  if (!open) return null;
  return <SeasonSnowfall />;
}

/** Three CSS-only snow layers. pointer-events: none so buttons and links stay clickable. */
function SeasonSnowfall() {
  return (
    <div className="xmas-snowfall" aria-hidden="true">
      <span className="xmas-fall xmas-fall-1" />
      <span className="xmas-fall xmas-fall-2" />
      <span className="xmas-fall xmas-fall-3" />
    </div>
  );
}

/** Lights and a few baubles along the sticky header. */
export function SeasonHeaderDecor() {
  const open = useJuleSesong();
  if (!open) return null;
  return (
    <div className="xmas-header-decor" aria-hidden="true">
      <span className="xmas-lights" />
      <span className="xmas-bauble xmas-bauble-a" />
      <span className="xmas-bauble xmas-bauble-b" />
      <span className="xmas-bauble xmas-bauble-c" />
    </div>
  );
}

/** Ribbon, lights, pine sprigs, a star and denser snow for the home hero. */
export function SeasonHeroDecor() {
  const open = useJuleSesong();
  if (!open) return null;
  return (
    <>
      <span className="xmas-ribbon" aria-hidden="true" />
      <span className="xmas-hero-lights" aria-hidden="true" />
      <span className="xmas-flakes" aria-hidden="true" />
      <span className="xmas-sprig xmas-sprig-left" aria-hidden="true">
        <PineSprig />
      </span>
      <span className="xmas-sprig xmas-sprig-right" aria-hidden="true">
        <PineSprig />
      </span>
      <span className="xmas-star" aria-hidden="true">
        <GoldStar />
      </span>
    </>
  );
}

function PineSprig() {
  return (
    <svg viewBox="0 0 92 36" width="92" height="36" fill="none">
      <path d="M6 30 22 8l16 22H6Z" fill="#145743" />
      <path d="M20 30 36 9l18 21H20Z" fill="#0f4636" />
      <path d="M34 30 52 6l20 24H34Z" fill="#145743" />
      <path d="M48 30 68 10l18 20H48Z" fill="#0f4636" />
      <rect x="44" y="28" width="5" height="6" fill="#6b4a2b" />
      <circle cx="28" cy="22" r="2.1" fill="#9d3b34" />
      <circle cx="44" cy="16" r="2" fill="#c4a15a" />
      <circle cx="58" cy="22" r="2" fill="#9d3b34" />
      <circle cx="70" cy="20" r="1.7" fill="#c4a15a" />
    </svg>
  );
}

function GoldStar() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22">
      <path
        fill="#c4a15a"
        stroke="#9d3b34"
        strokeWidth="0.7"
        d="M12 2.2 14.6 8l6.4.6-4.8 4.2 1.5 6.3L12 16.2 6.3 19.1 7.8 12.8 3 8.6 9.4 8Z"
      />
    </svg>
  );
}

/** Same 9px uppercase kicker, with a seasonal middle word during the special. */
export function SeasonEyebrow({
  className,
  tail,
  children,
}: {
  className?: string;
  tail: string;
  children?: ReactNode;
}) {
  const xmas = useJuleSesong();
  return (
    <p className={className}>
      Fotballkunnskap <span>•</span> {xmas ? <span className="xmas-word">Juletid</span> : "Hver dag"} <span>•</span> {tail}
      {children}
    </p>
  );
}

export function SeasonFooterGreeting() {
  const open = useJuleSesong();
  if (!open) return null;
  return <p className="xmas-footer-greeting">God jul og godt nytt år</p>;
}
